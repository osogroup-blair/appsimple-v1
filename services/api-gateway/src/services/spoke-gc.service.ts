import prisma from '../db/client';

export class SpokeGarbageCollector {
    static async sweep() {
        console.log('[SpokeGC] Starting garbage collection cycle...');
        try {
            // Soft Expire: Any ACTIVE object with TTL that has expired
            const expireCount = await prisma.$executeRawUnsafe(`
                UPDATE "SpokeObjectStore" 
                SET "lifecycle" = 'EXPIRED' 
                WHERE "lifecycle" = 'ACTIVE' 
                  AND "ttlMinutes" IS NOT NULL 
                  AND "lastAccessedAt" + ("ttlMinutes" * interval '1 minute') < NOW();
            `);

            if (expireCount > 0) {
                console.log(`[SpokeGC] Soft-expired ${expireCount} objects.`);
            }

            // Hard Delete: Any EXPIRED object older than 24 hours
            const deleteCount = await prisma.$executeRawUnsafe(`
                DELETE FROM "SpokeObjectStore" 
                WHERE "lifecycle" = 'EXPIRED' 
                  AND "updatedAt" < NOW() - interval '24 hours';
            `);

            if (deleteCount > 0) {
                console.log(`[SpokeGC] Hard-deleted ${deleteCount} expired objects.`);
            }

        } catch (e) {
            console.error('[SpokeGC] Sweep failed:', e);
        }
    }
}
