const { PrismaClient } = require("@prisma/client");
const prisma = new PrismaClient();

async function main() {
  try {
    console.log("🚀 Testing Backend Connection...");
    const userCount = await prisma.user.count();
    const medCount = await prisma.medicine.count();
    
    console.log("✅ Database Connected Successfully!");
    console.log(`📊 Users in DB: ${userCount}`);
    console.log(`💊 Medicines in DB: ${medCount}`);
    
    const users = await prisma.user.findMany({ take: 1 });
    if (users.length > 0) {
      console.log(`👤 Sample User Found: ${users[0].name} (${users[0].email})`);
    } else {
      console.log("ℹ️ No users found yet. Backend is ready for new registrations.");
    }
    
  } catch (error) {
    console.error("❌ Backend Connection Failed!");
    console.error(error);
  } finally {
    await prisma.$disconnect();
  }
}

main();
