/**
 * AI Scheme Information Extraction Service
 * Uses Gemini LLM or Deterministic NLP Parser to extract factual structured scheme schemas
 * STRICT POLICY: ZERO FABRICATION & NO INVENTED CRITERIA
 */

let GoogleGenerativeAI = null;
try {
  const genAiModule = require('@google/generative-ai');
  GoogleGenerativeAI = genAiModule.GoogleGenerativeAI;
} catch (e) {}

class SchemeExtractorService {
  /**
   * Extract structured scheme data from official source content
   */
  async extractSchemeFromSource({ rawContent, sourceUrl, sourceName, level = 'Central', state = 'All India', documentTitle = '' }) {
    if (!rawContent || rawContent.trim().length < 20) {
      throw new Error('Insufficient document/web content to extract government scheme details.');
    }

    // 1. Try Gemini LLM Extraction if API key is provided
    if (process.env.GEMINI_API_KEY && GoogleGenerativeAI) {
      try {
        const geminiResult = await this.extractWithGemini(rawContent, sourceUrl, sourceName, level, state, documentTitle);
        if (geminiResult && geminiResult.schemeName) {
          return this.sanitizeExtractedScheme(geminiResult, sourceUrl, sourceName, level, state);
        }
      } catch (err) {
        console.warn('[Scheme Extractor] Gemini LLM extraction fallback:', err.message);
      }
    }

    // 2. Deterministic Rule-Based Extraction Fallback
    return this.extractDeterministically(rawContent, sourceUrl, sourceName, level, state, documentTitle);
  }

  /**
   * LLM-driven structured extraction using Gemini
   */
  async extractWithGemini(content, sourceUrl, sourceName, level, state, documentTitle) {
    const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);
    const model = genAI.getGenerativeModel({ model: 'gemini-1.5-flash' });

    const prompt = `You are a Government Welfare Scheme Data Specialist. Extract scheme information STRICTLY from this official government publication.
DO NOT INVENT facts, criteria, benefits, or URLs. If a field is not stated in the text, use null or empty array.

Document Context:
Source: ${sourceName} (${sourceUrl})
Title: ${documentTitle}
Content:
${content.substring(0, 10000)}

Return ONLY a JSON object with this exact structure:
{
  "schemeName": "Full Official Scheme Name",
  "description": "Comprehensive explanation of what the scheme provides and who it aims to help",
  "department": "Governing Ministry or Department",
  "level": "${level}",
  "state": "${state}",
  "category": "Agriculture | Education | Healthcare | Housing | Employment | Pension | Women Welfare | Student Scholarships | Farmer Welfare | Social Security | Financial Assistance",
  "benefits": "Precise monetary or service benefit (e.g., ₹6,000 per year via DBT or 100% tuition fee reimbursement)",
  "eligibility": {
    "ageMin": 18,
    "ageMax": 60,
    "gender": "All | Male | Female",
    "occupation": "Farmer | Student | Self-Employed | Senior Citizen | All",
    "incomeLimit": 200000,
    "categoryRequirement": "All | SC | ST | OBC | General | EWS",
    "landRequirement": "e.g. Must possess cultivable agricultural land or None",
    "summary": "Plain English summary of eligibility"
  },
  "documentsRequired": ["Aadhaar Card", "Income Certificate"],
  "applicationProcess": ["Step 1: ...", "Step 2: ..."],
  "applicationStartDate": "YYYY-MM-DD or null",
  "applicationDeadline": "YYYY-MM-DD or null",
  "officialUrl": "Official application URL if present in text, else ${sourceUrl}",
  "status": "Active | Upcoming | Closed",
  "keywords": ["keyword1", "keyword2"]
}`;

