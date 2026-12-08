// Tests for herdr-link's bridge and dial, on this computer only. Needs Tailscale running (the
// bridge asks it who calls) and ports 47710 and 47711 free, so not while `herdr-link on` is on.
// Nothing real is touched: a made-up home folder holds link.json, a stand-in plays herdr-core,
// and a stand-in plays Tailscale's forwarding. Usage: node scripts/test-link.js
"use strict";
const { spawn, spawnSync, execFileSync } = require("child_process");
const fs = require("fs");
const net = require("net");
const os = require("os");
const path = require("path");

const LINK = path.join(__dirname, "..", "herdr-link");
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "herdr-link-test-"));
const home = path.join(tmp, "home");
const bin = path.join(tmp, "bin");
const cwd = path.join(tmp, "cwd");
for (const d of [path.join(home, ".config", "herdr-nagne"), bin, cwd]) fs.mkdirSync(d, { recursive: true });
// The stand-in core: node under herdr-core's name, running the file "connect" in its folder.
const WIN = process.platform === "win32";
if (WIN) fs.copyFileSync(process.execPath, path.join(bin, "herdr-core.exe"));
else fs.symlinkSync(process.execPath, path.join(bin, "herdr-core"));
fs.writeFileSync(path.join(cwd, "connect"), 'process.stdout.write("CORE\\n"); process.stdin.pipe(process.stdout);\n');
const CODE = "test-code-0123456789abcdefghij";
const linkFile = path.join(home, ".config", "herdr-nagne", "link.json");
const setLink = (j) => fs.writeFileSync(linkFile, JSON.stringify(j));
const env = { ...process.env, HOME: home, USERPROFILE: home, PATH: `${bin}${path.delimiter}${process.env.PATH}` };

let fail = 0;
const ok = (name, cond, extra = "") => { if (!cond) fail++; console.log(`${cond ? "ok  " : "FAIL"} ${name} ${cond ? "" : extra}`); };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

let me;
try {
  const st = JSON.parse(execFileSync(WIN && !process.env.PATH.toLowerCase().includes("tailscale") ? "C:\\Program Files\\Tailscale\\tailscale.exe" : "tailscale", ["status", "--json"], { encoding: "utf8" }));
  me = st.Self.TailscaleIPs.find((ip) => net.isIPv4(ip));
} catch {
  console.log("skipped: Tailscale is not running here");
  process.exit(0);
}

// Tailscale's part: takes a call on 47710 and passes it to the bridge behind a PROXY line.
let callerIp = me;
const front = net.createServer((sock) => {
  const back = net.connect(47711, "127.0.0.1");
  back.on("error", () => sock.destroy());
  sock.on("error", () => back.destroy());
  back.write(`PROXY TCP4 ${callerIp} ${me} ${sock.remotePort} 47710\r\n`);
  sock.pipe(back);
  back.pipe(sock);
});

// One `herdr-link dial 127.0.0.1`: what it wrote, and how it ended.
function dial(input) {
  return new Promise((done) => {
    const c = spawn(process.execPath, [LINK, "dial", "127.0.0.1"], { env });
    let out = "", err = "";
    c.stdout.on("data", (d) => { out += d; if (input && out.includes("CORE\n") && !c.sent) { c.sent = true; c.stdin.write(input); } if (input && out.endsWith(input)) c.stdin.end(); });
    c.stderr.on("data", (d) => (err += d));
    const timer = setTimeout(() => c.kill(), 8000);
    c.on("exit", (status) => { clearTimeout(timer); done({ out, err, status }); });
  });
}
// A raw call to the bridge's own port, with or without a PROXY line.
function raw(text) {
  return new Promise((done) => {
    const s = net.connect(47711, "127.0.0.1");
    let got = "";
    s.on("data", (d) => (got += d)).on("close", () => done(got)).on("error", () => done(got));
    s.write(text);
    setTimeout(() => s.destroy(), 4000);
  });
}

