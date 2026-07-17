const crypto = require('crypto');

function hashPassword(password) {
  return crypto.createHash('sha256').update(password).digest('hex');
}

console.log('admin:', hashPassword('admin'));
console.log('admin123:', hashPassword('admin123'));
console.log('xyz:', hashPassword('xyz'));
console.log('pqr:', hashPassword('pqr'));
