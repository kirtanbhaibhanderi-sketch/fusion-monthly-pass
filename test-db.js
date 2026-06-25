const { PrismaClient } = require('@prisma/client'); const prisma = new PrismaClient(); prisma.cinema.findFirst().then(c = 
