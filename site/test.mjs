// node site/test.mjs : the page works by keyboard, by touch, without motion, without WebGL and without JavaScript,
// asks nothing of other servers, and survives the edits release.sh makes to index.html.
import { createRequire } from 'module'; import assert from 'node:assert'; import { readFileSync } from 'node:fs'; import { createServer } from 'node:http';
const { chromium } = createRequire(process.env.PLAYWRIGHT_DIR || import.meta.url)('playwright');
const root = new URL('../', import.meta.url), html = readFileSync(new URL('index.html', root), 'utf8'), V = html.match(/id="ver">([\d.]+)</)[1];

// release.sh finds the version by these exact shapes
assert.match(html, /<span id="ver-hero">[\d.]+</); assert.match(html, /var DL_BASE = "[^"]+\/v[\d.]+\/";/);
const next = html.replace(/(<span id="ver(-hero)?">)[^<]*/g, '$19.9.9').replace(/(releases\/download\/)v\d+\.\d+\.\d+\//g, '$1v9.9.9/').replace(/(MindReader-)[0-9.]+(\.dmg)/g, '$19.9.9$2');
assert.ok(!next.includes(V), 'a release leaves no trace of the old version'); assert.equal(next.match(/MindReader-9\.9\.9\.dmg/g).length, 5);
for (const id of ['nav-dl', 'hero-dl', 'install-dl', 'final-dl', 'releases-link', 'foot-releases']) assert.equal(html.split(`id="${id}"`).length, 2, id);

const type = { html: 'text/html', css: 'text/css', js: 'text/javascript', xml: 'text/xml', woff2: 'font/woff2', png: 'image/png', jpg: 'image/jpeg' };
const web = createServer((q, r) => { try { const f = new URL('.' + q.url.replace('/mind-reader', '').split('?')[0].replace(/\/$/, '/index.html'), root), d = readFileSync(f); r.writeHead(200, { 'content-type': type[f.pathname.split('.').pop()] }).end(d); } catch { r.writeHead(404).end(); } }).listen(0);
const home = `http://localhost:${web.address().port}/mind-reader/`;
const b = await chromium.launch({ channel: 'chromium', args: ['--use-angle=metal', '--enable-gpu'] });
const open = async (o, q = '') => { const c = await b.newContext(o), p = await c.newPage(); p.err = []; p.out = []; p.on('pageerror', e => p.err.push(e.message)); p.on('console', m => m.type() === 'error' && p.err.push(m.text())); p.on('request', r => !r.url().startsWith(home) && !r.url().startsWith('blob:') && p.out.push(r.url())); await p.goto(home + q); await p.waitForTimeout(700); return p; };
const walk = async p => { for (let y = 0, H = await p.evaluate(() => document.documentElement.scrollHeight); y < H; y += 300) { await p.evaluate(y => scrollTo({ top: y, behavior: 'instant' }), y); await p.waitForTimeout(16); } };
const fits = (p, w) => p.evaluate(() => document.documentElement.scrollWidth <= innerWidth && ![...document.querySelectorAll('main *')].some(e => { const r = e.getBoundingClientRect(); return r.width && r.right > innerWidth + 1 && !e.closest('[aria-hidden],.stick,.lamp'); })).then(ok => assert.ok(ok, 'overflows at ' + w));

for (const [w, h] of [[1280, 800], [768, 1024], [360, 740]]) {
  const p = await open({ viewport: { width: w, height: h } }), ta = p.locator('#demo textarea'), v = () => ta.inputValue(), invites = () => p.locator('.try').evaluateAll(a => a.filter(e => !e.closest('.used')).length);
  // the first heading is typed, suggested, accepted, and then left alone
  await p.waitForFunction(() => document.querySelector('#top .g.sug b.part'), null, { timeout: 4000 }); await p.waitForFunction(() => document.querySelectorAll('#top .g b.on').length === 7 && !document.querySelector('#top .part, #tip.up'), null, { timeout: 5000 });
  // three invitations, each gone once taken up; a key works even when nothing is suggested
  assert.equal(await invites(), 3); await p.waitForFunction(() => +document.querySelector('#tally').textContent >= 5, null, { timeout: 1500 });
  await ta.click(); assert.equal(await v(), ''); await p.keyboard.type('Let me know if '); await p.keyboard.press('Tab'); assert.equal((await v()).trimEnd(), 'Let me know if you');
  await p.keyboard.press('Escape'); assert.equal(await p.locator('.m-g').textContent(), ''); await p.keyboard.press('Tab'); assert.notEqual(await p.evaluate(() => document.activeElement.tagName), 'TEXTAREA', 'Tab leaves the field');
  await ta.focus(); await p.keyboard.type(' h'); const said = (await v()).trim().split(/\s+/).length, had = (await p.waitForTimeout(600), +await p.locator('#tally').textContent()); await p.keyboard.press('`'); assert.match(await v(), /^Let me know if you have any questions/);
  await p.waitForTimeout(700); assert.equal(+await p.locator('#tally').textContent() - had, (await v()).trim().split(/\s+/).length - said + 1, 'the menu bar counts what was accepted'); await fits(p, w);
  await p.locator('[data-key=esc]').click(); assert.equal(await p.locator('.m-g').textContent(), ''); await p.locator('[data-key=tab]').click(); assert.notEqual(await p.locator('.m-g').textContent(), '', 'a key always answers'); assert.equal(await invites(), 2, 'keys');
  const len = p.locator('#len'); await len.scrollIntoViewIfNeeded(); const q = await len.boundingBox(); await p.mouse.move(q.x + q.width * .45, q.y + 30); await p.mouse.down(); await p.mouse.move(q.x + q.width * .98, q.y + 30, { steps: 6 }); await p.mouse.up(); assert.equal(await len.inputValue(), '5', 'drag');
  await len.press('ArrowLeft'); assert.equal(await p.locator('#lname').textContent(), 'Very long');
  const word = p.locator('[name=copied]'); await word.scrollIntoViewIfNeeded(); await word.click(); assert.match(await p.locator('#out').textContent(), /door/);
  await p.locator('#seg label').nth(1).click(); await p.waitForTimeout(900); assert.match(await p.locator('#rw').textContent(), /^Report by tomorrow/);
  assert.equal(await invites(), 0, 'every invitation taken up'); await walk(p); await fits(p, w); const s = p.locator('summary').nth(1); await s.focus(); await p.keyboard.press('Enter'); assert.ok(await p.locator('details').nth(1).evaluate(d => d.open));
  await p.waitForTimeout(2000);
  // every heading ends up written, and every focused thing is on screen and visible
  assert.equal(await p.locator('.g b:not(.on)').count(), 0, 'headings written');
  await p.evaluate(() => scrollTo({ top: 0, behavior: 'instant' })); await p.evaluate(() => { document.documentElement.style.scrollBehavior = 'auto'; document.activeElement.blur(); }); let n = 0, lost = [];
  for (; n < 60; n++) { await p.keyboard.press('Tab'); await p.waitForTimeout(60); const r = await p.evaluate(() => { const e = document.activeElement; if (e === document.body) return null; const f = e.type === 'radio' ? e.parentNode : e, q = f.getBoundingClientRect(); return { top: q.top | 0, sy: scrollY | 0, id: e.id || e.textContent.slice(0, 20) || e.name, ok: q.bottom > 0 && q.top < innerHeight && getComputedStyle(f).visibility === 'visible' }; }); if (!r) break; if (!r.ok) lost.push([w, r.id, r.top, r.sy].join(' ')); }
  assert.ok(n > 20 && n < 60, 'Tab reaches the end: ' + n); assert.deepEqual(lost, [], 'focus stays visible');
  assert.deepEqual(p.err, []); assert.deepEqual(p.out, [], 'no outside requests'); await p.context().close(); console.log(w, 'ok');
}
for (const [name, o, q] of [['reduced motion', { reducedMotion: 'reduce' }, ''], ['no WebGL', {}, '?nogl'], ['no JavaScript', { javaScriptEnabled: false }, '']]) {
  const p = await open({ viewport: { width: 1280, height: 800 }, ...o }, q); if (name !== 'no JavaScript') { await walk(p); await fits(p, name); }
  for (const s of ['h1', '#edge h2', '#dusk .last h2', '#setup', '#install h3', '#hero-dl']) { const l = p.locator(s).first(); await l.scrollIntoViewIfNeeded(); assert.ok(await l.isVisible(), `${name}: ${s}`); }
  assert.deepEqual(p.err, [], name); await p.context().close(); console.log(name, 'ok');
}
{ // if the script never arrives, the page falls back to plain, readable text
  const p = await b.newPage(); await p.route('**/site.js', r => r.abort()); await p.goto(home); await p.waitForTimeout(500);
  assert.equal(await p.locator('#top .g').evaluate(e => getComputedStyle(e).opacity + getComputedStyle(e.firstElementChild || e).opacity), '11'); assert.ok(!await p.evaluate(() => document.documentElement.classList.contains('js'))); console.log('script missing ok');
}
await b.close(); web.close();
