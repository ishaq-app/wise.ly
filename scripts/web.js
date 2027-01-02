// Builds site/ (the web version) from www/. The Android build is not affected.
const fs = require('fs'), path = require('path');
fs.rmSync('site', { recursive: true, force: true });
fs.cpSync('www', 'site', { recursive: true });
fs.copyFileSync('android-icons/mipmap-xxxhdpi/ic_launcher.png', 'site/icon.png');
fs.writeFileSync('site/manifest.json', JSON.stringify({ name: 'Wise.ly', short_name: 'Wise.ly', start_url: './', scope: './', display: 'standalone', background_color: '#e7f0ed', theme_color: '#00695c', icons: [{ src: 'icon.png', sizes: '192x192', type: 'image/png' }] }));
const files = fs.readdirSync('site', { recursive: true }).filter(f => fs.statSync(path.join('site', f)).isFile()).map(f => './' + f.replace(/\\/g, '/'));
const cache = 'wisely-' + require('../package.json').version + '-' + (process.env.GITHUB_RUN_NUMBER || 0);
fs.writeFileSync('site/sw.js', `const C='${cache}';
self.addEventListener('install',e=>e.waitUntil(caches.open(C).then(c=>c.addAll(${JSON.stringify(['./', ...files])})).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(n=>n.startsWith('wisely-')&&n!==C).map(n=>caches.delete(n)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{if(e.request.method==='GET')e.respondWith(caches.match(e.request).then(r=>r||fetch(e.request)))});`);
const html = fs.readFileSync('site/index.html', 'utf8')
  .replace('</head>', () => '<link rel="manifest" href="manifest.json"><link rel="apple-touch-icon" href="icon.png">\n</head>');
const i = html.lastIndexOf('</body>');
fs.writeFileSync('site/index.html', html.slice(0, i) + "<script>if('serviceWorker' in navigator)navigator.serviceWorker.register('sw.js')</script>\n" + html.slice(i));
console.log('Web app built in site/');
