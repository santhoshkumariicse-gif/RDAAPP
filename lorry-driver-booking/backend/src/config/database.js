const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient({});

const connectDB = async () => {
  try {
    await prisma.$connect();
    console.log(`Prisma database connected successfully.`);
  } catch (err) {
    console.error('Prisma connection error:', err.message);
    const allowStartupWithoutDb = String(process.env.ALLOW_START_WITHOUT_DB || '').toLowerCase() === 'true';
    if (process.env.NODE_ENV === 'production' && !allowStartupWithoutDb) {
      process.exit(1);
    }
    console.warn('Continuing startup without a database connection.');
  }
};

module.exports = { connectDB, prisma };
