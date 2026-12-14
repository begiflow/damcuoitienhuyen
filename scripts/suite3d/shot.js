const { chromium } = require('/opt/npm-tools/node_modules/playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const srv = http.createServer((q,res)=>{ const f = path.join(__dirname, decodeURIComponent(q.url.split('?')[0])); fs.readFile(f,(e,d)=>{ if(e){res.writeHead(404);return res.end()} res.writeHead(200,{'content-type': f.endsWith('.js')?'text/javascript':f.endsWith('.html')?'text/html':'image/png'}); res.end(d)})}).listen(4777);
(async () => {
  const [C, out, W='1080', H='1600'] = process.argv.slice(2);
  const b = await chromium.launch({ executablePath:'/usr/bin/google-chrome', args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'] });
  const p = await b.newPage({ viewport:{ width:+W, height:+H } });
  p.on('console', m => console.log('C:', m.text()));
  await p.goto(`http://localhost:4777/${process.env.S||"scene"}.html?${process.env.Q||""}&w=${W}&h=${H}&c=${encodeURIComponent(C)}`);
  await p.waitForFunction('window.done', null, { timeout: 120000 });
  await p.locator('canvas').screenshot({ path: out, omitBackground: true });
  fs.writeFileSync(out + '.json', JSON.stringify(await p.evaluate(() => window.boxes || [])));
  await b.close(); srv.close();
})();
