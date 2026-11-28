// Browser test of the Kitchen view WebRTC logic (src/lib/kitchen-rtc.ts) with a fake camera: a host, two viewers, "ended".
// Run:  npm run test:rtc   (needs Playwright's Chromium; not part of `npm test`)
const { execSync } = require("node:child_process");
execSync("npx esbuild src/lib/kitchen-rtc.ts --bundle --format=iife --global-name=Kitchen --outfile=.tmp-rtc-bundle.js --log-level=error", { stdio: "inherit" });
const { chromium } = require('playwright');
const http = require('http'); const fs = require('fs');
const srv = http.createServer((q, r) => { if (q.url === '/bundle.js') { r.setHeader('content-type', 'text/javascript'); r.end(fs.readFileSync('.tmp-rtc-bundle.js')); } else { r.setHeader('content-type', 'text/html'); r.end('<html><body></body></html>'); } }).listen(4555);
(async () => {
  process.on('exit', () => { try { require('node:fs').unlinkSync('.tmp-rtc-bundle.js'); } catch {} });
  const b = await chromium.launch({ args: ['--use-fake-device-for-media-stream', '--use-fake-ui-for-media-stream'] });
  const ctx = await b.newContext(); const page = await ctx.newPage();
  page.on('console', (m) => console.log('page:', m.text()));
  await page.goto('http://localhost:4555/');
  await page.addScriptTag({ url: '/bundle.js' });
  const res = await page.evaluate(async () => {
    // in-page signalling bus shared by a host and TWO viewers
    const et = new EventTarget();
    const mk = () => ({ send(ch, msg) { setTimeout(() => et.dispatchEvent(new CustomEvent(ch, { detail: msg })), 5); }, on(ch, fn) { et.addEventListener(ch, (e) => fn(e.detail)); } });
    const stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: false });
    // no STUN in the sandbox: host candidates on loopback are enough
    const host = new Kitchen.KitchenHost(mk(), stream, []);
    let viewersSeen = 0; host.onViewers = (n) => { viewersSeen = Math.max(viewersSeen, n); };
    const out = [];
    const makeViewer = () => new Promise((resolve) => {
      const v = new Kitchen.KitchenViewer(mk(), []);
      const t = setTimeout(() => resolve({ ok: false, state: v.state }), 15000);
      v.onStream = (s) => { clearTimeout(t); resolve({ ok: true, tracks: s.getVideoTracks().length, live: s.getVideoTracks()[0].readyState, state: v.state, v }); };
    });
    const v1p = makeViewer();
    host.start();                    // viewers hear the "live" heartbeat and join by themselves
    const r1 = await v1p;
    const v2 = await makeViewer();   // a second viewer joins later
    const ended = new Promise((res) => { r1.v.onState = (s) => { if (s === 'ended') res(true); }; setTimeout(() => res(false), 5000); });
    host.stop();
    const gotEnded = await ended;
    return { v1: { ok: r1.ok, tracks: r1.tracks, live: r1.live }, v2: { ok: v2.ok, tracks: v2.tracks }, viewersSeen, gotEnded };
  });
  console.log(JSON.stringify(res));
  if (!(res.v1.ok && res.v2.ok && res.viewersSeen === 2 && res.gotEnded)) { console.error('FAILED'); process.exitCode = 1; } else console.log('Kitchen WebRTC logic OK');
  await b.close(); srv.close();
})();
