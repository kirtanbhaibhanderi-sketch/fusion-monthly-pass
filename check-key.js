const https = require('https');

https.get('https://fusion-monthly-pass.vercel.app/', (res) => {
  let data = '';
  res.on('data', (chunk) => data += chunk);
  res.on('end', () => {
    if (data.includes('rzp_live_T7phesQmfw0GmR')) {
      console.log('LIVE_KEY_FOUND_IN_HTML');
    } else if (data.includes('rzp_test')) {
      console.log('TEST_KEY_FOUND_IN_HTML');
    } else {
      console.log('KEY_NOT_IN_HTML, CHECKING JS BUNDLES...');
      const jsRegex = /src="(\/_next\/static\/chunks\/.*?\.js)"/g;
      let match;
      const promises = [];
      while ((match = jsRegex.exec(data)) !== null) {
        const jsUrl = 'https://fusion-monthly-pass.vercel.app' + match[1];
        promises.push(new Promise((resolve) => {
          https.get(jsUrl, (jsRes) => {
            let jsData = '';
            jsRes.on('data', (chunk) => jsData += chunk);
            jsRes.on('end', () => resolve(jsData));
          });
        }));
      }
      Promise.all(promises).then((scripts) => {
        let found = false;
        scripts.forEach((script) => {
          if (script.includes('rzp_live_T7phesQmfw0GmR')) {
            console.log('LIVE_KEY_FOUND_IN_JS');
            found = true;
          } else if (script.includes('rzp_test')) {
            console.log('TEST_KEY_FOUND_IN_JS');
            found = true;
          }
        });
        if (!found) console.log('KEY_NOT_FOUND_AT_ALL');
      });
    }
  });
}).on('error', (err) => {
  console.error(err);
});
