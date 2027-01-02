// Compiles src/styles.css + src/app.js into production single-file index.html
const fs = require('fs');
const path = require('path');
const outHtml = fs.existsSync(path.join(__dirname, 'www', 'index.html'))
  ? path.join(__dirname, 'www', 'index.html')
  : path.join(__dirname, 'index.html');
const css = fs.readFileSync(path.join(__dirname, 'src', 'styles.css'), 'utf8');
const js = fs.readFileSync(path.join(__dirname, 'src', 'app.js'), 'utf8');
let html = fs.readFileSync(outHtml, 'utf8');
const cs = html.indexOf('<style>') + '<style>'.length;
const ce = html.indexOf('</style>');
html = html.slice(0, cs) + '\n' + css + '\n' + html.slice(ce);
const jsStart = html.lastIndexOf('<script>') + '<script>'.length;
const jsEnd = html.lastIndexOf('</script>');
html = html.slice(0, jsStart) + '\n' + js + '\n' + html.slice(jsEnd);
fs.writeFileSync(outHtml, html, 'utf8');
console.log('Built', outHtml, '(' + html.length + ' bytes)');
