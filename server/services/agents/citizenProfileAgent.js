/**
 * Citizen Profile Agent
 * Understands user natural language queries and extracts structured profile variables
 * Also merges with logged-in user profile when available.
 */

class CitizenProfileAgent {
  extractProfileFromText(text, existingProfile = {}) {
    const lower = (text || '').toLowerCase();
    const extracted = { ...existingProfile };
    const missingFields = [];

    // Extract Age
    const ageMatch = lower.match(/(?:i am|age|aged|am)\s+(\d{1,2})\s*(?:years?|yrs?|yo|\s|$)/i) ||
                     lower.match(/(\d{1,2})\s*(?:years?|yrs?|year old)/i);
    if (ageMatch && ageMatch[1]) {
      extracted.age = parseInt(ageMatch[1], 10);
    }

    // Extract Occupation
    if (lower.includes('farmer') || lower.includes('kisan') || lower.includes('rythu') || lower.includes('agriculture') || lower.includes('farming') || lower.includes('రైతు') || lower.includes('किसान')) {
      extracted.occupation = 'Farmer';
    } else if (lower.includes('student') || lower.includes('studying') || lower.includes('college') || lower.includes('scholarship') || lower.includes('విద్యార్థి') || lower.includes('छात्र')) {
      extracted.occupation = 'Student';
      extracted.isStudent = true;
    } else if (lower.includes('vendor') || lower.includes('hawker') || lower.includes('street vendor') || lower.includes('rehdhi') || lower.includes('thela')) {
      extracted.occupation = 'Street Vendor';
    } else if (lower.includes('entrepreneur') || lower.includes('business') || lower.includes('shop') || lower.includes('self-employed') || lower.includes('व्यापारी') || lower.includes('వ్యాపారం')) {
      extracted.occupation = 'Self-Employed / Business';
    } else if (lower.includes('labour') || lower.includes('worker') || lower.includes('driver') || lower.includes('rickshaw') || lower.includes('carpenter') || lower.includes('construction') || lower.includes('కూలీ') || lower.includes('मजदूर')) {
      extracted.occupation = 'Unorganised Worker';
    }

    // Extract Gender
    if (lower.includes('woman') || lower.includes('women') || lower.includes('female') || lower.includes('girl') || lower.includes('lady') || lower.includes('mother') || lower.includes('మహిళ') || lower.includes('స్త్రీ') || lower.includes('महिला') || lower.includes('औरत')) {
      extracted.gender = 'Female';
    } else if (lower.includes('man') || lower.includes('male') || lower.includes('boy') || lower.includes('father') || lower.includes('పురుషుడు') || lower.includes('पुरुष')) {
      if (!extracted.gender) extracted.gender = 'Male';
    }

    // Extract State
    const states = [
      'Telangana', 'Andhra Pradesh', 'Uttar Pradesh', 'Maharashtra', 'Bihar',
      'Karnataka', 'Tamil Nadu', 'Madhya Pradesh', 'Rajasthan', 'Gujarat',
      'West Bengal', 'Punjab', 'Haryana', 'Kerala', 'Odisha'
    ];
    for (const state of states) {
      if (lower.includes(state.toLowerCase()) || 
          (state === 'Telangana' && (lower.includes('తెలంగాణ') || lower.includes('तेलंगाना'))) ||
          (state === 'Andhra Pradesh' && (lower.includes('ఆంధ్ర') || lower.includes('आंध्र')))) {
        extracted.state = state;
        break;
      }
    }

    // Extract Income (e.g. ₹90,000, 90000, 1.5 lakh, 2 lakh, 80k)
    const lakhMatch = lower.match(/(\d+(?:\.\d+)?)\s*(?:lakh|lac|lpa)/i);
    const rupeeMatch = lower.match(/(?:₹|rs\.?|inr|income(?:\s+is)?)\s*(\d{1,3}(?:,\d{3})+|\d{4,7})/i) ||
                       lower.match(/(\d{4,7})\s*(?:annual income|income|per year|annum)/i);
    const kMatch = lower.match(/(\d+)\s*k\s*(?:income|annual)/i);

    if (lakhMatch && lakhMatch[1]) {
      extracted.annualIncome = parseFloat(lakhMatch[1]) * 100000;
    } else if (rupeeMatch && rupeeMatch[1]) {
      extracted.annualIncome = parseInt(rupeeMatch[1].replace(/,/g, ''), 10);
    } else if (kMatch && kMatch[1]) {
      extracted.annualIncome = parseInt(kMatch[1], 10) * 1000;
    }

    // Extract Land (e.g. 2 acres, 5 acre, 1.5 guntas, 0.5 acre)
    const landMatch = lower.match(/(\d+(?:\.\d+)?)\s*(?:acres?|acre|ekad|ఎకరాల?|एकड़)/i);
    if (landMatch && landMatch[1]) {
      extracted.landAcres = parseFloat(landMatch[1]);
    }

    // Extract Social Category
    if (lower.includes('sc') || lower.includes('scheduled caste')) {
      extracted.category = 'SC';
    } else if (lower.includes('st') || lower.includes('scheduled tribe')) {
      extracted.category = 'ST';
    } else if (lower.includes('obc') || lower.includes('bc') || lower.includes('other backward')) {
      extracted.category = 'OBC';
    } else if (lower.includes('ews') || lower.includes('economically weaker')) {
      extracted.category = 'EWS';
    } else if (lower.includes('general') || lower.includes('oc')) {
      extracted.category = 'General';
    }

    // Senior citizen / Widow flags
    if (lower.includes('senior citizen') || lower.includes('old age') || lower.includes('pensioner') || (extracted.age && extracted.age >= 60)) {
      extracted.isSeniorCitizen = true;
    }
    if (lower.includes('widow') || lower.includes('వితంతువు') || lower.includes('विधवा')) {
      extracted.isWidow = true;
    }

    // Identify missing core parameters for thorough checking
    if (extracted.age === undefined || extracted.age === null) missingFields.push('Age');
    if (!extracted.state) missingFields.push('State');
    if (!extracted.occupation) missingFields.push('Occupation');
    if (extracted.annualIncome === undefined || extracted.annualIncome === null) missingFields.push('Annual Income');

    return {
      agentName: 'Citizen Profile Agent',
      status: 'Extracted',
      profile: extracted,
      missingFields,
      summary: `Identified profile: ${extracted.occupation || 'Citizen'}, ${extracted.age ? extracted.age + ' yrs' : 'Age unknown'}, ${extracted.state || 'All India'}, Income: ${extracted.annualIncome ? '₹' + extracted.annualIncome.toLocaleString('en-IN') : 'Not specified'}, Land: ${extracted.landAcres || 0} acres.`,
    };
  }
}

module.exports = new CitizenProfileAgent();
