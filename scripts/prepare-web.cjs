const fs = require('node:fs');
const filename = 'dist/index.html';
let html = fs.readFileSync(filename, 'utf8');
if (!html.includes('rel="manifest"')) html = html.replace('</head>', `<link rel="manifest" href="/manifest.webmanifest">
<link rel="apple-touch-icon" href="/apple-touch-icon.png">
<meta name="apple-mobile-web-app-capable" content="yes">
<meta name="apple-mobile-web-app-title" content="Pikkukala">
<meta name="apple-mobile-web-app-status-bar-style" content="default">
</head>`);
fs.writeFileSync(filename, html);
