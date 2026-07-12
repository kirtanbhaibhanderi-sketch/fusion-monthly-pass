const { execSync } = require('child_process');

const envs = ['production', 'preview', 'development'];
const vars = {
  SMTP_EMAIL: 'fusioncinemas4@gmail.com',
  SMTP_PASSWORD: 'fkovlndjoqsgsqmz'
};

for (const [key, value] of Object.entries(vars)) {
  for (const env of envs) {
    try {
      execSync(`npx vercel env rm ${key} ${env} --yes`, { stdio: 'ignore' });
    } catch (e) {}
    
    try {
      execSync(`npx vercel env add ${key} ${env} --value "${value}" --yes`);
      console.log(`Added ${key} to ${env}`);
    } catch (e) {
      console.error(`Failed to add ${key} to ${env}`, e.message);
    }
  }
}
console.log('Done!');
