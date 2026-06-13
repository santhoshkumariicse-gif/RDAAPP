require('dotenv').config();
const bcrypt = require('bcryptjs');
const { prisma, connectDB } = require('./database');

async function clearDatabase() {
  console.log('Clearing existing data...');
  await prisma.transaction.deleteMany({});
  await prisma.wallet.deleteMany({});
  await prisma.booking.deleteMany({});
  await prisma.availability.deleteMany({});
  await prisma.lorry.deleteMany({});
  await prisma.lorryOwner.deleteMany({});
  await prisma.driver.deleteMany({});
  // Do not delete admin users
  await prisma.user.deleteMany({ where: { role: { not: 'admin' } } });
}

async function seedData() {
  await connectDB();
  
  const adminEmail = String(process.env.ADMIN_EMAIL || '').trim().toLowerCase();
  const adminPassword = String(process.env.ADMIN_PASSWORD || '').trim();
  
  if (adminEmail && adminPassword) {
    const hashedPassword = await bcrypt.hash(adminPassword, 12);
    const existing = await prisma.user.findUnique({ where: { email: adminEmail } });
    if (!existing) {
      await prisma.user.create({
        data: {
          name: 'Super Admin',
          email: adminEmail,
          password: hashedPassword,
          role: 'admin',
          isVerified: true,
          isActive: true,
        },
      });
      console.log('Admin seeded.');
    }
  }

  await clearDatabase();

  const basePassword = await bcrypt.hash('Password123!', 12);

  console.log('Seeding 5 Drivers...');
  const drivers = [];
  for (let i = 1; i <= 5; i++) {
    const user = await prisma.user.create({
      data: {
        name: `Driver User ${i}`,
        email: `driver${i}@lorrybook.com`,
        phone: `+91980000000${i}`,
        password: basePassword,
        role: 'driver',
        isVerified: true,
        isActive: true,
      }
    });
    
    // Create Driver profile
    const driver = await prisma.driver.create({
      data: {
        userId: user.id,
        licenseNumber: `LIC-DRV-${1000 + i}`,
        licenseType: i % 2 === 0 ? 'HGMV' : 'Trailer',
        licenseExpiry: new Date(new Date().setFullYear(new Date().getFullYear() + 2)),
        yearsExperience: i * 2,
        baseLocation: { lat: 28.7041, lng: 77.1025, address: `Driver ${i} Base` },
        averageRating: 4.0 + (i * 0.1),
        totalRatings: 10 * i,
        bio: `Experienced driver ${i} ready for long hauls.`,
      }
    });
    
    // Create Wallet
    await prisma.wallet.create({ data: { userId: user.id, balance: 500 } });
    drivers.push(driver);
  }

  console.log('Seeding 5 Owners & Lorries...');
  const owners = [];
  const lorries = [];
  for (let i = 1; i <= 5; i++) {
    const user = await prisma.user.create({
      data: {
        name: `Owner User ${i}`,
        email: `owner${i}@lorrybook.com`,
        phone: `+91970000000${i}`,
        password: basePassword,
        role: 'owner',
        isVerified: true,
        isActive: true,
      }
    });
    
    // Create Owner profile
    const owner = await prisma.lorryOwner.create({
      data: {
        userId: user.id,
        companyName: `Lorry Transport Co ${i}`,
        companyRegistrationNo: `REG-${2000 + i}`,
        address: { city: 'Mumbai', state: 'MH' },
      }
    });
    
    // Create Wallet
    await prisma.wallet.create({ data: { userId: user.id, balance: 10000 } });
    
    // Create Lorry
    const lorry = await prisma.lorry.create({
      data: {
        ownerId: owner.id,
        registrationNumber: `MH04-TR-${3000 + i}`,
        make: 'Tata Motors',
        model: 'Signa 4923.S',
        year: 2020 + (i % 3),
        type: i % 2 === 0 ? 'Flatbed' : 'Box',
        requiredLicense: i % 2 === 0 ? 'HGMV' : 'Trailer',
        maxLoadTons: 20 + i,
      }
    });
    
    owners.push(owner);
    lorries.push(lorry);
  }

  console.log('Seeding Bookings...');
  const statuses = ['pending', 'confirmed', 'in_progress', 'completed', 'cancelled'];
  for (let i = 0; i < 5; i++) {
    await prisma.booking.create({
      data: {
        ownerId: owners[i].id,
        driverId: drivers[i].id,
        lorryId: lorries[i].id,
        startDate: new Date(),
        endDate: new Date(new Date().setDate(new Date().getDate() + 3)),
        pickupLocation: { city: 'Delhi', state: 'DL' },
        dropoffLocation: { city: 'Mumbai', state: 'MH' },
        cargo: { description: `Steel pipes batch ${i}`, weight: 15 },
        agreedRate: 15000 + (i * 1000),
        status: statuses[i],
        paymentId: `PAY-${4000 + i}`,
        cancellationReason: statuses[i] === 'cancelled' ? 'Lorry broke down' : null,
      }
    });
  }

  console.log('Seeding Edge Cases (Missing Data)...');
  const edgeUser = await prisma.user.create({
    data: {
      name: 'Incomplete Driver',
      email: 'edge@lorrybook.com',
      role: 'driver',
      isVerified: false,
    }
  });
  
  await prisma.driver.create({
    data: {
      userId: edgeUser.id,
      licenseNumber: `LIC-EDGE`,
      licenseType: 'MGV',
      licenseExpiry: new Date(), // expiring soon
      baseLocation: {}, // missing coordinates
    }
  });

  console.log('✅ Mock Data Generation Complete.');
  await prisma.$disconnect();
  process.exit(0);
}

seedData().catch((err) => {
  console.error(err);
  prisma.$disconnect().catch(() => {});
  process.exit(1);
});
