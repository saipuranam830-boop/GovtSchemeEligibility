/**
 * Scheme Retrieval Agent
 * Integrates database lookup with semantic RAG search to pull official scheme guidelines
 */

const { isMongoConnected } = require('../../config/db');
const Scheme = require('../../models/Scheme');
const memoryStore = require('../../config/memoryStore');
const ragEngine = require('../rag/ragEngine');
const { initialSchemes } = require('../../data/seedData');

class SchemeRetrievalAgent {
  async retrieveSchemes(query, profile = {}) {
    let allSchemes = [];

    if (isMongoConnected()) {
      try {
        allSchemes = await Scheme.find({ status: { $ne: 'Closed' } }).lean();
      } catch (err) {
        allSchemes = initialSchemes;
      }
    } else {
      allSchemes = memoryStore.schemes.length > 0 ? memoryStore.schemes : initialSchemes;
    }

    // Step 1: Broad filtering by State and Category / Occupation
    const filtered = allSchemes.filter((scheme) => {
      // State filter
      if (scheme.state !== 'All India' && profile.state && scheme.state.toLowerCase() !== profile.state.toLowerCase()) {
        return false;
      }
      return true;
    });

    // Step 2: Semantic RAG retrieval for deep contextual grounding
    const ragResult = await ragEngine.retrieveRelevantContext(
      `${query} ${profile.occupation || ''} ${profile.state || ''} ${profile.category || ''}`,
      5
    );

    return {
      agentName: 'Scheme Retrieval Agent',
      candidateSchemes: filtered,
      ragContext: ragResult.contextText,
      retrievedChunks: ragResult.chunks,
      totalCandidates: filtered.length,
    };
  }
}

module.exports = new SchemeRetrievalAgent();
