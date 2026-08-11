import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
  const sections = await prisma.blueprintSection.findMany();

  sections.forEach(s => {
    const dataStr = JSON.stringify(s.data);
    if (dataStr.includes('CAP-004') || dataStr.includes('Deal Closing')) {
      console.log(`\n--- FOUND IN: Version ID: ${s.versionId}, Section: ${s.sectionType}/${s.sectionKey} ---`);
      console.log(dataStr);
    }
  });
}

main()
  .catch(console.error)
  .finally(() => prisma.$disconnect());
