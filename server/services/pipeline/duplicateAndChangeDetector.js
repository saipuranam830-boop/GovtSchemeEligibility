/**
 * Duplicate & Change Detection Service
 * Compares freshly scraped government publications against existing database schemes.
 * Detects version increments, eligibility shifts, benefit expansions, and deadline extensions.
 */

function normalizeText(str) {
  if (!str) return '';
  return str.toLowerCase().replace(/[^a-z0-9]/g, '');
}

function calculateTokenSimilarity(nameA, nameB) {
  const setA = new Set((nameA || '').toLowerCase().split(/\s+/).filter((w) => w.length > 2));
  const setB = new Set((nameB || '').toLowerCase().split(/\s+/).filter((w) => w.length > 2));
  if (setA.size === 0 || setB.size === 0) return 0;
  let intersection = 0;
  for (const item of setA) {
    if (setB.has(item)) intersection++;
  }
  return intersection / Math.max(setA.size, setB.size);
}

class DuplicateAndChangeDetector {
  /**
   * Compare incoming candidate scheme against existing scheme catalog
   */
  detectDuplicateAndChanges(candidateScheme, existingSchemes = []) {
    const candidateNorm = normalizeText(candidateScheme.schemeName);

    // 1. Find Existing Match
    let matchedExisting = null;

    for (const existing of existingSchemes) {
      const existingNorm = normalizeText(existing.schemeName);

      // Exact normalized name match
      if (candidateNorm && existingNorm && (candidateNorm === existingNorm || candidateNorm.includes(existingNorm) || existingNorm.includes(candidateNorm))) {
        matchedExisting = existing;
        break;
      }

      // Exact source URL match
      if (candidateScheme.sourceUrl && existing.sourceUrl && candidateScheme.sourceUrl === existing.sourceUrl) {
        matchedExisting = existing;
        break;
      }

      // Scheme ID match
      if (candidateScheme.schemeId && existing.schemeId && candidateScheme.schemeId === existing.schemeId) {
        matchedExisting = existing;
        break;
      }

      // High token similarity match
      const sim = calculateTokenSimilarity(candidateScheme.schemeName, existing.schemeName);
      if (sim >= 0.70) {
        matchedExisting = existing;
        break;
      }
    }

    // 2. If NO Match -> NEW SCHEME
    if (!matchedExisting) {
      return {
        isDuplicate: false,
        updateType: 'NEW_SCHEME',
        matchedExisting: null,
        previousVersion: 0,
        newVersion: 1,
        changes: [],
        changeSummary: 'New government welfare scheme announced and detected by automated pipeline.',
      };
    }

    // 3. If MATCHED -> Detect Precise Field Changes
    const changes = [];
    const oldCrit = matchedExisting.eligibility || {};
    const newCrit = candidateScheme.eligibility || {};

    // 3A. Income Limit Change
    if (newCrit.incomeLimit && oldCrit.incomeLimit && newCrit.incomeLimit !== oldCrit.incomeLimit) {
      changes.push({
        field: 'eligibility.incomeLimit',
        oldValue: oldCrit.incomeLimit,
        newValue: newCrit.incomeLimit,
        description: `Annual income ceiling limit revised: ₹${Number(oldCrit.incomeLimit).toLocaleString('en-IN')} → ₹${Number(newCrit.incomeLimit).toLocaleString('en-IN')}`,
      });
    }

    // 3B. Age Bracket Change
    if ((newCrit.ageMin !== undefined && newCrit.ageMin !== oldCrit.ageMin) || (newCrit.ageMax !== undefined && newCrit.ageMax !== oldCrit.ageMax)) {
      changes.push({
        field: 'eligibility.age',
        oldValue: `${oldCrit.ageMin || 0} - ${oldCrit.ageMax || 100}`,
        newValue: `${newCrit.ageMin || 0} - ${newCrit.ageMax || 100}`,
        description: `Eligible age criteria updated from (${oldCrit.ageMin || 0}-${oldCrit.ageMax || 100}) to (${newCrit.ageMin || 0}-${newCrit.ageMax || 100}) years.`,
      });
    }

    // 3C. Deadline Extension
    const oldDeadline = matchedExisting.applicationDeadline || matchedExisting.deadline;
    const newDeadline = candidateScheme.applicationDeadline || candidateScheme.deadline;
    if (newDeadline && oldDeadline && newDeadline !== oldDeadline) {
      changes.push({
        field: 'applicationDeadline',
        oldValue: oldDeadline,
        newValue: newDeadline,
        description: `Application deadline extended from ${oldDeadline} to ${newDeadline}.`,
      });
    }

    // 3D. Benefits Revision
    if (candidateScheme.benefits && matchedExisting.benefits && candidateScheme.benefits !== matchedExisting.benefits) {
      changes.push({
        field: 'benefits',
        oldValue: matchedExisting.benefits,
        newValue: candidateScheme.benefits,
        description: `Scheme benefit terms revised in official gazette/circular.`,
      });
    }

    // 3E. Status Change (e.g. Upcoming -> Active, Active -> Closed)
    if (candidateScheme.status && matchedExisting.status && candidateScheme.status !== matchedExisting.status) {
      changes.push({
        field: 'status',
        oldValue: matchedExisting.status,
        newValue: candidateScheme.status,
        description: `Operational status transitioned from ${matchedExisting.status} to ${candidateScheme.status}.`,
      });
    }

    // Determine Update Type
    let updateType = 'ELIGIBILITY_CHANGE';
    if (changes.some((c) => c.field === 'applicationDeadline')) {
      updateType = 'DEADLINE_EXTENSION';
    } else if (changes.some((c) => c.field === 'benefits')) {
      updateType = 'BENEFIT_CHANGE';
    } else if (changes.some((c) => c.field === 'status')) {
      updateType = 'STATUS_CHANGE';
    }

    const previousVersion = matchedExisting.version || 1;
    const newVersion = changes.length > 0 ? previousVersion + 1 : previousVersion;

    const changeSummary = changes.length > 0
      ? changes.map((c) => c.description).join('; ')
      : 'Official source re-verified. Content verified with zero rule discrepancies.';

    return {
      isDuplicate: true,
      updateType,
      matchedExisting,
      previousVersion,
      newVersion,
      changes,
      changeSummary,
    };
  }
}

module.exports = new DuplicateAndChangeDetector();
