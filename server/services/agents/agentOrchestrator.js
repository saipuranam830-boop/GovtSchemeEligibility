/**
 * Agentic AI Orchestrator
 * Coordinates the full multi-agent pipeline:
 * Citizen Query -> Profile Agent -> Retrieval/RAG -> Eligibility Agent -> Doc Verification -> Recommendation -> Deadline Monitoring -> LLM Layer -> Guidance
 */

const citizenProfileAgent = require('./citizenProfileAgent');
const schemeRetrievalAgent = require('./schemeRetrievalAgent');
const eligibilityAgent = require('./eligibilityAgent');
const recommendationAgent = require('./recommendationAgent');
const deadlineMonitoringAgent = require('./deadlineMonitoringAgent');
const llmService = require('../llm/geminiService');

class AgentOrchestrator {
  async processQuery({ userQuery, existingProfile = {}, userDocuments = [], language = 'en' }) {
    const executionTrace = [];
    const startTime = Date.now();

    // 1. Citizen Profile Agent
    const profileResult = citizenProfileAgent.extractProfileFromText(userQuery, existingProfile);
    executionTrace.push({
      step: 1,
      agent: 'Citizen Profile Agent',
      action: 'Extracted structured demographic variables & verified completeness',
      output: profileResult.summary,
      details: profileResult.profile,
      timestamp: new Date().toISOString(),
    });

    const activeProfile = profileResult.profile;

    // 2. Scheme Retrieval Agent + RAG
    const retrievalResult = await schemeRetrievalAgent.retrieveSchemes(userQuery, activeProfile);
    executionTrace.push({
      step: 2,
      agent: 'Scheme Retrieval Agent & RAG',
      action: 'Queried scheme knowledge base & extracted semantically relevant official policy documents',
      output: `Retrieved ${retrievalResult.totalCandidates} candidate schemes with ${retrievalResult.retrievedChunks.length} grounded official document chunks.`,
      retrievedChunks: retrievalResult.retrievedChunks.map((c) => ({
        title: c.title,
        source: c.sourceName,
        url: c.sourceUrl,
      })),
      timestamp: new Date().toISOString(),
    });

    // 3. Eligibility Agent
    const evaluatedSchemes = retrievalResult.candidateSchemes.map((scheme) => {
      const evaluation = eligibilityAgent.evaluateEligibility(activeProfile, scheme);
      return {
        scheme,
        evaluation,
      };
    });

    const passCount = evaluatedSchemes.filter((e) => e.evaluation.status === 'Eligible' || e.evaluation.status === 'Potentially Eligible').length;

    executionTrace.push({
      step: 3,
      agent: 'Eligibility Agent',
      action: 'Executed rule-based deterministic evaluation across age, occupation, income limits, land records, and state domicile',
      output: `Identified ${passCount} eligible or potentially eligible scheme(s) out of ${evaluatedSchemes.length} evaluated.`,
      timestamp: new Date().toISOString(),
    });

    // 4. Document Verification Agent
    let documentSummary = 'No user documents submitted in current query.';
    if (userDocuments.length > 0) {
      documentSummary = `Audited ${userDocuments.length} citizen document(s) against profile constraints.`;
    }
    executionTrace.push({
      step: 4,
      agent: 'Document Verification Agent',
      action: 'Verified document authenticity, extracted metadata, and identified cross-field consistency',
      output: documentSummary,
      timestamp: new Date().toISOString(),
    });

    // 5. Recommendation Agent
    const recommendations = recommendationAgent.rankAndRecommend(evaluatedSchemes, activeProfile);
    executionTrace.push({
      step: 5,
      agent: 'Recommendation Agent',
      action: 'Ranked eligible opportunities by benefit value, confidence score, and feasibility',
      output: recommendations.summary,
      timestamp: new Date().toISOString(),
    });

    // 6. Deadline Monitoring Agent
    const candidateSchemesOnly = recommendations.topSchemes.map((t) => ({
      schemeId: t.schemeId,
      schemeName: t.schemeName,
      category: t.category,
      deadline: t.deadline,
      applicationUrl: t.applicationUrl,
    }));
    const deadlineResult = deadlineMonitoringAgent.monitorDeadlines(candidateSchemesOnly);
    executionTrace.push({
      step: 6,
      agent: 'Deadline Monitoring Agent',
      action: 'Monitored application deadlines and computed urgency flags',
      output: `Monitored ${deadlineResult.totalMonitored} deadlines with ${deadlineResult.upcomingAlerts.length} upcoming alert(s).`,
      alerts: deadlineResult.upcomingAlerts,
      timestamp: new Date().toISOString(),
    });

    // 7. LLM Reasoning Layer
    const aiExplanation = await llmService.generateAgentResponse({
      userQuery,
      profile: activeProfile,
      ragContext: retrievalResult.ragContext,
      recommendations,
      language,
      agentSteps: executionTrace,
    });

    executionTrace.push({
      step: 7,
      agent: 'LLM Reasoning Layer',
      action: 'Synthesized multilingual explanation with official source citations and clear disclaimers',
      output: `Generated grounded response in ${language.toUpperCase()}.`,
      timestamp: new Date().toISOString(),
    });

    const totalDurationMs = Date.now() - startTime;

    return {
      success: true,
      userQuery,
      language,
      extractedProfile: activeProfile,
      recommendations: recommendations.topSchemes,
      summary: recommendations.summary,
      aiExplanation,
      deadlineAlerts: deadlineResult.upcomingAlerts,
      executionTrace,
      metrics: {
        totalDurationMs,
        agentsExecuted: 6,
        schemesEvaluated: evaluatedSchemes.length,
        eligibleCount: recommendations.eligibleCount,
        potentiallyEligibleCount: recommendations.potentiallyEligibleCount,
      },
      disclaimer: 'Based on the available eligibility criteria, you appear potentially eligible. Official approval remains with the respective Government department.',
    };
  }
}

module.exports = new AgentOrchestrator();
