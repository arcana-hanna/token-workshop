import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { launch, openApp, settle } from './helpers.mjs';

let browser;
before(async () => { browser = await launch(); });
after(async () => { await browser.close(); });

const hexAt = (page, fx, fy) => page.evaluate(([fx, fy]) => {
  const c = document.querySelector('#cv'), d = viewCtx.getImageData(Math.floor(c.width * fx), Math.floor(c.height * fy), 1, 1).data;
  return d[3] < 200 ? null : '#' + [d[0], d[1], d[2]].map((v) => v.toString(16).padStart(2, '0')).join('');
}, [fx, fy]);
const clickToken = async (page, fx, fy, opts = {}) => {
  const b = await page.locator('#cv').boundingBox();
  await page.mouse.click(b.x + b.width * fx, b.y + b.height * fy, opts);
};
const dropperFor = (page, id) => page.locator(`[data-for=${id}] + .dropper`);

test('dropper picks the colour you see and switches off', async () => {
  const page = await openApp(browser, { step: 'ring' });
  await settle(page);
  const want = await hexAt(page, 0.5, 0.5);
  assert.ok(want, 'the token centre is opaque');
  await dropperFor(page, 'color').click();
  assert.equal(await dropperFor(page, 'color').getAttribute('aria-pressed'), 'true');
  await clickToken(page, 0.5, 0.5);
  const r = await page.evaluate(() => ({ color: st.color, key: st.colorKey, grad: st.gradOn, on: !!document.querySelector('#cv').dataset.dropper }));
  assert.equal(r.color, want);
  assert.equal(r.key, 'Custom');
  assert.equal(r.grad, false);
  assert.equal(r.on, false);
  assert.equal(await dropperFor(page, 'color').getAttribute('aria-pressed'), 'false');
  assert.deepEqual(page.errors, []);
});

test('while picking, the preview does not paint or select; Esc cancels', async () => {
  const page = await openApp(browser, { step: 'ring' });
  await settle(page);
  await page.evaluate(() => { window.__m = st.mask; window.__v = [st.ix, st.iy, st.zoom]; window.__c = st.color; });
  await dropperFor(page, 'color').click();
  await page.keyboard.press('Escape');
  assert.equal(await dropperFor(page, 'color').getAttribute('aria-pressed'), 'false');
  await dropperFor(page, 'color').click();
  const b = await page.locator('#cv').boundingBox();
  await page.mouse.move(b.x + b.width * 0.4, b.y + b.height * 0.5);
  await page.mouse.down();
  await page.mouse.move(b.x + b.width * 0.6, b.y + b.height * 0.5, { steps: 5 });
  await page.keyboard.press('Escape');   // cancelled mid-press: nothing is applied
  await page.mouse.up();
  const r = await page.evaluate(() => ({ same: st.mask === window.__m, view: [st.ix, st.iy, st.zoom], color: st.color, c0: window.__c }));
  assert.equal(r.same, true, 'selection untouched');
  assert.deepEqual(r.view, await page.evaluate(() => window.__v), 'picture not moved');
  assert.equal(r.color, r.c0);
    assert.deepEqual(page.errors, []);
});

test('clicking empty space keeps picking and changes nothing', async () => {
  const page = await openApp(browser, { step: 'ring' });
  await settle(page);
  await page.evaluate(() => { window.__c0 = st.color; });
  const corner = await hexAt(page, 0.01, 0.01);
  assert.equal(corner, null, 'corner is see-through');
  await dropperFor(page, 'color').click();
  await clickToken(page, 0.01, 0.01);
  assert.equal(await dropperFor(page, 'color').getAttribute('aria-pressed'), 'true');
  assert.equal(await page.evaluate(() => st.color), await page.evaluate(() => window.__c0));
  await page.mouse.click(5, 5);   // elsewhere in the page ends the pick
  assert.equal(await dropperFor(page, 'color').getAttribute('aria-pressed'), 'false');
});

test('the custom colour box is still there and labelled', async () => {
  const page = await openApp(browser, { step: 'ring' });
  assert.equal(await page.locator('#color').getAttribute('title'), 'Choose any colour');
  assert.ok(await page.locator('#color').isVisible());
});

test('dropper works with touch (press, slide, lift)', async () => {
  const page = await openApp(browser, { step: 'ring', touch: true, width: 420, height: 900 });
  await settle(page);
  const want = await hexAt(page, 0.5, 0.5);
  await page.evaluate(() => document.querySelector('[data-for=color] + .dropper').click());
  const b = await page.locator('#cv').boundingBox();
  await page.touchscreen.tap(b.x + b.width / 2, b.y + b.height / 2);
  assert.equal(await page.evaluate(() => st.color), want);
});
