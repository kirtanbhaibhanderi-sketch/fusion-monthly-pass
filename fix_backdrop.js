const fs = require('fs');
const path = 'C:\\Users\\Kirtan\\.gemini\\antigravity\\scratch\\monthly-pass\\src\\app\\p\\[id]\\PassViewer.tsx';

let content = fs.readFileSync(path, 'utf8');

content = content.replace(
  /backdropFilter: 'grayscale\(100%\) blur\(2px\)'/g,
  ''
);

content = content.replace(
  /background: 'rgba\(0,0,0,0.6\)'/g,
  "background: 'rgba(0,0,0,0.85)'"
);

fs.writeFileSync(path, content, 'utf8');
console.log('Successfully replaced backdropFilter in PassViewer.tsx');
