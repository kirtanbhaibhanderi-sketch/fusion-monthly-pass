const sharp = require('sharp');
const path = require('path');

const input = path.join(__dirname, 'public', 'fusion-logo.jpg');
const output = path.join(__dirname, 'public', 'fusion-logo-transparent.png');

sharp(input)
  .ensureAlpha()
  .raw()
  .toBuffer({ resolveWithObject: true })
  .then(({ data, info }) => {
    for (let i = 0; i < data.length; i += info.channels) {
      const r = data[i];
      const g = data[i + 1];
      const b = data[i + 2];
      
      if (r > 240 && g > 240 && b > 240) {
        data[i + 3] = 0; 
      } else if (r > 200 && g > 200 && b > 200) {
        const diff = (r+g+b)/3;
        const alpha = Math.floor(255 - ((diff - 200) / 55) * 255);
        data[i+3] = alpha;
      }
    }
    
    return sharp(data, {
      raw: {
        width: info.width,
        height: info.height,
        channels: info.channels,
      },
    })
    .png()
    .toFile(output);
  })
  .then(() => {
    console.log('Successfully created transparent PNG');
  })
  .catch(err => {
    console.error('Error processing image:', err);
  });