(async () => {
  setLink({ code: CODE, peers: { "127.0.0.1": CODE } });
  const bridge = spawn(process.execPath, [LINK, "serve"], { env, cwd, stdio: ["ignore", "ignore", "pipe"] });
  let log = "";
  bridge.stderr.on("data", (d) => (log += d));
  await new Promise((r) => front.listen(47710, "127.0.0.1", r));
  for (let i = 0; i < 40 && !log.includes("bridge on"); i++) await sleep(250);
  ok("bridge started", log.includes("bridge on"), log);

  let r = await dial("hello core\n");
  ok("right code: through to the core, only the core's bytes on stdout", r.out === "CORE\nhello core\n" && r.status === 0, JSON.stringify(r));
  ok("bridge logged the caller", /connected: \S+/.test(log), log);

  setLink({ code: CODE, peers: { "127.0.0.1": "wrong-code-0123456789abcdefgh" } });
  r = await dial();
  ok("wrong code: refused, reason on stderr, nothing on stdout", r.status === 1 && r.out === "" && r.err.includes("wrong code") && !r.err.includes(CODE), JSON.stringify(r));

  setLink({ code: CODE });
  r = await dial();
  ok("no code saved: says how to add", r.status === 1 && r.out === "" && r.err.includes("herdr-link add"), JSON.stringify(r));

  setLink({ peers: { "127.0.0.1": CODE } });
  r = await dial();
  ok("bridge without a code lets no one in", r.status === 1 && r.out === "" && r.err.includes("wrong code"), JSON.stringify(r));

  setLink({ code: CODE, peers: { "127.0.0.1": CODE } });
  callerIp = "100.127.255.254"; // an address Tailscale has no device for
  r = await dial();
  ok("caller Tailscale does not know: refused", r.status === 1 && r.out === "" && r.err.includes("signed in to Tailscale"), JSON.stringify(r));
  callerIp = me;

  // The code goes to Tailscale addresses only: no other address, and no name left to DNS.
  setLink({ code: CODE, peers: { "127.0.0.1": CODE, "192.168.0.10": CODE, "no-such-device-of-mine": CODE } });
  let x = spawnSync(process.execPath, [LINK, "dial", "192.168.0.10"], { env, encoding: "utf8", timeout: 30000 });
  ok("an address outside Tailscale is not called", x.status === 1 && x.stdout === "" && x.stderr.includes("not a Tailscale address"), JSON.stringify([x.status, x.stderr]));
  x = spawnSync(process.execPath, [LINK, "dial", "no-such-device-of-mine"], { env, encoding: "utf8", timeout: 30000 });
  ok("a name Tailscale does not list is not looked up elsewhere", x.status === 1 && x.stdout === "" && x.stderr.includes("no device of yours"), JSON.stringify([x.status, x.stderr]));
  setLink({ code: CODE, peers: { "127.0.0.1": CODE } });

  const before = (log.match(/connected:/g) ?? []).length;
  let got = await raw(`PROXY TCP4 ${me} ${me} 40000 47710\r\nHERDR-LINK 1 ${CODE} check\n`);
  ok("check: yes, and the core is not started", got === "HERDR-LINK OK\n" && (log.match(/connected:/g) ?? []).length === before, JSON.stringify(got));
  got = await raw(`HERDR-LINK 1 ${CODE} connect\r\n`);
  ok("a first line that is not Tailscale's: refused", got === "HERDR-LINK NO user\n", JSON.stringify(got));
  got = await raw(`PROXY TCP4 ${me} ${me} 40000 47710\r\n${"x".repeat(400)}\n`);
  ok("overlong line: refused", got === "HERDR-LINK NO code\n", JSON.stringify(got));
  got = await raw(`PROXY TCP4 ${me} ${me} 40000 47710\r\nHERDR-LINK 1 ${CODE} shell\n`);
  ok("unknown request: refused", got === "HERDR-LINK NO code\n", JSON.stringify(got));
  ok("the code is never logged", !log.includes(CODE), log);

  bridge.kill();
  front.close();
  await sleep(300);
  try { fs.rmSync(tmp, { recursive: true, force: true }); } catch { /* the copied node may still be held on Windows */ }
  console.log(fail ? `${fail} FAILED` : "all passed");
  process.exit(fail ? 1 : 0);
})();
