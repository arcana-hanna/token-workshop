import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { launch, openApp } from './helpers.mjs';

let browser;
before(async () => { browser = await launch(); });
after(async () => { await browser.close(); });

test('Auto drops isolated paper stains but keeps the subject', async () => {
  const page = await openApp(browser);
  const r = await page.evaluate(() => { const c = document.createElement('canvas'); c.width = c.height = 400; const x = c.getContext('2d');
    x.fillStyle = '#efe3b4'; x.fillRect(0, 0, 400, 400); x.fillStyle = '#e6d28c'; x.beginPath(); x.ellipse(60, 70, 22, 14, .4, 0, 7); x.fill();
    x.fillStyle = '#2a2a24'; x.beginPath(); x.ellipse(220, 230, 110, 130, 0, 0, 7); x.fill();
    loadCanvas(c, 't'); const u = autoUniform(); return u ? { stain: u.mask[70 * 400 + 60], body: u.mask[230 * 400 + 220], out: u.mask[390 * 400 + 390] } : null; });
  assert.ok(r, 'plain background accepted');
  assert.equal(r.stain, 0, 'stain removed'); assert.equal(r.body, 255); assert.equal(r.out, 0);
});

test('Auto on a dark backdrop keeps subject parts that are as dark as the backdrop', async () => {
  const page = await openApp(browser);
  const r = await page.evaluate(() => { const c = document.createElement('canvas'); c.width = c.height = 400; const x = c.getContext('2d');
    x.fillStyle = '#1e1812'; x.fillRect(0, 0, 400, 400); for (let i = 0; i < 300; i++) { x.fillStyle = 'rgba(' + (30 + i % 14) + ',' + (22 + i % 9) + ',16,.6)'; x.fillRect((i * 37) % 400, (i * 91) % 400, 12, 5); }
    x.fillStyle = '#d9b08c'; x.beginPath(); x.ellipse(200, 200, 110, 140, 0, 0, 7); x.fill();
    x.fillStyle = '#211710'; x.beginPath(); x.ellipse(150, 230, 40, 70, 0, 0, 7); x.fill();      /* shadow, the same colour as the backdrop */
    loadCanvas(c, 't'); const u = autoUniform(); return u ? { shadow: u.mask[230 * 400 + 150], face: u.mask[150 * 400 + 220], out: u.mask[20 * 400 + 20] } : null; });
  assert.ok(r, 'backdrop accepted');
  assert.equal(r.shadow, 255, 'shadow is part of the head'); assert.equal(r.face, 255); assert.equal(r.out, 0);
});

test('Auto sensitivity and Shrink/grow sliders re-run Auto with the new values', async () => {
  const page = await openApp(browser);
  const r = await page.evaluate(async () => { const c = document.createElement('canvas'); c.width = c.height = 400; const x = c.getContext('2d');
    x.fillStyle = '#e8e8e8'; x.fillRect(0, 0, 400, 400); x.fillStyle = '#2a2a2a'; x.beginPath(); x.arc(200, 200, 100, 0, 7); x.fill();
    x.fillStyle = '#c8c8c8'; x.beginPath(); x.arc(330, 80, 30, 0, 7); x.fill();                           /* a faint patch: only the sensitive setting keeps it */
    loadCanvas(c, 't'); const n = () => { let k = 0; for (const v of st.mask) k += v >= 128 ? 1 : 0; return k; };
    st.autoSens = 50; autoLive(); const base = n(); st.autoSens = 15; autoLive(); const low = n(); st.autoSens = 90; autoLive(); const high = n();
    st.autoSens = 50; st.autoShrink = 6; autoLive(); const shrunk = n(); st.autoShrink = -6; autoLive(); const grown = n(); return { base, low, high, shrunk, grown }; });
  assert.ok(r.high >= r.base && r.base >= r.low, JSON.stringify(r));
  assert.ok(r.high > r.low, 'sensitivity changes the result ' + JSON.stringify(r));
  assert.ok(r.shrunk < r.base * .95 && r.grown > r.base * 1.05, 'shrink and grow ' + JSON.stringify(r));
});

test('autoUniformAsync gives the same result as autoUniform and lets the page breathe while it works', async () => {
  const page = await openApp(browser);
  const r = await page.evaluate(async () => {
    const c = document.createElement('canvas'); c.width = c.height = 1400; const x = c.getContext('2d');
    x.fillStyle = '#efe3b4'; x.fillRect(0, 0, 1400, 1400); x.fillStyle = '#2a2a24'; x.beginPath(); x.ellipse(700, 760, 380, 460, 0, 0, 7); x.fill();
    loadCanvas(c, 't');
    const a = autoUniform(); let ticks = 0; const timer = setInterval(() => ticks++, 1);
    const b = await autoUniformAsync(); clearInterval(timer);
    let diff = 0; for (let i = 0; i < a.mask.length; i++) if (a.mask[i] !== b.mask[i]) diff++;
    return { diff, same: a.bg === b.bg, ticks };
  });
  assert.equal(r.diff, 0, 'identical mask');
  assert.ok(r.same);
  assert.ok(r.ticks >= 5, 'the page got turns while Auto worked: ' + r.ticks);
});

test('dragging an Auto slider re-runs Auto in the background; only the newest run counts', async () => {
  const page = await openApp(browser);
  const r = await page.evaluate(async () => {
    const c = document.createElement('canvas'); c.width = c.height = 500; const x = c.getContext('2d');
    x.fillStyle = '#efe3b4'; x.fillRect(0, 0, 500, 500); x.fillStyle = '#2a2a24'; x.beginPath(); x.ellipse(250, 260, 120, 160, 0, 0, 7); x.fill();
    loadCanvas(c, 't'); const cnt = () => { let n = 0; for (let i = 0; i < st.mask.length; i++) if (st.mask[i] >= 128) n++; return n; }; st.autoSens = 50; autoLive(); const base = cnt();
    st.autoShrink = 30; autoRetune(); await new Promise((res) => setTimeout(res, 1200));
    const shrunk = cnt(); st.autoShrink = 0; autoRetune(); st.autoShrink = 30; autoRetune();   // two quick changes: the last one wins
    await new Promise((res) => setTimeout(res, 1500)); return { base, shrunk, last: cnt(), flight: autoFlight };
  });
  assert.ok(r.shrunk < r.base * .95, JSON.stringify(r));
  assert.ok(Math.abs(r.last - r.shrunk) < r.base * .01, 'the newest value (30) is what ends up applied: ' + JSON.stringify(r));
  assert.equal(r.flight, 0);
});
