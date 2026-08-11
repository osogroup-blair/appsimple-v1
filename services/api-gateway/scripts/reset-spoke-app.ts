import prisma from '../src/db/client';

async function main() {
  const appId = 'spoke-template';
  console.log(`Starting data clear for ${appId}...`);

  try {
    // 1. Pages and associated entities
    const pages = await prisma.page.findMany({ where: { applicationId: appId }, select: { id: true } });
    const pageIds = pages.map(p => p.id);

    if (pageIds.length > 0) {
      // Unlink parent relations in SitemapNode to prevent foreign key issues
      await prisma.sitemapNode.updateMany({
        where: { pageId: { in: pageIds } },
        data: { parentId: null }
      });

      // Delete Sitemap nodes
      const snRes = await prisma.sitemapNode.deleteMany({ where: { pageId: { in: pageIds } } });
      console.log(`Deleted ${snRes.count} SitemapNode records.`);

      // Delete Experiments and variants (Variant cascades from Experiment)
      const expRes = await prisma.experiment.deleteMany({ where: { pageId: { in: pageIds } } });
      console.log(`Deleted ${expRes.count} Experiment records.`);

      // Delete Page revisions (Prisma schema says onDelete: Cascade, but safe to delete directly)
      const prRes = await prisma.pageRevision.deleteMany({ where: { pageId: { in: pageIds } } });
      console.log(`Deleted ${prRes.count} PageRevision records.`);

      // Delete Pages
      const pRes = await prisma.page.deleteMany({ where: { applicationId: appId } });
      console.log(`Deleted ${pRes.count} Page records.`);
    }

    // 2. Spoke Object Store (Data)
    const objRes = await prisma.spokeObjectStore.deleteMany({ where: { applicationId: appId } });
    console.log(`Deleted ${objRes.count} SpokeObjectStore records.`);

    // 3. Spoke Template (Schema)
    const tplRes = await prisma.spokeTemplate.deleteMany({ where: { applicationId: appId } });
    console.log(`Deleted ${tplRes.count} SpokeTemplate records.`);

    // 4. Blueprints
    const blueprints = await prisma.blueprint.findMany({ where: { applicationId: appId }, select: { id: true } });
    const bpIds = blueprints.map(bp => bp.id);

    if (bpIds.length > 0) {
      const bpVersions = await prisma.blueprintVersion.findMany({ where: { blueprintId: { in: bpIds } }, select: { id: true } });
      const bpvIds = bpVersions.map(v => v.id);

      if (bpvIds.length > 0) {
        // Delete BlueprintSections (Schema cascades, but safe to do explicitly)
        await prisma.blueprintSection.deleteMany({ where: { versionId: { in: bpvIds } } });
        await prisma.blueprintVersion.deleteMany({ where: { blueprintId: { in: bpIds } } });
      }
      
      const bpRes = await prisma.blueprint.deleteMany({ where: { applicationId: appId } });
      console.log(`Deleted ${bpRes.count} Blueprint records.`);
    }

    console.log(`Successfully cleared data for ${appId}.`);
  } catch (error) {
    console.error(`Error clearing data for ${appId}:`, error);
  } finally {
    await prisma.$disconnect();
  }
}

main();
