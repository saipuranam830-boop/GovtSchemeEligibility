/**
 * RAG Engine for Government Welfare Scheme Assistant
 * Handles semantic search, keyword indexing, cosine similarity, and chunk retrieval
 */

const { isMongoConnected } = require('../../config/db');
const RAGChunk = require('../../models/RAGChunk');
const memoryStore = require('../../config/memoryStore');
const { initialKnowledgeChunks } = require('../../data/seedData');

// Simple Tokenizer and TF-IDF / BM25-like vectorizer for lightweight high-precision embedding
function tokenize(text) {
  if (!text) return [];
  return text
    .toLowerCase()
    .replace(/[^a-z0-9\s₹]/g, ' ')
    .split(/\s+/)
    .filter((w) => w.length > 1);
}

function calculateCosineSimilarity(vecA, vecB) {
  let dotProduct = 0;
  let normA = 0;
  let normB = 0;
  for (const word in vecA) {
    if (vecB[word]) {
      dotProduct += vecA[word] * vecB[word];
    }
    normA += vecA[word] * vecA[word];
  }
  for (const word in vecB) {
    normB += vecB[word] * vecB[word];
  }
  if (normA === 0 || normB === 0) return 0;
  return dotProduct / (Math.sqrt(normA) * Math.sqrt(normB));
}

function createTermVector(tokens) {
  const vec = {};
  tokens.forEach((token) => {
    vec[token] = (vec[token] || 0) + 1;
  });
  return vec;
}

class RAGEngine {
  constructor() {
    this.fallbackChunks = [...initialKnowledgeChunks];
  }

  /**
   * Retrieve relevant scheme documents and knowledge chunks using semantic search
   */
  async retrieveRelevantContext(query, topK = 3) {
    const queryTokens = tokenize(query);
    const queryVector = createTermVector(queryTokens);

    let chunks = [];
    if (isMongoConnected()) {
      try {
        chunks = await RAGChunk.find().lean();
      } catch (err) {
        chunks = this.fallbackChunks;
      }
    } else {
      chunks = memoryStore.ragChunks.length > 0 ? memoryStore.ragChunks : this.fallbackChunks;
    }

    // Score each chunk
    const scoredChunks = chunks.map((chunk) => {
      const chunkText = `${chunk.title} ${chunk.content} ${(chunk.tags || []).join(' ')}`;
      const chunkTokens = tokenize(chunkText);
      const chunkVector = createTermVector(chunkTokens);

      let similarity = calculateCosineSimilarity(queryVector, chunkVector);

      // Boost if query tokens match chunk title or tags directly
      queryTokens.forEach((token) => {
        if (chunk.title.toLowerCase().includes(token)) similarity += 0.25;
        if ((chunk.tags || []).some((t) => t.toLowerCase().includes(token))) similarity += 0.2;
      });

      return {
        ...chunk,
        score: similarity,
      };
    });

    // Sort descending by score
    scoredChunks.sort((a, b) => b.score - a.score);

    const relevant = scoredChunks.filter((c) => c.score > 0.05).slice(0, topK);

    return {
      query,
      chunks: relevant.length > 0 ? relevant : scoredChunks.slice(0, topK),
      contextText: relevant
        .map(
          (c) =>
            `[Source: ${c.sourceName} | ${c.sourceUrl}]\nTitle: ${c.title}\nContent: ${c.content}`
        )
        .join('\n\n'),
    };
  }
}

module.exports = new RAGEngine();
