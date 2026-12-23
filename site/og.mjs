// node site/og.mjs <page url> : redraws the sharing image (og.jpg) from the page's own first scene.
import { createRequire } from 'module';
const { chromium } = createRequire(process.env.PLAYWRIGHT_DIR || import.meta.url)('playwright');
const b = await chromium.launch({ channel: 'chromium', args: ['--use-angle=metal', '--enable-gpu'] }), p = await b.newPage({ viewport: { width: 1200, height: 630 }, deviceScaleFactor: 2 });
await p.goto(process.argv[2]); await p.addStyleTag({ content: `.stage{min-height:0!important;height:630px;padding:92px 0 0!important}.stage canvas{height:670px!important;top:0!important;bottom:auto!important}.composer{visibility:hidden}.stage .sub,.under,.bar>a:not(.brand){display:none!important}h1{font-size:104px!important}.menu{margin-bottom:0}
 .nav{position:absolute;inset:20px 0 auto!important}.bar{justify-content:center}.brand{margin:0!important;font-size:26px!important;gap:16px!important}.mark{--s:46px}` });
await p.waitForFunction(() => MR.hero.lit); await p.waitForTimeout(900); await p.evaluate(() => { MR.hero.to = .55; MR.hero.P = 0; }); await p.waitForTimeout(1500);
await p.screenshot({ path: new URL('og.jpg', import.meta.url).pathname, type: 'jpeg', quality: 86, scale: 'css' }); await b.close();
