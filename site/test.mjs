// node site/test.mjs : the page works by keyboard, by touch, without motion, without WebGL and without JavaScript,
// asks nothing of other servers, and survives the edits release.sh makes to index.html.
import { createRequire } from 'module'; import assert from 'node:assert'; import { readFileSync, readdirSync } from 'node:fs'; import { createServer } from 'node:http'; import { execFileSync } from 'node:child_process';
const { chromium } = createRequire(process.env.PLAYWRIGHT_DIR || import.meta.url)('playwright');
const root = new URL('../', import.meta.url), html = readFileSync(new URL('index.html', root), 'utf8'), V = html.match(/id="ver">([\d.]+)</)[1];

// release.sh finds the version by these exact shapes
assert.match(html, /<span id="ver-hero">[\d.]+</); assert.match(html, /var DL_BASE = "[^"]+\/v[\d.]+\/";/);
const next = html.replace(/(<span id="ver(-hero)?">)[^<]*/g, '$19.9.9').replace(/(releases\/download\/)v\d+\.\d+\.\d+\//g, '$1v9.9.9/').replace(/(MindReader-)[0-9.]+(\.dmg)/g, '$19.9.9$2');
assert.ok(!next.includes(V), 'a release leaves no trace of the old version'); assert.equal(next.match(/MindReader-9\.9\.9\.dmg/g).length, 5);
assert.ok(!/noindex/.test(html), 'search engines may list the page');
// no personal details in public text; the repository address is the only place the account name may appear
const read = f => readFileSync(new URL(f, root), 'utf8'), key = readdirSync(root).find(f => /^[0-9a-f]{32}\.txt$/.test(f));
for (const f of ['index.html', 'README.md', 'stats.html', '404.html', 'autocomplete-for-mac.html', 'cotypist-alternatives.html', 'llms.txt', 'robots.txt', 'sitemap.xml']) assert.ok(!/leonardo|eloi|gmail\.com/i.test(readFileSync(new URL(f, root), 'utf8').replace(/leonardoeloi\/mind-reader/g, '')), 'personal details in ' + f);
for (const id of ['nav-dl', 'hero-dl', 'install-dl', 'final-dl', 'releases-link', 'foot-releases']) assert.equal(html.split(`id="${id}"`).length, 2, id);

{ // what search engines and assistants read: each listed page says who it is, once, and its date is the one a reader sees
  const base = 'https://getmindreader.com/', map = [...read('sitemap.xml').matchAll(/<loc>([^<]+)<\/loc>(?:<lastmod>([^<]+))?/g)].map(m => [m[1].slice(base.length) || 'index.html', m[1], m[2]]), titles = new Set();
  assert.equal(map.length, 3); assert.match(read('robots.txt'), /^User-agent: \*\nAllow: \/\n\nSitemap: https:\/\/getmindreader\.com\/sitemap\.xml$/m); assert.ok(!/disallow/i.test(read('robots.txt'))); assert.equal(read(key), key.slice(0, 32), 'the IndexNow key is its own name');
  const ids = f => new Set([...read(f).matchAll(/ id="([^"]+)"/g)].map(m => m[1])), linked = (f, to) => { const [path, id] = to.split('#'), t = path.replace(/^\.?\//, '') || (path ? 'index.html' : f); assert.ok(read(t), t); if (id) assert.ok(ids(t).has(id), `${f} links to ${to}`); };
  for (const [f, url, day] of map) {
    const h = read(f), one = (re, what) => { const m = [...h.matchAll(re)]; assert.equal(m.length, 1, `${f}: ${what}`); return m[0][1]; };
    const title = one(/<title>([^<]+)</g, 'title'), about = one(/<meta name="description" content="([^"]+)"/g, 'description'); assert.ok(title.length <= 60 && about.length > 110 && about.length <= 160, `${f}: ${title.length}, ${about.length}`); assert.ok(!titles.has(title)); titles.add(title);
    assert.equal(one(/<link rel="canonical" href="([^"]+)"/g, 'canonical'), url); assert.equal([...h.matchAll(/<h1[ >]/g)].length, 1); assert.ok(!/noindex/.test(h)); one(/<link rel="describedby" href="(llms\.txt)"/g, 'llms.txt');
    const graph = JSON.parse(one(/<script type="application\/ld\+json">(.*?)<\/script>/gs, 'structured data'))['@graph'], a = graph.find(x => x['@type'] === 'Article'); assert.ok(graph.some(x => x['@type'] === 'Organization')); assert.ok(!/"(aggregateRating|review|Person)"/.test(JSON.stringify(graph)), 'no made-up ratings, no person');
    assert.equal(!!a, !!day); if (a) { assert.equal(day, one(/<time datetime="([^"]+)"/g, 'date')); assert.equal(day, a.dateModified); assert.equal(a.headline, title); assert.ok(!/\d+\.\d+\.\d+/.test(h.replace(/AGPL-3\.0/g, '')), 'release.sh does not touch this page, so it names no version'); }
    for (const m of h.matchAll(/ href="(?!https?:|mailto:)([^"]+)"/g)) linked(f, m[1].split('?')[0]);
  }
  for (const f of ['stats.html', '404.html']) assert.match(read(f), /<meta name="robots" content="noindex/); for (const m of read('llms.txt').matchAll(/\]\(https:\/\/getmindreader\.com(\/[^)]*)\)/g)) linked('llms.txt', m[1]);
}

const type = { html: 'text/html', css: 'text/css', js: 'text/javascript', json: 'application/json', xml: 'text/xml', woff2: 'font/woff2', png: 'image/png', jpg: 'image/jpeg', webp: 'image/webp', txt: 'text/plain' };
const web = createServer((q, r) => { try { const f = new URL('.' + q.url.replace('/mind-reader', '').split('?')[0].replace(/\/$/, '/index.html'), root), d = readFileSync(f); r.writeHead(200, { 'content-type': type[f.pathname.split('.').pop()] }).end(d); } catch { r.writeHead(404).end(); } }).listen(0);
const home = `http://localhost:${web.address().port}/mind-reader/`;
const b = await chromium.launch({ channel: 'chromium', args: ['--use-angle=metal', '--enable-gpu'] });
const open = async (o, q = '') => { const c = await b.newContext(o), p = await c.newPage(); p.err = []; p.out = []; p.on('pageerror', e => p.err.push(e.message)); p.on('console', m => m.type() === 'error' && p.err.push(m.text())); p.on('request', r => !r.url().startsWith(home) && !r.url().startsWith('blob:') && p.out.push(r.url())); await p.goto(home + q); await p.waitForTimeout(700); return p; };
const walk = async p => { for (let y = 0, H = await p.evaluate(() => document.documentElement.scrollHeight); y < H; y += 300) { await p.evaluate(y => scrollTo({ top: y, behavior: 'instant' }), y); await p.waitForTimeout(16); } };
const fits = (p, w) => p.evaluate(() => document.documentElement.scrollWidth <= innerWidth && ![...document.querySelectorAll('main *')].some(e => { const r = e.getBoundingClientRect(); return r.width && r.right > innerWidth + 1 && !e.closest('[aria-hidden],.stick,.lamp'); })).then(ok => assert.ok(ok, 'overflows at ' + w));

for (const [w, h] of [[1280, 800], [768, 1024], [360, 740]]) {
  const p = await open({ viewport: { width: w, height: h } }), ta = p.locator('#demo textarea'), v = () => ta.inputValue(), invites = async () => { await p.waitForTimeout(450); return p.locator('.try').evaluateAll(a => a.filter(e => getComputedStyle(e).visibility === 'visible' && getComputedStyle(e).display !== 'none').map(e => e.textContent)); };
  // the first heading is typed, suggested, accepted, and then left alone
  await p.waitForFunction(() => document.querySelector('#top .g.sug b.part'), null, { timeout: 4000 }); await p.waitForFunction(() => document.querySelectorAll('#top .g b.on').length === 7 && !document.querySelector('#top .part, #tip.up'), null, { timeout: 5000 });
  // invitations, each gone once taken up: the field asks for a word, then for the key that keeps the suggestion; a key works even when nothing is suggested
  let asks = await invites(); assert.equal(asks.length, 4); assert.equal(asks[0], 'Type here to try it'); await p.waitForFunction(() => +document.querySelector('#tally').textContent >= 5, null, { timeout: 1500 });
  if (w === 1280) { await p.waitForFunction(() => document.querySelector('#demo textarea').value.length > 40, null, { timeout: 12000 }); await p.waitForFunction(() => !document.querySelector('#demo textarea').value, null, { timeout: 9000 }); await p.waitForTimeout(1500); assert.equal(await v(), '', 'the field rests empty between two examples'); }
  await ta.click(); assert.equal(await v(), ''); assert.equal((await invites()).length, 3); await p.keyboard.type('Let me know if '); asks = await invites(); assert.equal(asks[0], 'Now press Tab'); assert.equal(asks.length, 4); await p.keyboard.press('Tab'); assert.equal((await v()).trimEnd(), 'Let me know if you'); assert.equal((await invites()).length, 3);
  await p.keyboard.press('Escape'); assert.equal(await p.locator('.m-g').textContent(), ''); await p.keyboard.press('Tab'); assert.notEqual(await p.evaluate(() => document.activeElement.tagName), 'TEXTAREA', 'Tab leaves the field');
  await ta.focus(); await p.keyboard.type(' h'); const said = (await v()).trim().split(/\s+/).length, had = (await p.waitForTimeout(600), +await p.locator('#tally').textContent()); await p.keyboard.press('`'); assert.match(await v(), /^Let me know if you have any questions/);
  await p.waitForTimeout(700); assert.equal(+await p.locator('#tally').textContent() - had, (await v()).trim().split(/\s+/).length - said + 1, 'the menu bar counts what was accepted'); await fits(p, w);
  await p.locator('[data-key=esc]').click(); assert.equal(await p.locator('.m-g').textContent(), ''); await p.locator('[data-key=tab]').click(); assert.notEqual(await p.locator('.m-g').textContent(), '', 'a key always answers'); assert.equal((await invites()).length, 3, 'keys');
  const len = p.locator('#len'); await len.scrollIntoViewIfNeeded(); const q = await len.boundingBox(); await p.mouse.move(q.x + q.width * .45, q.y + 30); await p.mouse.down(); await p.mouse.move(q.x + q.width * .98, q.y + 30, { steps: 6 }); await p.mouse.up(); assert.equal(await len.inputValue(), '5', 'drag');
  await len.press('ArrowLeft'); assert.equal(await p.locator('#lname').textContent(), 'Very long');
  const word = p.locator('[name=copied]'); await word.scrollIntoViewIfNeeded(); await word.click(); assert.match(await p.locator('#out').textContent(), /door/);
  await p.locator('#seg label').nth(1).click(); await p.waitForTimeout(900); assert.match(await p.locator('#rw').textContent(), /^Report by tomorrow/);
  assert.equal((await invites()).length, 1, 'every invitation taken up but the push'); await walk(p); await fits(p, w); const s = p.locator('summary').nth(1); await s.focus(); await p.keyboard.press('Enter'); assert.ok(await p.locator('details').nth(1).evaluate(d => d.open));
  await p.waitForTimeout(2000);
  // every heading ends up written, and every focused thing is on screen and visible
  assert.equal(await p.locator('.g b:not(.on)').count(), 0, 'headings written');
  await p.evaluate(() => scrollTo({ top: 0, behavior: 'instant' })); await p.evaluate(() => { document.documentElement.style.scrollBehavior = 'auto'; document.activeElement.blur(); }); let n = 0, lost = [];
  for (; n < 60; n++) { await p.keyboard.press('Tab'); await p.waitForTimeout(60); const r = await p.evaluate(() => { const e = document.activeElement; if (e === document.body) return null; const f = e.type === 'radio' ? e.parentNode : e, q = f.getBoundingClientRect(); return { top: q.top | 0, sy: scrollY | 0, id: e.id || e.textContent.slice(0, 20) || e.name, ok: q.bottom > 0 && q.top < innerHeight && getComputedStyle(f).visibility === 'visible' }; }); if (!r) break; if (!r.ok) lost.push([w, r.id, r.top, r.sy].join(' ')); }
  assert.ok(n > 20 && n < 60, 'Tab reaches the end: ' + n); assert.deepEqual(lost, [], 'focus stays visible');
  assert.deepEqual(p.err, []); assert.deepEqual(p.out, [], 'no outside requests'); await p.context().close(); console.log(w, 'ok');
}
{ // every app that is named wears its own logo: the names in the page, and those the window takes on. The order is that of site/apps.webp
  const p = await open({ viewport: { width: 1280, height: 800 } }), order = ['Mail', 'Slack', 'Safari', 'Chrome', 'Notes', 'Pages', 'Terminal'], js = readFileSync(new URL('site/site.js', root), 'utf8');
  const worn = () => p.evaluate(async () => { const i = new Image(); i.src = 'site/apps.webp'; await i.decode(); return [...document.querySelectorAll('.app')].map(e => { const s = getComputedStyle(e, '::before'); return [e.dataset.app, s.backgroundImage.includes('apps.webp') && s.display !== 'none' && i.naturalWidth === 7 * i.naturalHeight ? +s.getPropertyValue('--n') : -1]; }); }), own = names => names.map(n => [n, order.indexOf(n)]);
  assert.deepEqual(await worn(), own(['Mail', 'Slack', 'Safari', 'Chrome', 'Mail', 'Slack', 'Mail', 'Mail', 'Notes', 'Slack', 'Safari', 'Chrome']));
  const taken = [...new Set([...js.matchAll(/at\("(\w+)"|\["(Terminal|Pages|Notes)"/g)].map(m => m[1] || m[2]))]; assert.deepEqual(taken.sort(), ['Mail', 'Notes', 'Pages', 'Slack', 'Terminal']);
  for (const n of taken) { await p.evaluate(n => { document.querySelector('#wname').dataset.app = n; }, n); assert.deepEqual((await worn())[4], own([n])[0]); } await p.context().close(); console.log('logos ok');
}
{ // the visitor writes the page: type, then nothing but Tab, down to the download
  const p = await open({ viewport: { width: 1440, height: 900 } }), at = () => p.evaluate(() => ({ y: scrollY, id: document.activeElement.id, armed: document.querySelector('#pen').classList.contains('armed') })), rest = async () => { for (let y = -1, n; (n = (await at()).y) !== y; y = n) await p.waitForTimeout(140); };
  await p.waitForTimeout(3500); assert.equal(await p.locator('.m-n').evaluate(e => e.offsetHeight), 0, 'the hidden invitation takes no line, so Download stays put'); await p.click('#demo textarea'); await p.keyboard.type('We sail to Crete on <b>Sunday</b>'); await p.keyboard.press('Tab'); assert.notEqual((await at()).id, 'pen', 'no invitation yet, so Tab is the browser\u2019s');
  await p.click('#demo textarea', { position: { x: 760, y: 12 } }); await p.waitForSelector('#demo.ready'); await p.waitForFunction(() => /Tab takes/.test(document.querySelector('#demo [role=status]').textContent), null, { timeout: 2000 }); await p.keyboard.press('Escape'); await p.keyboard.press('Tab'); assert.notEqual((await at()).id, 'pen', 'Escape gives Tab back'); await p.click('#demo textarea', { position: { x: 760, y: 12 } }); await p.waitForSelector('#demo.ready'); await p.keyboard.press('Tab');
  let s = await at(); assert.deepEqual([s.id, s.armed], ['pen', true]); await rest(); assert.match(await p.textContent('#state'), /^We sail to Crete on <b>Sunday<\/b>\. /, 'shown as text, never as markup');
  await p.keyboard.press('Tab'); await rest(); await p.waitForTimeout(700); assert.equal(await p.locator('#context .g b.on').count(), 2, 'half a heading'); await p.waitForTimeout(1800); assert.equal(await p.locator('#context .g b.on').count(), 2, 'and it waits');
  await p.keyboard.press('Tab'); await p.waitForTimeout(500); assert.equal(await p.locator('#context .g b.on').count(), 3, 'Tab keeps one word'); await p.keyboard.press('`'); await p.waitForTimeout(700); assert.equal(await p.locator('#context .g b.on').count(), 5, 'the backtick keeps all');
  await p.keyboard.press('Escape'); assert.equal((await at()).armed, false); await p.keyboard.press('Tab'); assert.notEqual((await at()).id, 'pen', 'Escape gives Tab back here too'); await p.keyboard.press('Shift+Tab'); assert.deepEqual([(await at()).id, (await at()).armed], ['pen', false], 'arriving with Tab does not switch it on'); await p.keyboard.press('Tab'); assert.notEqual((await at()).id, 'pen', 'so nobody is caught');
  await p.click('#pen'); let n = 0, out = 0; for (; n < 60 && (s = await at()).id !== 'final-dl'; n++) { await p.keyboard.press('Tab'); await rest(); if (await p.evaluate(() => MR.active() === 'edge')) for (let k = 0; k < 12; k++) { out += await p.evaluate(() => { const w = document.querySelector('#wall').getBoundingClientRect(); return [...document.querySelectorAll('#mine p span')].filter(e => { const r = e.getBoundingClientRect(); return e.style.opacity === '1' && (r.left < w.left - 1 || r.right > w.right + 1 || r.top < w.top - 1 || r.bottom > w.bottom + 1); }).length; }); await p.waitForTimeout(40); } }
  assert.ok(n < 60, 'Tab reaches the download'); assert.equal(out, 0, 'no word gets out of the Mac'); assert.equal((await at()).armed, false, 'and then Tab is free');
  await p.waitForTimeout(1600); const sum = await p.evaluate(() => MR.sum.words), said = await p.textContent('#score'); assert.match(said, new RegExp(`^You typed 6 words\\. The page finished ${sum}\\. $`), said); assert.equal(+await p.textContent('.bar .tally'), sum); assert.deepEqual(p.err, []); assert.deepEqual(p.out, [], 'the sentence is sent nowhere');
  assert.equal(await p.evaluate(() => localStorage.length + sessionStorage.length + document.cookie.length), 0, 'or kept'); await p.context().close(); console.log('written with Tab ok', n, 'presses');
}
for (const [name, o, q] of [['reduced motion', { reducedMotion: 'reduce' }, ''], ['no WebGL', {}, '?nogl'], ['no JavaScript', { javaScriptEnabled: false }, '']]) {
  const p = await open({ viewport: { width: 1280, height: 800 }, ...o }, q); if (name !== 'no JavaScript') { await walk(p); await fits(p, name); }
  for (const s of ['h1', '#edge h2', '#dusk .last h2', '#setup', '#install h3', '#hero-dl']) { const l = p.locator(s).first(); await l.scrollIntoViewIfNeeded(); assert.ok(await l.isVisible(), `${name}: ${s}`); }
  assert.deepEqual(p.err, [], name); await p.context().close(); console.log(name, 'ok');
}
{ // if the script never arrives, the page falls back to plain, readable text
  const p = await b.newPage(); await p.route('**/site.js*', r => r.abort()); await p.goto(home); await p.waitForTimeout(500);
  assert.equal(await p.locator('#top .g').evaluate(e => getComputedStyle(e).opacity + getComputedStyle(e.firstElementChild || e).opacity), '11'); assert.ok(!await p.evaluate(() => document.documentElement.classList.contains('js'))); console.log('script missing ok');
}
{ // download counts: the daily count is right, and the page shows every version, from this site's own numbers
  execFileSync('python3', [new URL('stats/snapshot.py', root).pathname, '--test']);
  const { versions, days } = JSON.parse(readFileSync(new URL('stats/downloads.json', root))), sum = i => versions.reduce((n, v) => n + v[i], 0), [, installs, updates] = days[days.length - 1];
  assert.deepEqual([installs, updates], [sum(2), sum(3)]); assert.ok(days.every((d, i) => !i || (d[0] > days[i - 1][0] && d[2] >= days[i - 1][2])), 'days in order, and totals never fall');
  for (const [w, o] of [[1440, {}], [360, {}], [900, { reducedMotion: 'reduce' }]]) {
    const p = await open({ viewport: { width: w, height: 800 }, ...o }, 'stats.html'); await p.waitForSelector('main.ready');
    assert.equal(await p.textContent('#total'), (installs + updates).toLocaleString('en-US') + ' downloads'); assert.equal(await p.locator('#run i').count(), versions.length + 1); assert.equal(await p.locator('tbody tr').count(), versions.length);
    await p.locator('#run i').nth(3).hover(); assert.ok((await p.textContent('#said')).startsWith(versions[3][0] + ','), 'a capsule names its version');
    await p.locator('#chart').hover({ position: { x: 1, y: 90 } }); const n = +await p.textContent('#chart .end'); assert.ok(days.slice(0, 4).some(d => d[2] === n), 'the line reads out a day'); await p.locator('#chart').focus(); await p.keyboard.press('Home'); assert.equal(await p.textContent('#chart .end'), String(days[0][2]), 'the arrow keys read the line too'); await fits(p, 'stats ' + w);
    assert.equal(await p.evaluate(() => document.documentElement.scrollWidth), w); assert.deepEqual(p.err, []); assert.deepEqual(p.out, []); await p.context().close();
  }
  const p = await open({ javaScriptEnabled: false }, 'stats.html'); assert.ok(await p.locator('noscript p').isVisible()); assert.ok(!await p.locator('#chart').isVisible()); await p.context().close(); console.log('download counts ok');
}
for (const q of ['autocomplete-for-mac.html', 'cotypist-alternatives.html']) { // the reading pages
  for (const [w, o] of [[1280, {}], [768, {}], [360, { reducedMotion: 'reduce' }]]) {
    const p = await open({ viewport: { width: w, height: 800 }, ...o }, q); await p.waitForFunction(() => /MindReader-[\d.]+\.dmg$/.test(document.querySelector('.dl').href)); assert.equal(await p.locator('.dl[href$=".dmg"]').count(), 2, 'both buttons open the newest version');
    assert.equal(await p.evaluate(() => document.documentElement.scrollWidth), w); assert.equal(await p.evaluate(() => [...document.querySelectorAll('main *')].filter(e => !e.closest('.scroll') && e.getBoundingClientRect().right > innerWidth + 1).length), 0, 'only the table scrolls sideways');
    assert.deepEqual(p.err, []); assert.deepEqual(p.out, [], 'no outside requests'); await p.context().close();
  }
  const p = await open({ javaScriptEnabled: false }, q); assert.match(await p.locator('.dl').first().getAttribute('href'), /releases\/latest$/); assert.ok(await p.locator('table').isVisible()); await p.context().close(); console.log(q, 'ok');
}
await b.close(); web.close();
