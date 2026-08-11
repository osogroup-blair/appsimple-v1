import { PrismaClient } from '@prisma/client';
import { crmDemoProject } from '../../../platform/admin-app/src/shared-features/design-time/store/crm-seed-data';

const prisma = new PrismaClient();

async function main() {
  const versionId = 'ca12ec6b-5a92-437c-97a1-6f7052e5854d';

  const upsert = async (key: string, data: any) => {
    await prisma.blueprintSection.upsert({
      where: {
        versionId_sectionType_sectionKey: {
          versionId,
          sectionType: 'strategy',
          sectionKey: key
        }
      },
      update: { data },
      create: {
        versionId,
        sectionType: 'strategy',
        sectionKey: key,
        data
      }
    });
  };

  // 1. Root properties -> context
  await upsert('context', {
    problem_statement: crmDemoProject.strategy.problem_statement,
    solution_statement: crmDemoProject.strategy.solution_statement,
    introduction: crmDemoProject.strategy.introduction
  });

  // 2. Arrays directly under strategy
  await upsert('user_groups', crmDemoProject.strategy.user_groups as any);
  await upsert('success_measures', crmDemoProject.strategy.success_measures as any);
  
  // 3. Capabilities
  await upsert('capabilities/experiences', crmDemoProject.strategy.capabilities.experiences as any);
  await upsert('capabilities/agents', crmDemoProject.strategy.capabilities.agents as any);
  await upsert('capabilities/workflows', crmDemoProject.strategy.capabilities.workflows as any);
  await upsert('capabilities/integrations', crmDemoProject.strategy.capabilities.integrations as any);
  await upsert('capabilities/foundations', crmDemoProject.strategy.capabilities.foundations as any);

  // 4. Functions
  await upsert('functions/use_cases', crmDemoProject.strategy.functions.use_cases as any);
  await upsert('functions/skills', crmDemoProject.strategy.functions.skills as any);
  await upsert('functions/workflow_steps', crmDemoProject.strategy.functions.workflow_steps as any);
  await upsert('functions/systems', crmDemoProject.strategy.functions.systems as any);
  await upsert('functions/subsystems', crmDemoProject.strategy.functions.subsystems as any);

  // 5. Delete orphaned keys from previous bad scripts
  await prisma.blueprintSection.deleteMany({
    where: {
      versionId,
      sectionType: 'strategy',
      sectionKey: {
        in: ['capabilities', 'functions']
      }
    }
  });

  console.log("Successfully synced ALL strategy granular keys to match UI expectations!");
}

main()
  .catch(console.error)
  .finally(() => prisma.$disconnect());
