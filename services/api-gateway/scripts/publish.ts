import { PrismaClient } from '@prisma/client';
import { SchemaCompilerService } from '../src/services/schema.compiler';
const prisma = new PrismaClient();

async function main() {
  const draftId = 'aa5f2cde-2fcc-46dd-8a1b-14839181d56d';
  await prisma.blueprintVersion.update({
    where: { id: draftId },
    data: { status: 'PUBLISHED', label: 'v2', publishedAt: new Date() }
  });
  await prisma.application.update({
    where: { id: 'spoke-template' },
    data: { activeBlueprintVersionId: draftId }
  });
  console.log('Compiling schemas...');
  const result = await SchemaCompilerService.compileBlueprintSchemas();
  console.log(result);
}

main().finally(() => process.exit(0));
