const { sendDigitalPassEmail } = require('./src/lib/email');

process.env.SMTP_EMAIL = "fusioncinemas4@gmail.com";
process.env.SMTP_PASSWORD = "lxsxxokvgbcegxlo";
process.env.SMTP_HOST = "smtp.gmail.com";
process.env.SMTP_PORT = "465";

async function test() {
  console.log("Testing email...");
  const result = await sendDigitalPassEmail(
    "kirtanbhaibhanderi@gmail.com", // Send to user's real email
    "Kirtan",
    "https://fusion-monthly-pass.vercel.app/p/test",
    "https://fusion-monthly-pass.vercel.app/scan?id=test",
    new Date(),
    "Fusion Cinemas"
  );
  console.log(result);
}

test();
