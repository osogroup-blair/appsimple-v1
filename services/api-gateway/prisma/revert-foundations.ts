import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
  const versionId = 'ca12ec6b-5a92-437c-97a1-6f7052e5854d';

  // Delete the statically injected foundations and subsystems
  const deleteResult = await prisma.blueprintSection.deleteMany({
    where: {
      versionId,
      sectionType: 'strategy',
      sectionKey: {
        in: ['capabilities/foundations', 'functions/subsystems']
      }
    }
  });

  console.log(`Successfully deleted ${deleteResult.count} sections from the database.`);
}

main()
  .catch(console.error)
  .finally(() => prisma.$disconnect());
