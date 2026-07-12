const https = require('https');

// 1. Log in to get the session cookie
const loginData = JSON.stringify({ username: 'kirtan', password: 'password123' });

const loginOptions = {
  hostname: 'fusion-monthly-pass.vercel.app',
  path: '/api/auth/login',
  method: 'POST',
  headers: {
    'Content-Type': 'application/json',
    'Content-Length': loginData.length
  }
};

const req = https.request(loginOptions, (res) => {
  let cookie = res.headers['set-cookie'];
  if (cookie) cookie = cookie[0].split(';')[0]; // simple parsing

  if (res.statusCode !== 200) {
    console.log('Login failed with status:', res.statusCode);
    return;
  }

  // 2. Create a pass as cashier
  const passData = JSON.stringify({
    name: 'Test Email User',
    dob: '1990-01-01',
    phone: '9999999999',
    email: 'fusioncinemas4@gmail.com',
    pricePaid: 449,
    isCashier: true,
    isPaid: true
  });

  const passOptions = {
    hostname: 'fusion-monthly-pass.vercel.app',
    path: '/api/pass/create',
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Content-Length': passData.length,
      'Cookie': cookie || ''
    }
  };

  const passReq = https.request(passOptions, (passRes) => {
    let body = '';
    passRes.on('data', chunk => body += chunk);
    passRes.on('end', () => {
      console.log('Pass Creation Response:', body);
    });
  });

  passReq.on('error', console.error);
  passReq.write(passData);
  passReq.end();
});

req.on('error', console.error);
req.write(loginData);
req.end();
