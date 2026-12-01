// Builds artifact.html (the Claude artifact version) from index.html: the artifact host adds its own
// <html>/<head>/<body> skeleton and viewport meta, and has no service workers or home-screen metadata.
// Run: node build-artifact.js
const fs = require('fs');
let html = fs.readFileSync(__dirname + '/index.html', 'utf8');
const drop = [
  /<!doctype html>\s*/i, /<html[^>]*>\s*/i, /<\/html>\s*/i, /<head>\s*/i, /<\/head>\s*/i, /<body>\s*/i, /<\/body>\s*/i,
  /<meta charset[^>]*>\s*/i, /<meta name="viewport"[^>]*>\s*/i, /<meta name="(apple-mobile-web-app|mobile-web-app|theme-color)[^>]*>\s*/gi,
  /<link rel="(apple-touch-icon|manifest)"[^>]*>\s*/gi,
  /if \('serviceWorker' in navigator\)[^\n]*\n/, // service workers don't run in artifacts
];
for (const re of drop) html = html.replace(re, '');
// One deliberate dark look: tell the host so form controls and scrollbars match.
html = html.replace(':root {', ':root { color-scheme: dark;');
for (const must of ['<title>Block Time</title>', 'src="game.js"', 'color-scheme: dark']) if (!html.includes(must)) throw new Error('build check failed: ' + must);
fs.writeFileSync(__dirname + '/artifact.html', html);
console.log('wrote artifact.html', html.length, 'bytes');
