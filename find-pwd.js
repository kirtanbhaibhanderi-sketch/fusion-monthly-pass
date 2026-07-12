const fs = require('fs');

const data = fs.readFileSync('C:\\Users\\Kirtan\\.gemini\\antigravity\\brain\\3ab81fd6-04c6-4514-a9ec-6026be60f9d6\\.system_generated\\logs\\transcript.jsonl', 'utf-8');
const lines = data.split('\n').filter(Boolean);

let emailContext = [];
for (let i = 0; i < lines.length; i++) {
  if (lines[i].includes('"USER_INPUT"')) {
    const json = JSON.parse(lines[i]);
    if (json.content.toLowerCase().includes('password') || json.content.toLowerCase().includes('email')) {
      emailContext.push(json.content);
    }
  }
}

console.log(emailContext.join('\n\n====================\n\n'));
