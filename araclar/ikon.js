const { chromium } = require('playwright'); const fs = require('fs');
(async () => { const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 256, height: 256 } });
await p.setContent('<style>body{margin:0}svg{width:256px;height:256px;display:block}</style>' + fs.readFileSync(__dirname + '/../varlik/ikon.svg', 'utf8'));
await p.screenshot({ path: __dirname + '/../varlik/ikon.png', omitBackground: true }); await b.close(); })();
