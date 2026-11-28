const mongoose = require('mongoose');

const ragChunkSchema = new mongoose.Schema({
  chunkId: {
    type: String,
    required: true,
    unique: true,
  },
  schemeId: {
    type: String,
    required: true,
  },
  title: {
    type: String,
    required: true,
  },
  content: {
    type: String,
    required: true,
  },
  sourceName: {
    type: String,
    required: true,
  },
  sourceUrl: {
    type: String,
    default: '',
  },
  tags: [{
    type: String,
  }],
  embedding: [{
    type: Number,
  }],
  createdAt: {
    type: Date,
    default: Date.now,
  },
});

ragChunkSchema.index({ title: 'text', content: 'text', tags: 'text' });

module.exports = mongoose.model('RAGChunk', ragChunkSchema);
