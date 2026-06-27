const Jimp = require('jimp');

async function removeWhite() {
  try {
    const image = await Jimp.read('public/fusion-logo.jpg');
    
    // distance function for color matching
    const colorDistance = (c1, c2) => {
      return Math.sqrt(
        Math.pow(c1.r - c2.r, 2) +
        Math.pow(c1.g - c2.g, 2) +
        Math.pow(c1.b - c2.b, 2)
      );
    };

    const targetColor = { r: 255, g: 255, b: 255 }; // White
    const tolerance = 50; // Tolerance for off-white

    image.scan(0, 0, image.bitmap.width, image.bitmap.height, function(x, y, idx) {
      const current = {
        r: this.bitmap.data[idx + 0],
        g: this.bitmap.data[idx + 1],
        b: this.bitmap.data[idx + 2]
      };
      
      if (colorDistance(current, targetColor) < tolerance) {
        this.bitmap.data[idx + 3] = 0; // Set alpha to 0 (transparent)
      }
    });

    await image.writeAsync('public/fusion-logo-transparent.png');
    console.log('Background removed successfully!');
  } catch (error) {
    console.error('Error:', error);
  }
}

removeWhite();
