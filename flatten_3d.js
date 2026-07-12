const fs = require('fs');
const path = 'C:\\Users\\Kirtan\\.gemini\\antigravity\\scratch\\monthly-pass\\src\\app\\p\\[id]\\PassViewer.tsx';

let content = fs.readFileSync(path, 'utf8');

// Completely remove the 3D transforms
content = content.replace(/perspective: '1500px',/g, '');
content = content.replace(/transformStyle: 'preserve-3d',/g, '');

// Replace rotateY with simple opacity mapping
content = content.replace(
  /transform: isFlipped \? 'rotateY\(180deg\)' : 'rotateY\(0deg\)',/g,
  ''
);

// FRONT OF CARD
content = content.replace(
  /backfaceVisibility: 'hidden',\s*WebkitBackfaceVisibility: 'hidden',/g,
  "opacity: isFlipped ? 0 : 1,\n            transition: 'opacity 0.4s ease-in-out',\n            pointerEvents: isFlipped ? 'none' : 'auto',"
);

// BACK OF CARD (It has transform: 'rotateY(180deg)')
content = content.replace(
  /transform: 'rotateY\(180deg\)',/g,
  "opacity: isFlipped ? 1 : 0,\n            transition: 'opacity 0.4s ease-in-out',\n            pointerEvents: isFlipped ? 'auto' : 'none',"
);

fs.writeFileSync(path, content, 'utf8');
console.log('Successfully flattened 3D transforms to 2D Opacity in PassViewer.tsx');
