const fs = require('fs');
const path = 'C:\\Users\\Kirtan\\.gemini\\antigravity\\scratch\\monthly-pass\\src\\app\\p\\[id]\\PassViewer.tsx';

let content = fs.readFileSync(path, 'utf8');

// Inject dynamic script loader into handleRenew
const handleRenewTarget = `  const handleRenew = async () => {
    setRenewing(true);
    setError('');
    try {`;

const handleRenewReplacement = `  const loadRazorpay = () => new Promise((resolve) => {
    if ((window as any).Razorpay) return resolve(true);
    const script = document.createElement('script');
    script.src = 'https://checkout.razorpay.com/v1/checkout.js';
    script.onload = () => resolve(true);
    script.onerror = () => resolve(false);
    document.body.appendChild(script);
  });

  const handleRenew = async () => {
    setRenewing(true);
    setError('');
    try {
      const isLoaded = await loadRazorpay();
      if (!isLoaded) throw new Error('Razorpay SDK failed to load');
`;

content = content.replace(handleRenewTarget, handleRenewReplacement);

fs.writeFileSync(path, content, 'utf8');
console.log('Successfully added dynamic Razorpay loading to PassViewer.tsx');
