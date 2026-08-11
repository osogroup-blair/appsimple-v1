import { LlmFactory } from './llm-factory.service';
import prisma from '../db/client';
import { federationRouter } from '../lib/federated-db';
import { getIO } from '../ws/index';
import fs from 'fs';
import path from 'path';

// ─── Configuration ───────────────────────────────────────────────────────────
const EMBEDDING_MODEL = 'text-embedding-3-small'; // 1536 dimensions
const CHUNK_SIZE = 1000; // Characters per chunk

// ─── Text Chunking Utility ───────────────────────────────────────────────────
function chunkText(text: string, maxChunkSize = CHUNK_SIZE): string[] {
  if (text.length <= maxChunkSize) return [text];
  
  const chunks: string[] = [];
  let start = 0;
  while (start < text.length) {
    let end = Math.min(start + maxChunkSize, text.length);
    // Try to break at sentence boundary
    if (end < text.length) {
      const lastPeriod = text.lastIndexOf('.', end);
      if (lastPeriod > start + maxChunkSize / 2) end = lastPeriod + 1;
    }
    chunks.push(text.slice(start, end).trim());
    start = end;
  }
  return chunks.filter(c => c.length > 10); // Skip tiny fragments
}

// ─── Flatten Record to Readable Text ─────────────────────────────────────────
function recordToText(model: string, record: Record<string, any>): string {
  const lines = [`[${model.toUpperCase()}] ID: ${record.id}`];
  for (const [key, value] of Object.entries(record)) {
    if (['id', 'createdAt', 'updatedAt', 'password'].includes(key)) continue;
    if (value === null || value === undefined) continue;
    if (typeof value === 'object') {
      lines.push(`  ${key}: ${JSON.stringify(value)}`);
    } else {
      lines.push(`  ${key}: ${value}`);
    }
  }
  return lines.join('\n');
}

// ─── Embedding Generation ────────────────────────────────────────────────────
async function generateEmbedding(text: string): Promise<number[]> {
  const config = await LlmFactory.getEmbeddingProvider();

  if (config.provider === 'OPENAI') {
    const openai = await LlmFactory.getOpenAI(config.apiKey);
    const response = await openai.embeddings.create({
      model: 'text-embedding-3-small',
      input: text
    });
    return response.data[0].embedding;
  } 
  
  if (config.provider === 'GEMINI') {
    const genAI = await LlmFactory.getGemini(config.apiKey);
    const model = genAI.getGenerativeModel({ model: "gemini-embedding-001"});
    const result = await model.embedContent(text);
    // Google Gemini models use Matryoshka Representation Learning, meaning we can 
    // safely truncate the float array to 1536 to match our pgvector database constraints
    return result.embedding.values.slice(0, 1536);
  }

  throw new Error(`Embedding logic for provider ${config.provider} is not implemented yet.`);
}

// ═══════════════════════════════════════════════════════════════════════════════
// PUBLIC API
// ═══════════════════════════════════════════════════════════════════════════════

/**
 * Ingests a record into the knowledge base by generating embeddings
 * and storing them in the KnowledgeEmbedding table.
 */
export async function ingestRecord(model: string, record: Record<string, any>): Promise<void> {
  try {
    const text = recordToText(model, record);
    const chunks = chunkText(text);

    // Remove old embeddings for this record
    await prisma.$executeRawUnsafe(
      `DELETE FROM "KnowledgeEmbedding" WHERE "sourceModel" = $1 AND "sourceId" = $2`,
      model, record.id
    );

    // Generate and store new embeddings for each chunk
    for (let i = 0; i < chunks.length; i++) {
      const embedding = await generateEmbedding(chunks[i]);
      const vectorStr = `[${embedding.join(',')}]`;

      await prisma.$executeRawUnsafe(
        `INSERT INTO "KnowledgeEmbedding" (id, "sourceModel", "sourceId", "chunkIndex", content, embedding, "createdAt", "updatedAt")
         VALUES (gen_random_uuid(), $1, $2, $3, $4, $5::vector, NOW(), NOW())`,
        model, record.id, i, chunks[i], vectorStr
      );
    }

    console.log(`[RAG] Ingested ${chunks.length} chunk(s) for ${model}:${record.id}`);
  } catch (err: any) {
    console.error(`[RAG] Ingestion error for ${model}:${record.id}:`, err.message);
  }
}

/**
 * Parses and ingests a specialized KnowledgeDocument into the knowledge base.
 */
