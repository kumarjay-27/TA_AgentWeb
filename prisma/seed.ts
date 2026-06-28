import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

async function main() {
  const email = "prof@university.edu";
  const password = "password123";
  const name = "Professor Adams";

  console.log("Seeding database with default professor user...");

  const user = await prisma.user.upsert({
    where: { email },
    update: {},
    create: {
      email,
      password,
      name,
    },
  });

  console.log(`Seeded user successfully: ${user.name} (${user.email}) / Password: ${password}`);
}

main()
  .catch((e) => {
    console.error("Seeding failed:", e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
