const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function main() {
  const passes = await prisma.pass.findMany({
    include: { cinema: true }
  });
  
  // Find a valid pass
  const validPass = passes.find(p => {
    let expiresAt = p.expiresAt ? new Date(p.expiresAt) : null;
    if (!expiresAt && p.createdAt) {
      expiresAt = new Date(p.createdAt);
      expiresAt.setDate(expiresAt.getDate() + 30);
    }
    const isExpired = expiresAt ? expiresAt < new Date() : false;
    return !isExpired;
  });

  if (validPass) {
    console.log(validPass.id);
  } else {
    console.log('No valid pass found. Creating one...');
    const cinema = await prisma.cinema.findFirst();
    const newPass = await prisma.pass.create({
      data: {
        name: 'Test Valid Pass',
        email: 'test@example.com',
        phone: '1234567890',
        cinemaId: cinema.id,
        status: 'ACTIVE',
        totalLimit: 5,
        usesLeft: 5,
        expiresAt: new Date(Date.now() + 1000 * 60 * 60 * 24 * 30), // 30 days
        qrCodeUrl: 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYAAAAAYAAjCB0C8AAAAASUVORK5CYII='
      }
    });
    console.log(newPass.id);
  }
}

main().catch(console.error).finally(() => prisma.$disconnect());
