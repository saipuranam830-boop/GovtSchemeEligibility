/**
 * Eligibility Agent
 * Performs deterministic and rule-based evaluation of citizen profile against scheme criteria,
 * linking verified document sources to each matching criterion for full explainability.
 */

class EligibilityAgent {
  evaluateEligibility(profile = {}, scheme) {
    const matchedCriteria = [];
    const unmatchedCriteria = [];
    const missingInfo = [];
    let score = 0;
    let totalCriteria = 0;

    const crit = scheme.eligibility || {};
    const sources = profile.verifiedSources || {};

    // 1. Occupation Check
    totalCriteria++;
    if (!crit.occupation || crit.occupation === 'All') {
      matchedCriteria.push({
        criterion: 'Occupation',
        detail: 'Open to all occupations',
        status: 'pass',
        source: sources.occupation || null,
      });
      score += 1;
    } else if (profile.occupation) {
      if (
        profile.occupation.toLowerCase().includes(crit.occupation.toLowerCase()) ||
        crit.occupation.toLowerCase().includes(profile.occupation.toLowerCase()) ||
        (crit.occupation === 'Farmer' && profile.occupation === 'Farmer') ||
        (crit.occupation === 'Student' && (profile.occupation === 'Student' || profile.isStudent))
      ) {
        matchedCriteria.push({
          criterion: 'Occupation',
          detail: `Occupation matched: ${profile.occupation} ✓`,
          status: 'pass',
          source: sources.occupation || sources.course || null,
        });
        score += 1;
      } else {
        unmatchedCriteria.push({
          criterion: 'Occupation',
          detail: `Requires: ${crit.occupation}, profile has: ${profile.occupation}`,
          status: 'fail',
        });
      }
    } else {
      missingInfo.push({ criterion: 'Occupation', detail: `Scheme requires: ${crit.occupation}. Please specify your occupation.` });
    }

    // 2. State / Jurisdiction Check
    totalCriteria++;
    if (scheme.state === 'All India' || scheme.government === 'Central') {
      matchedCriteria.push({
        criterion: 'State / Domicile',
        detail: 'Applicable pan-India across all States & UTs ✓',
        status: 'pass',
        source: sources.state || null,
      });
      score += 1;
    } else if (profile.state) {
      if (profile.state.toLowerCase() === scheme.state.toLowerCase()) {
        matchedCriteria.push({
          criterion: 'State / Domicile',
          detail: `State matched: Resident of ${scheme.state} ✓`,
          status: 'pass',
          source: sources.state || 'Residence / Aadhaar',
        });
        score += 1;
      } else {
        unmatchedCriteria.push({
          criterion: 'State / Domicile',
          detail: `Scheme is exclusive to residents of ${scheme.state}. Profile state: ${profile.state}`,
          status: 'fail',
        });
      }
    } else {
      missingInfo.push({ criterion: 'State', detail: `Scheme requires resident proof of ${scheme.state}.` });
    }

    // 3. Age Requirement
    totalCriteria++;
    if (profile.age !== undefined && profile.age !== null) {
      const min = crit.ageMin !== undefined ? crit.ageMin : 0;
      const max = crit.ageMax !== undefined ? crit.ageMax : 100;
      if (profile.age >= min && profile.age <= max) {
        matchedCriteria.push({
          criterion: 'Age',
          detail: `Age ${profile.age} is within eligible bracket (${min}-${max} years) ✓`,
          status: 'pass',
          source: sources.age || null,
        });
        score += 1;
      } else {
        unmatchedCriteria.push({
          criterion: 'Age',
          detail: `Age requirement is between ${min} and ${max} years (Current age: ${profile.age})`,
          status: 'fail',
        });
      }
    } else {
      missingInfo.push({ criterion: 'Age', detail: `Requires age verification (Eligible: ${crit.ageMin || 18} to ${crit.ageMax || 100} years).` });
    }

    // 4. Gender Requirement
    totalCriteria++;
    if (!crit.gender || crit.gender === 'All') {
      matchedCriteria.push({
        criterion: 'Gender',
        detail: 'Open to all genders ✓',
        status: 'pass',
        source: sources.gender || null,
      });
      score += 1;
    } else if (profile.gender) {
      if (profile.gender.toLowerCase() === crit.gender.toLowerCase()) {
        matchedCriteria.push({
          criterion: 'Gender',
          detail: `Gender matched: ${crit.gender} ✓`,
          status: 'pass',
          source: sources.gender || null,
        });
        score += 1;
      } else {
        unmatchedCriteria.push({
          criterion: 'Gender',
          detail: `Designated specifically for ${crit.gender} beneficiaries. Profile has: ${profile.gender}`,
          status: 'fail',
        });
      }
    } else {
      missingInfo.push({ criterion: 'Gender', detail: `Scheme is designated for ${crit.gender}.` });
    }

    // 5. Annual Income Limit
    totalCriteria++;
    const incomeLimit = crit.incomeLimit || 10000000;
    if (profile.annualIncome !== undefined && profile.annualIncome !== null) {
      if (profile.annualIncome <= incomeLimit) {
        matchedCriteria.push({
          criterion: 'Annual Income',
          detail: `Annual income ₹${Number(profile.annualIncome).toLocaleString('en-IN')} is within ceiling limit of ₹${Number(incomeLimit).toLocaleString('en-IN')} ✓`,
          status: 'pass',
          source: sources.annualIncome || null,
        });
        score += 1;
      } else {
        unmatchedCriteria.push({
          criterion: 'Annual Income',
          detail: `Annual income ₹${Number(profile.annualIncome).toLocaleString('en-IN')} exceeds the scheme ceiling limit of ₹${Number(incomeLimit).toLocaleString('en-IN')}`,
          status: 'fail',
        });
      }
    } else {
      missingInfo.push({ criterion: 'Annual Income', detail: `Income limit requirement: max ₹${Number(incomeLimit).toLocaleString('en-IN')}/year.` });
    }

    // 6. Land Requirement (for Farmer/Agriculture schemes)
    if (crit.landRequirement && crit.landRequirement !== 'None') {
      totalCriteria++;
      if (profile.landAcres !== undefined && profile.landAcres !== null) {
        if (profile.landAcres > 0 || (profile.occupation === 'Farmer' && profile.landAcres >= 0)) {
          matchedCriteria.push({
            criterion: 'Land Holding',
            detail: `Land holding recorded: ${profile.landAcres} acres ✓`,
            status: 'pass',
            source: sources.landAcres || null,
          });
          score += 1;
        } else {
          unmatchedCriteria.push({ criterion: 'Land Holding', detail: 'Must possess cultivable land holding in their name.', status: 'fail' });
        }
      } else {
        missingInfo.push({ criterion: 'Land Holding', detail: 'Agricultural land ownership document/acres required.' });
      }
    }

    // 7. Social Category Requirement
    if (crit.categoryRequirement && crit.categoryRequirement !== 'All') {
      totalCriteria++;
      if (profile.category) {
        const allowedCats = crit.categoryRequirement.split('/').map((c) => c.trim().toLowerCase());
        if (
          allowedCats.includes(profile.category.toLowerCase()) ||
          allowedCats.includes('all') ||
          (profile.category.toLowerCase().startsWith('bc') && allowedCats.some((c) => c.startsWith('bc') || c === 'obc'))
        ) {
          matchedCriteria.push({
            criterion: 'Social Category',
            detail: `Social category matched: ${profile.category} ✓`,
            status: 'pass',
            source: sources.category || null,
          });
          score += 1;
        } else {
          unmatchedCriteria.push({ criterion: 'Social Category', detail: `Requires: ${crit.categoryRequirement}. Profile has: ${profile.category}`, status: 'fail' });
        }
      } else {
        missingInfo.push({ criterion: 'Social Category', detail: `Requires category verification (${crit.categoryRequirement}).` });
      }
    }

    // Determine Final Status
    let status = 'More Information Required';
    if (unmatchedCriteria.length > 0) {
      status = 'Not Eligible';
    } else if (missingInfo.length === 0 && score === totalCriteria) {
      status = 'Eligible';
    } else if (score >= Math.ceil(totalCriteria * 0.5) && unmatchedCriteria.length === 0) {
      status = 'Potentially Eligible';
    }

    return {
      schemeId: scheme.schemeId,
      schemeName: scheme.schemeName,
      status,
      confidenceScore: Math.round((score / totalCriteria) * 100),
      matchedCriteria,
      unmatchedCriteria,
      missingInfo,
      explanation: this.generateExplanation(status, matchedCriteria, unmatchedCriteria, missingInfo, scheme),
      disclaimer: 'Based on the available eligibility criteria, you appear potentially eligible. Final approval and disbursement remain subject to official verification by the relevant Government department.',
    };
  }

  generateExplanation(status, matched, unmatched, missing, scheme) {
    if (status === 'Eligible') {
      return `You satisfy all primary eligibility conditions for ${scheme.schemeName}. You meet the occupation, age, state, and income thresholds.`;
    }
    if (status === 'Potentially Eligible') {
      const matchedPoints = matched.map((m) => m.criterion).join(', ');
      return `You appear potentially eligible because your ${matchedPoints} align with the scheme rules. However, official verification of documents like ${scheme.documentsRequired.slice(0, 2).join(' & ')} is required.`;
    }
    if (status === 'Not Eligible') {
      const reasons = unmatched.map((u) => u.detail).join('; ');
      return `Currently, you do not satisfy all criteria for ${scheme.schemeName}. Key reason(s): ${reasons}.`;
    }
    return `Additional information is needed (${missing.map((m) => m.criterion).join(', ')}) to verify your eligibility for ${scheme.schemeName}.`;
  }
}

module.exports = new EligibilityAgent();
