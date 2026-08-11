const fs = require('fs');
const content = fs.readFileSync('packages/shared-features/src/design-time/store/blueprint-store.ts', 'utf8');

let newContent = content;
const domains = ['capabilities', 'functions', 'details'];

for (const dom of domains) {
  newContent = newContent.replace(new RegExp('\\[\\.\\.\\.s\\.' + dom + '\\.([a-zA-Z_]+),\\s*([^\\]]+)\\]', 'g'), '[...(s.' + dom + '?.$1 || []), $2]');
  newContent = newContent.replace(new RegExp('updateArrayItem\\(s\\.' + dom + '\\.([a-zA-Z_]+),', 'g'), 'updateArrayItem(s.' + dom + '?.$1 || [],');
  newContent = newContent.replace(new RegExp('s\\.' + dom + '\\.([a-zA-Z_]+)\\.filter', 'g'), '(s.' + dom + '?.$1 || []).filter');
}

newContent = newContent.replace(/\[\.\.\.p\.solution_intent\.test_cases,\s*([^\]]+)\]/g, '[...(p.solution_intent?.test_cases || []), $1]');
newContent = newContent.replace(/updateArrayItem\(p\.solution_intent\.test_cases,/g, 'updateArrayItem(p.solution_intent?.test_cases || [],');
newContent = newContent.replace(/p\.solution_intent\.test_cases\.filter/g, '(p.solution_intent?.test_cases || []).filter');

fs.writeFileSync('packages/shared-features/src/design-time/store/blueprint-store.ts', newContent);
console.log('Fixed');
