// Pictures for the README and link previews. Needs playwright and ffmpeg: node scripts/make_images.mjs
import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
const { chromium } = await import('playwright');
const root = fileURLToPath(new URL('..', import.meta.url)), url = pathToFileURL(join(root, 'docs/index.html')).href, tmp = mkdtempSync(join(tmpdir(), 'aint-'));
const browser = await chromium.launch();
const ready = (page, name) => page.waitForFunction((n) => document.getElementById('summary').textContent.startsWith(n) && document.querySelector('#paper .loop'), name);

// 1. The demo: three documents being marked
{
  const page = await browser.newPage({ viewport: { width: 1440, height: 800 }, deviceScaleFactor: 1 });
  await page.goto(url); await ready(page, 'quote');
  // Drive the drawing by hand, so every frame lands where it should.
  const clip = { x: 0, y: 88, width: 1440, height: 640 };
  let n = 0;
  const shoot = async (hold = 1) => { const buf = join(tmp, `f${String(n++).padStart(3, '0')}.png`); await page.screenshot({ path: buf, clip }); for (let i = 1; i < hold; i++) { execFileSync('cp', [buf, join(tmp, `f${String(n++).padStart(3, '0')}.png`)]); } };
  for (const [i, name] of [['1', 'quote'], ['2', 'budget'], ['3', 'q3']]) {
    await page.locator('#samples button').nth(+i - 1).click(); await ready(page, name); await page.evaluate(() => scrollTo(0, 0));
    const seek = (t) => page.evaluate((ms) => { for (const a of document.getAnimations()) { a.pause(); a.currentTime = ms; } }, t);
    await seek(0); await shoot(3);
    for (let t = 80; t <= 1600; t += 110) { await seek(t); await shoot(); }
    await seek(4000); await shoot(20);
  }
  execFileSync('ffmpeg', ['-loglevel', 'error', '-y', '-framerate', '10', '-i', join(tmp, 'f%03d.png'), '-vf', 'scale=1088:-1:flags=lanczos,split[a][b];[a]palettegen=max_colors=96:stats_mode=full[p];[b][p]paletteuse=dither=none:diff_mode=rectangle', join(root, 'assets/demo.gif')]);
  await page.close();
}
// 2. The government table, close up
{
  const page = await browser.newPage({ viewport: { width: 1800, height: 1400 }, deviceScaleFactor: 2 });
  await page.goto(url); await page.locator('#samples button').nth(3).click(); await ready(page, 'us-arrests');
  await page.addStyleTag({ content: 'main{max-width:none!important}.ask,.findings,.result-head,header{display:none!important}.desk,.marked{display:block!important;padding:0!important}.sheet{box-shadow:none!important;border-radius:0!important}' });
  await page.waitForTimeout(2500);
  const svg = page.locator('#paper svg').first();
  await svg.evaluate((s) => { const v = s.getAttribute('viewBox').split(' ').map(Number); s.setAttribute('viewBox', `${v[0] + 12} 66 ${(v[2] - 20) * 0.826} 202`); s.parentElement.style.width = '1240px'; });
  await svg.screenshot({ path: join(root, 'assets/arrests.png') });
  await page.close();
}
// 3. Link preview and the picture of the checks. The numbers on the quote are the ones in samples/quote-harbour-cafe.pdf.
{
  const font = (family, file, weight) => `@font-face{font-family:${family};font-weight:${weight};src:url(data:font/woff2;base64,${readFileSync(join(root, 'web/fonts', file)).toString('base64')})}`;
  const css = `${font('Andika', 'andika-400.woff2', 400)}${font('Andika', 'andika-700.woff2', 700)}${font('Kalam', 'kalam-700.woff2', 700)}
    *{box-sizing:border-box;margin:0}body{width:1280px;font:400 24px/1.4 Andika;color:#1b2742;background:#f3f6fa linear-gradient(#dfe7f1 1px,transparent 1px);background-image:linear-gradient(#dfe7f1 1px,transparent 1px),linear-gradient(90deg,#dfe7f1 1px,transparent 1px);background-size:32px 32px;position:relative;overflow:hidden}
    .sheet{background:#fff;border-radius:6px;box-shadow:0 2px 4px rgb(27 39 66/.08),0 14px 32px rgb(27 39 66/.10)}
    .pen{font-family:Kalam;font-weight:700;color:#d5212e;white-space:nowrap}
    .bad{position:relative;white-space:nowrap}.date .bad{margin:0 10px}.said .bad{margin:0 16px}.bad svg{position:absolute;left:-13px;top:-5px;width:calc(100% + 26px);height:calc(100% + 10px);overflow:visible}
    .bad svg path{fill:none;stroke:#d5212e;stroke-width:3.5;stroke-linecap:round;vector-effect:non-scaling-stroke}`;
  const bad = (t) => `<span class="bad">${t}<svg viewBox="0 0 100 40" preserveAspectRatio="none"><path d="M22 5C4 9 0 18 2 25C6 38 38 40 62 38C88 35 100 27 98 17C95 4 62 1 38 2C26 2.500 16 5 11 9"/></svg></span>`;
  const tick = '<svg class="tick" width="24" height="24" viewBox="0 0 24 24"><path d="M4 13l5 6L20 5" fill="none" stroke="#2f8f5b" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  const row = (name, sum, amount, pen, cls = '') => `<tr class="${cls}"><td>${name}</td><td class="n soft">${sum}</td><td class="n">${pen ? bad(amount) : amount}</td><td class="m">${pen ? `<span class="pen">${pen}</span>` : cls === 'plain' ? '' : tick}</td></tr>`;
  const card = `<style>${css}
    body{height:640px}.logo{position:absolute;left:64px;top:56px}.logo svg{height:60px;width:auto;display:block}.logo .ink{fill:#1b2742}
    h1{position:absolute;left:64px;top:164px;font-size:80px;line-height:1.06;letter-spacing:-.025em}
    p{position:absolute;left:64px;top:362px;width:450px;font-size:27px;line-height:1.4;color:#36435d}
    .verdict{position:absolute;left:64px;top:518px;font-size:44px;line-height:1}
    .sheet{position:absolute;left:578px;top:52px;width:650px;height:546px;padding:30px 24px 0 36px;transform:rotate(-1.6deg)}
    h2{font-size:32px;line-height:1.2}.date{margin:8px 0 14px;font-size:22px;color:#36435d}.date .pen{font-size:29px;line-height:1;margin-left:20px}
    table{border-collapse:collapse;width:100%}td{height:47px;padding:0;font-size:24px}.n{text-align:right;font-variant-numeric:tabular-nums}.soft{color:#4a5872;font-size:21px}.m{width:128px;padding-left:22px}.m .pen{font-size:32px;line-height:1}
    .tick{display:block}.plain td{border-top:2px solid #cbd5e2}.last td{font-weight:700;font-size:27px}
  </style><div class="logo">${readFileSync(join(root, 'assets/logo.svg'), 'utf8')}</div>
  <h1>Spellcheck<br>for numbers</h1><p>Finds totals that don't add up in PDF, Word, Excel and PowerPoint</p><div class="verdict pen">The math ain't mathing</div>
  <div class="sheet"><h2>Quote</h2><div class="date">Valid until ${bad('Friday,')} 30 January 2027<span class="pen">Saturday</span></div>
  <table>${row('Brand refresh', '24 × 350', '8,400')}${row('Website design', '36 × 350', '12,600')}${row('Website build', '48 × 300', '14,400')}${row('Menu photography', '12 × 400', '4,800')}${row('Launch campaign', '15 × 480', '7,400', '7,200')}${row('Subtotal', '', '47,400', '', 'plain')}${row('VAT', '5%', '2,730', '2,370')}${row('Total', 'AED', '50,130', '', 'last')}</table></div>`;
  const page = await browser.newPage({ viewport: { width: 1280, height: 640 }, deviceScaleFactor: 2 });
  await page.setContent(card); await page.evaluate(() => document.fonts.ready);
  await page.screenshot({ path: join(root, 'docs/social.png') });
  const tile = (title, body) => `<div class="sheet tile"><h3>${title}</h3><div class="body${title === 'Totals' ? '' : ' said'}">${body}</div></div>`;
  await page.setContent(`<style>${css}body{padding:32px;display:grid;grid-template-columns:repeat(3,1fr);gap:24px}
    .tile{padding:24px 28px 26px;height:256px}.said .pen{display:block;margin-top:10px}h3{font-size:21px;color:#4a5872;font-weight:400}.body{margin-top:18px;font-size:26px;line-height:1.55}.body .pen{font-size:32px;line-height:1.2}.sum{display:grid;grid-template-columns:auto 1fr;column-gap:32px;justify-content:start;font-variant-numeric:tabular-nums}.sum b{border-top:2px solid #1b2742;font-weight:400}.sum .r{text-align:right}.sum .pen{align-self:end}code{font:400 25px/1.55 Andika}</style>
    ${tile('Totals', `<div class="sum"><span class="r">1,200</span><i></i><span class="r">3,400</span><i></i><span class="r">800</span><i></i></div><div style="border-top:2px solid #1b2742;width:70px"></div><div>${bad('4,600')}<span class="pen" style="margin-left:36px">5,400</span></div>`)}
    ${tile('Percentages', `156 of 240 people<br>said yes, or${bad('62%')}<span class="pen">65%</span>`)}
    ${tile('Growth', `Sales grew${bad('12%')}<br>from 1,350 to 1,480<span class="pen">9.6%</span>`)}
    ${tile('Dates', `Due on${bad('Friday,')}<br>26 December 2026<span class="pen">Saturday</span>`)}
    ${tile('Excel formulas', `The costs are in B2 to B9<br><span style="margin-left:-10px"></span>${bad('=SUM(B2:B8)')}<span class="pen">B9 is left out</span>`)}
    ${tile('Contradictions', `Page 1 says${bad('52,000')}<br>The table says 50,130<span class="pen">Which one?</span>`)}`);
  await page.evaluate(() => document.fonts.ready);
  await page.locator('body').screenshot({ path: join(root, 'assets/checks.png') });
  await page.close();
}
// 4. Icon for phone home screens
{
  const page = await browser.newPage({ viewport: { width: 180, height: 180 } });
  await page.setContent(`<body style="margin:0">${readFileSync(join(root, 'assets/mark.svg'), 'utf8').replace('<svg ', '<svg width="180" height="180" style="display:block" ').replace('rx="14"', '')}`);
  await page.screenshot({ path: join(root, 'docs/apple-touch-icon.png') });
}
await browser.close(); rmSync(tmp, { recursive: true });
console.log('demo.gif', (readFileSync(join(root, 'assets/demo.gif')).length / 1e6).toFixed(1), 'MB');
