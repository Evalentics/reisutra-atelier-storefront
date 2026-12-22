// Print one section of a JSON template, and the shop images it uses.
// Usage: node tools/show-section.js <template.json> <sectionId> [maxChars]
const fs = require('fs');
const [file, id, max = '4000'] = process.argv.slice(2);
const j = JSON.parse(fs.readFileSync(file, 'utf8').replace(/^\s*\/\*[\s\S]*?\*\/\s*/, ''));
const s = JSON.stringify(j.sections[id], null, 1);
console.log(s.slice(0, Number(max)));
console.log('images:', s.match(/shopify:\/\/[^"]+/g));
