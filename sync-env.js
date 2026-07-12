const fs = require('fs');
const { execSync } = require('child_process');

try {
  const envFile = fs.readFileSync('.env', 'utf8');
  const lines = envFile.split('\n');
  
  for (const line of lines) {
    if (!line.trim() || line.startsWith('#')) continue;
    
    let [key, ...valueParts] = line.split('=');
    let value = valueParts.join('=');
    if (!key || !value) continue;
    
    // Remove surrounding quotes if they exist
    if (value.startsWith('"') && value.endsWith('"')) {
      value = value.slice(1, -1);
    } else if (value.startsWith("'") && value.endsWith("'")) {
      value = value.slice(1, -1);
    }
    
    console.log(`Setting ${key}...`);
    
    // Set for production, preview, and development
    const envs = ['production', 'preview', 'development'];
    for (const env of envs) {
      try {
        // Remove existing first to avoid duplicate errors, ignoring failure if it doesn't exist
        try {
          execSync(`npx vercel env rm ${key} ${env} --yes`, { stdio: 'ignore' });
        } catch (e) {}
        
        execSync(`npx vercel env add ${key} ${env} --value "${value}" --yes`);
        console.log(`  -> Added to ${env}`);
      } catch (err) {
        console.error(`  -> Failed to add ${key} to ${env}:`, err.message);
      }
    }
  }
  
  console.log('All environment variables synced to Vercel!');
} catch (error) {
  console.error('Error syncing envs:', error);
}
