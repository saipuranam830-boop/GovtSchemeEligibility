/**
 * Recommendation Agent
 * Analyzes evaluated schemes, ranks them by relevance, confidence score, and urgency,
 * and generates personalized recommendation summaries.
 */

class RecommendationAgent {
  rankAndRecommend(evaluatedSchemes, profile = {}) {
    // Separate into categories
    const eligible = evaluatedSchemes.filter((s) => s.evaluation.status === 'Eligible');
    const potentiallyEligible = evaluatedSchemes.filter((s) => s.evaluation.status === 'Potentially Eligible');
    const needInfo = evaluatedSchemes.filter((s) => s.evaluation.status === 'More Information Required');

    // Sort by confidence score and deadline proximity
    const sorter = (a, b) => {
      if (b.evaluation.confidenceScore !== a.evaluation.confidenceScore) {
        return b.evaluation.confidenceScore - a.evaluation.confidenceScore;
      }
      return new Date(a.scheme.deadline) - new Date(b.scheme.deadline);
    };

    eligible.sort(sorter);
    potentiallyEligible.sort(sorter);

    const primaryRecommendations = [...eligible, ...potentiallyEligible];

    return {
      agentName: 'Recommendation Agent',
      totalRecommended: primaryRecommendations.length,
      eligibleCount: eligible.length,
      potentiallyEligibleCount: potentiallyEligible.length,
      moreInfoCount: needInfo.length,
      topSchemes: primaryRecommendations.slice(0, 5).map((item) => ({
        schemeId: item.scheme.schemeId,
        schemeName: item.scheme.schemeName,
        government: item.scheme.government,
        category: item.scheme.category,
        benefits: item.scheme.benefits,
        status: item.evaluation.status,
        confidenceScore: item.evaluation.confidenceScore,
        matchedCriteria: item.evaluation.matchedCriteria,
        unmatchedCriteria: item.evaluation.unmatchedCriteria,
        missingInfo: item.evaluation.missingInfo,
        documentsRequired: item.scheme.documentsRequired,
        deadline: item.scheme.deadline,
        applicationUrl: item.scheme.applicationUrl,
        sourceName: item.scheme.sourceName,
        sourceUrl: item.scheme.sourceUrl,
        lastUpdated: item.scheme.lastUpdated,
        whyRecommended: item.evaluation.explanation,
      })),
      summary: primaryRecommendations.length > 0
        ? `Found ${primaryRecommendations.length} highly relevant welfare schemes matching your profile as a ${profile.occupation || 'citizen'} in ${profile.state || 'India'}.`
        : 'No fully matching schemes found based on current criteria. Consider reviewing your occupation or state profile.',
    };
  }
}

module.exports = new RecommendationAgent();