export async function ingestDocument(docId: string): Promise<void> {
  try {
    const doc = await (prisma as any).knowledgeDocument.findUnique({ where: { id: docId } });
    if (!doc) throw new Error(`Document ${docId} not found`);

    let rawText = '';
    if (doc.sourceType === 'MARKDOWN' || doc.sourceType === 'UPLOAD') {
      rawText = doc.content || '';
    } else if (doc.sourceType === 'CODEBASE' && doc.filePath) {
      // Resolve codebase relative path against process.cwd() or a generic root
      // In monorepo, gateway runs in services/api-gateway. Let's aim safely.
      // Easiest is to fallback gracefully if FS fails.
      const fullPath = path.resolve(process.cwd(), doc.filePath);
      rawText = fs.readFileSync(fullPath, 'utf8');
    }

    if (!rawText.trim()) throw new Error('Document content is empty');

    // Add metadata header so AI knows what this is
    const textContext = `[DOCUMENT: ${doc.title} | TYPE: ${doc.sourceType}]\n\n${rawText}`;
    const chunks = chunkText(textContext);

    // Remove old embeddings for this document
    await prisma.$executeRawUnsafe(
      `DELETE FROM "KnowledgeEmbedding" WHERE "sourceModel" = $1 AND "sourceId" = $2`,
      'KnowledgeDocument', doc.id
    );

    // Generate and store new embeddings
    for (let i = 0; i < chunks.length; i++) {
      const embedding = await generateEmbedding(chunks[i]);
      const vectorStr = `[${embedding.join(',')}]`;

      await prisma.$executeRawUnsafe(
        `INSERT INTO "KnowledgeEmbedding" (id, "sourceModel", "sourceId", "chunkIndex", content, embedding, "createdAt", "updatedAt")
         VALUES (gen_random_uuid(), $1, $2, $3, $4, $5::vector, NOW(), NOW())`,
        'KnowledgeDocument', doc.id, i, chunks[i], vectorStr
      );
      
      // Artificial delay to prevent API rate limiting
      await new Promise(r => setTimeout(r, 200));
    }

    await (prisma as any).knowledgeDocument.update({
      where: { id: doc.id },
      data: { isIndexed: true }
    });

    console.log(`[RAG] Ingested ${chunks.length} chunk(s) for Document:${doc.id}`);
  } catch (err: any) {
    console.error(`[RAG] Ingestion error for Document:${docId}:`, err.message);
    // Mark as failed indirectly if needed, but not strictly required for MVP
  }
}

/**
 * Retrieves the most semantically relevant knowledge chunks
 * for a given query string. Used to augment the LLM system prompt.
 * If allowedSources is provided, the search is scoped to only allow those models.
 */
export async function retrieveContext(query: string, topK = 5, allowedSources?: string[]): Promise<string[]> {
  try {
    const queryEmbedding = await generateEmbedding(query);
    const vectorStr = `[${queryEmbedding.join(',')}]`;

    let sql = `SELECT content, "sourceModel", "sourceId",
              1 - (embedding <=> $1::vector) AS similarity
       FROM "KnowledgeEmbedding"
       ORDER BY embedding <=> $1::vector
       LIMIT $2`;
    let args: any[] = [vectorStr, topK];

    // Array filtering for explicit agent-scoped knowledge
    if (allowedSources && allowedSources.length > 0) {
      sql = `SELECT content, "sourceModel", "sourceId",
              1 - (embedding <=> $1::vector) AS similarity
       FROM "KnowledgeEmbedding"
       WHERE "sourceModel" = ANY($3::text[])
       ORDER BY embedding <=> $1::vector
       LIMIT $2`;
      args = [vectorStr, topK, allowedSources];
    }

    const results: any[] = await prisma.$queryRawUnsafe(sql, ...args);

    return results.map(r => `[${r.sourceModel}:${r.sourceId} (sim: ${(r.similarity * 100).toFixed(1)}%)]\n${r.content}`);
  } catch (err: any) {
    console.error('[RAG] Retrieval error:', err.message);
    return [];
  }
}

/**
 * Bulk-syncs an entire model into the vector database.
 * Designed to run in the background and emit WebSocket progress.
 */
export async function syncModelBatch(modelName: string): Promise<void> {
  try {
    const delegate = await federationRouter.getModelDelegate(modelName);
    const records = await delegate.findMany();

    getIO().to('admin').emit('KNOWLEDGE_SYNC_PROGRESS', { modelName, status: 'started', total: records.length, current: 0 });

    let current = 0;
    for (const record of records) {
      await ingestRecord(modelName, record);
      current++;
      
      // Emit progress periodically
      if (current % 5 === 0 || current === records.length) {
         try { getIO().to('admin').emit('KNOWLEDGE_SYNC_PROGRESS', { modelName, status: 'syncing', total: records.length, current }); } catch(e) {}
      }

      // Add a small delay to avoid OpenAI API rate limits and DB saturation
      await new Promise(r => setTimeout(r, 300)); 
    }

    getIO().to('admin').emit('KNOWLEDGE_SYNC_PROGRESS', { modelName, status: 'completed', total: records.length, current: records.length });
    
  } catch (err: any) {
    console.error(`[RAG] Batch sync error for model ${modelName}:`, err.message);
    try { getIO().to('admin').emit('KNOWLEDGE_SYNC_PROGRESS', { modelName, status: 'error', error: err.message }); } catch(e) {}
  }
}