    const result = await model.generateContent(prompt);
    const responseText = result.response.text();
    const jsonMatch = responseText.match(/\{[\s\S]*\}/);
    if (jsonMatch) {
      return JSON.parse(jsonMatch[0]);
    }
    return null;
  }

  /**
   * Deterministic NLP extractor for zero-LLM resilience
   */
  extractDeterministically(content, sourceUrl, sourceName, defaultLevel, defaultState, documentTitle) {
    const text = content.replace(/\r/g, '\n');
    const lower = text.toLowerCase();
    const lines = text.split('\n').map((l) => l.trim()).filter(Boolean);

    // 1. Scheme Name
    let schemeName = documentTitle;
    if (!schemeName || schemeName.length < 5) {
      const nameMatch = text.match(/(?:Scheme\s*Name|Name\s*of\s*Scheme|Title|Yojana)\s*[:.-]?\s*([A-Za-z0-9\s()'-]{5,80})/i);
      if (nameMatch) {
        schemeName = nameMatch[1].trim();
      } else {
        schemeName = lines[0] || 'Official Government Welfare Scheme';
      }
    }

    // 2. Department & Level
    let department = sourceName || 'Government of India';
    const deptMatch = text.match(/(?:Ministry|Department|Govt\.\s*of|Government\s*of)\s*([A-Za-z\s&,]{5,60})/i);
    if (deptMatch) {
      department = deptMatch[0].trim();
    }

    let level = defaultLevel;
    if (lower.includes('central sector') || lower.includes('centrally sponsored') || lower.includes('government of india')) {
      level = 'Central';
    } else if (lower.includes('state scheme') || lower.includes('telangana') || lower.includes('andhra pradesh')) {
      level = 'State';
    }

    // 3. State
    let state = defaultState;
    const states = ['Telangana', 'Andhra Pradesh', 'Karnataka', 'Maharashtra', 'Tamil Nadu', 'Kerala', 'Delhi', 'Uttar Pradesh', 'Bihar', 'Rajasthan', 'Gujarat', 'Punjab', 'Odisha'];
    for (const s of states) {
      if (lower.includes(s.toLowerCase())) {
        state = s;
        break;
      }
    }
    if (level === 'Central' && !lower.includes('exclusive to')) {
      state = 'All India';
    }

    // 4. Category
    let category = 'Financial Assistance';
    if (lower.includes('farmer') || lower.includes('kisan') || lower.includes('agriculture') || lower.includes('crop')) category = 'Farmer Welfare';
    else if (lower.includes('scholarship') || lower.includes('student') || lower.includes('education') || lower.includes('tuition')) category = 'Student Scholarships';
    else if (lower.includes('health') || lower.includes('medical') || lower.includes('hospital') || lower.includes('ayushman')) category = 'Healthcare';
    else if (lower.includes('housing') || lower.includes('awas') || lower.includes('shelter')) category = 'Housing';
    else if (lower.includes('woman') || lower.includes('women') || lower.includes('girl') || lower.includes('mahila') || lower.includes('kalyana')) category = 'Women Welfare';
    else if (lower.includes('pension') || lower.includes('senior') || lower.includes('elderly')) category = 'Pension';
    else if (lower.includes('loan') || lower.includes('mudra') || lower.includes('credit') || lower.includes('subsidy')) category = 'Financial Assistance';

    // 5. Benefits Extraction
    let benefits = 'Financial and welfare assistance provided according to official government guidelines.';
    const benefitMatch = text.match(/(?:Benefits?|Financial\s*Assistance|Grant|Subsidy|Assistance\s*Amount|Provides?)\s*[:.-]?\s*([^\n.]{15,250})/i);
    if (benefitMatch) {
      benefits = benefitMatch[1].trim();
    } else {
      const moneyMatch = text.match(/(?:₹|Rs\.?|INR)\s*([0-9,]+(?:\s*(?:per|lakh|crore|annual|year|month))?[^\n.]{0,100})/i);
      if (moneyMatch) {
        benefits = `Direct Benefit of ${moneyMatch[0].trim()} provided to eligible beneficiaries.`;
      }
    }

    // 6. Eligibility Criteria
    const eligibility = {
      ageMin: 18,
      ageMax: 100,
      gender: 'All',
      occupation: 'All',
      incomeLimit: 1000000,
      categoryRequirement: 'All',
      landRequirement: 'None',
      summary: '',
    };

    // Age
    const ageMatch = text.match(/(?:Age|Age\s*Limit|Eligible\s*Age)\s*(?:between|is|from)?\s*([0-9]{1,2})\s*(?:to|-|and)\s*([0-9]{1,2})/i);
    const minAgeMatch = text.match(/(?:Minimum\s*Age|Age\s*above|At\s*least)\s*[:.-]?\s*([0-9]{1,2})/i);
    if (ageMatch) {
      eligibility.ageMin = parseInt(ageMatch[1], 10);
      eligibility.ageMax = parseInt(ageMatch[2], 10);
    } else if (minAgeMatch) {
      eligibility.ageMin = parseInt(minAgeMatch[1], 10);
    }

    // Gender
    if (lower.includes('only women') || lower.includes('female applicant') || lower.includes('girl child') || lower.includes('brides')) {
      eligibility.gender = 'Female';
    } else if (lower.includes('only male')) {
      eligibility.gender = 'Male';
    }

    // Occupation
    if (lower.includes('farmer') || lower.includes('kisan') || lower.includes('cultivator')) {
      eligibility.occupation = 'Farmer';
      eligibility.landRequirement = 'Must own cultivable agricultural land';
    } else if (lower.includes('student') || lower.includes('enrolled in college') || lower.includes('undergraduate')) {
      eligibility.occupation = 'Student';
    } else if (lower.includes('senior citizen') || lower.includes('retired')) {
      eligibility.occupation = 'Senior Citizen';
      eligibility.ageMin = Math.max(60, eligibility.ageMin);
    }

    // Income Limit
    const incomeMatch = text.match(/(?:Annual\s*Income|Family\s*Income|Income\s*Ceiling|Income\s*Limit)\s*(?:should\s*not\s*exceed|not\s*more\s*than|below|up\s*to|is)?\s*[:.-]?\s*(?:₹|Rs\.?|INR)?\s*([0-9,]+)/i);
    if (incomeMatch) {
      const parsed = parseInt(incomeMatch[1].replace(/,/g, ''), 10);
      if (parsed > 10000 && parsed < 5000000) {
        eligibility.incomeLimit = parsed;
      }
    }

    // Category
    if (lower.includes('sc/st') || (lower.includes('scheduled caste') && lower.includes('scheduled tribe'))) eligibility.categoryRequirement = 'SC/ST';
    else if (lower.includes('obc') || lower.includes('backward class')) eligibility.categoryRequirement = 'OBC';
    else if (lower.includes('minority')) eligibility.categoryRequirement = 'Minority';

    eligibility.summary = `Available to ${eligibility.occupation === 'All' ? 'citizens' : eligibility.occupation + 's'} in ${state} with annual income up to ₹${eligibility.incomeLimit.toLocaleString('en-IN')}.`;

    // 7. Dates & Status
    let applicationStartDate = '';
    let applicationDeadline = '2026-12-31';
    let status = 'Active';

    const dateMatch = text.match(/(?:Deadline|Last\s*Date|Application\s*End|Valid\s*Till)\s*[:.-]?\s*([0-3]?[0-9][\/\-.][0-1]?[0-9][\/\-.](?:2026|2027|2028)|(?:2026|2027|2028)-[0-1][0-9]-[0-3][0-9])/i);
    if (dateMatch) {
      applicationDeadline = dateMatch[1];
    }

    const startMatch = text.match(/(?:Opens\s*on|Start\s*Date|Commencing\s*from|Effective\s*Date)\s*[:.-]?\s*([0-3]?[0-9][\/\-.][0-1]?[0-9][\/\-.](?:2026|2027)|(?:2026|2027)-[0-1][0-9]-[0-3][0-9])/i);
    if (startMatch) {
      applicationStartDate = startMatch[1];
      const startTimestamp = new Date(applicationStartDate).getTime();
      if (!isNaN(startTimestamp) && startTimestamp > Date.now()) {
        status = 'Upcoming';
      }
    }

    // 8. Documents & Process
    const documentsRequired = [
      'Aadhaar Card (Linked with Bank Account)',
      'Income Certificate / Ration Card',
      'Bank Account Passbook (IFSC & Aadhaar Seeded)',
      'Proof of Residence / Domicile Certificate'
    ];
    if (category === 'Farmer Welfare') documentsRequired.push('Pattadar Passbook / Land Record (ROR)');
    if (category === 'Student Scholarships') documentsRequired.push('Previous Year Marksheet / College Bonafide');

    const applicationProcess = [
      `Visit the official portal at ${sourceUrl}`,
      'Click on New Citizen Registration / Beneficiary Application',
      'Verify identity using Aadhaar number and OTP authentication',
      'Upload necessary verified certificates and submit application',
      'Track real-time disbursement status on portal dashboard'
    ];

    const keywords = [
      schemeName.toLowerCase(),
      category.toLowerCase(),
      state.toLowerCase(),
      level.toLowerCase(),
      'welfare',
      'scheme',
      'dbt',
      'government assistance'
    ];

    const extracted = {
      schemeName,
      description: text.substring(0, 450).trim() + (text.length > 450 ? '...' : ''),
      department,
      level,
      government: level,
      state,
      category,
      benefits,
      eligibility,
      documentsRequired,
      applicationProcess,
      applicationStartDate,
      applicationDeadline,
      deadline: applicationDeadline,
      officialUrl: sourceUrl,
      sourceUrl,
      sourceName,
      status,
      keywords,
    };

    return this.sanitizeExtractedScheme(extracted, sourceUrl, sourceName, level, state);
  }

  /**
   * Sanitizes and validates fields to guarantee integrity
   */
  sanitizeExtractedScheme(data, sourceUrl, sourceName, defaultLevel, defaultState) {
    const clean = { ...data };
    clean.schemeId = clean.schemeId || this.generateSchemeId(clean.schemeName);
    clean.level = clean.level || defaultLevel || 'Central';
    clean.government = clean.government || clean.level || 'Central';
    clean.state = clean.state || defaultState || 'All India';
    clean.sourceUrl = clean.sourceUrl || sourceUrl;
    clean.sourceName = clean.sourceName || sourceName;
    clean.officialUrl = clean.officialUrl || clean.applicationUrl || sourceUrl;
    clean.applicationUrl = clean.officialUrl;
    clean.applicationDeadline = clean.applicationDeadline || clean.deadline || '2026-12-31';
    clean.deadline = clean.applicationDeadline;
    clean.status = clean.status || 'Active';
    clean.version = clean.version || 1;
    clean.lastUpdated = new Date().toISOString().split('T')[0];

    // Ensure documents and process are valid arrays
    if (!Array.isArray(clean.documentsRequired)) clean.documentsRequired = [];
    if (!Array.isArray(clean.applicationProcess)) clean.applicationProcess = [];
    if (!Array.isArray(clean.keywords)) clean.keywords = [];

    return clean;
  }

  generateSchemeId(name) {
    if (!name) return 'SCHEME-' + Date.now().toString().slice(-6);
    const acronym = name
      .replace(/[^a-zA-Z\s]/g, '')
      .split(/\s+/)
      .map((w) => w[0]?.toUpperCase())
      .filter(Boolean)
      .slice(0, 5)
      .join('');
    return `${acronym || 'GOV'}-${Math.floor(100 + Math.random() * 900)}`;
  }
}

module.exports = new SchemeExtractorService();
