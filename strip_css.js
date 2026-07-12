const fs = require('fs');
const path = 'C:\\Users\\Kirtan\\.gemini\\antigravity\\scratch\\monthly-pass\\src\\app\\p\\[id]\\PassViewer.tsx';

let content = fs.readFileSync(path, 'utf8');

// Strip all box-shadows
content = content.replace(/boxShadow:\s*'[^']+',/g, '');
content = content.replace(/textShadow:\s*'[^']+',/g, '');

// Strip all complex radial and linear gradients
// Replace card background with simple solid color
content = content.replace(
  /background:\s*'linear-gradient\(135deg, #0f172a 0%, #020617 100%\)',/g,
  "background: '#0f172a',"
);
content = content.replace(
  /background:\s*'linear-gradient\(160deg, #020617 0%, #0f172a 100%\)',/g,
  "background: '#020617',"
);
content = content.replace(
  /background:\s*'linear-gradient\(135deg, #fbbf24 0%, #f59e0b 100%\)',/g,
  "background: '#fbbf24',"
);

// Remove the premium gold glow accent completely
content = content.replace(
  /\{\/\* Premium Gold Glow Accent \*\/\}\s*<div style=\{\{ position: 'absolute', top: '-30%', right: '-20%', width: '80%', height: '160%', background: 'radial-gradient\(ellipse at right center, rgba\(251, 191, 36, 0.12\) 0%, transparent 70%\)', pointerEvents: 'none', zIndex: 0 \}\}\><\/div>/g,
  ""
);

// Strip the dangerouslySetInnerHTML style tag (move to globals.css later if needed)
content = content.replace(
  /<style dangerouslySetInnerHTML=\{\{__html: `[\s\S]*?`\}\}\s*\/>/g,
  ""
);

// Remove animation from the 'Tap card to flip' text
content = content.replace(
  /animation:\s*'subtlePulse 2.5s ease-in-out infinite'/g,
  "opacity: 0.8"
);

fs.writeFileSync(path, content, 'utf8');
console.log('Successfully stripped all complex GPU-heavy CSS from PassViewer.tsx');
