const { execSync } = require('child_process');

function addEnv(name, value) {
  try {
    console.log(`Removing ${name} if it exists...`);
    execSync(`npx.cmd vercel env rm ${name} production -y`);
  } catch (e) {
    // ignore if doesn't exist
  }
  
  try {
    console.log(`Adding ${name} to production...`);
    execSync(`powershell -Command "Write-Output '${value}' | npx.cmd vercel env add ${name} production"`, { stdio: 'inherit' });
  } catch (e) {
    console.error(`Failed to add ${name}`);
  }
}

addEnv('NEXT_PUBLIC_RAZORPAY_KEY_ID', 'rzp_live_T7phesQmfw0GmR');
addEnv('RAZORPAY_KEY_ID', 'rzp_live_T7phesQmfw0GmR');
addEnv('RAZORPAY_KEY_SECRET', '3NMkCyPY5hBSOHYMhiCeYM66');

console.log("Done.");
