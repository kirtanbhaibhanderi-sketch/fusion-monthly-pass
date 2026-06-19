const nodemailer = require('nodemailer');

async function test() {
  console.log('Testing SMTP connection...');
  try {
    const transporter = nodemailer.createTransport({
      service: 'gmail',
      auth: {
        user: 'kirtanbhaibhanderi@gmail.com',
        pass: 'ymkyvkjeieerkkeg'
      }
    });

    const info = await transporter.sendMail({
      from: '"Fusion Cinemas" <kirtanbhaibhanderi@gmail.com>',
      to: 'kirtanbhaibhanderi@gmail.com', // Send to himself to test
      subject: 'Test Email from Node',
      text: 'If you see this, SMTP is working perfectly!'
    });

    console.log('Success! Message ID:', info.messageId);
  } catch (error) {
    console.error('SMTP Error:', error.message);
  }
}

test();
