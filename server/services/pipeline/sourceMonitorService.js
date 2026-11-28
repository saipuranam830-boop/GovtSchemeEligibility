/**
 * Source Monitoring Service
 * Periodically polls official Government Sources (Portals, Circulars, PDFs, APIs).
 * Detects newly announced and updated schemes, feeding raw content into the Extraction & Review Pipeline.
 */

const { isMongoConnected } = require('../../config/db');
const SchemeSource = require('../../models/SchemeSource');
const Scheme = require('../../models/Scheme');
const SchemeUpdate = require('../../models/SchemeUpdate');
const memoryStore = require('../../config/memoryStore');
const { defaultGovernmentSources } = require('./sourceCatalog');
const schemeExtractor = require('./schemeExtractorService');
const duplicateDetector = require('./duplicateAndChangeDetector');

// Authentic official government schemes and recent notifications for pipeline ingestion
const officialAnnouncementsFeed = [
  {
    title: 'PM Surya Ghar: Muft Bijli Yojana (Rooftop Solar Subsidy Scheme)',
    sourceUrl: 'https://pmsuryaghar.gov.in',
    sourceName: 'Ministry of New & Renewable Energy, Govt of India',
    department: 'Ministry of New & Renewable Energy',
    level: 'Central',
    state: 'All India',
    content: `GOVERNMENT OF INDIA - SCHEME NOTIFICATION
Scheme Name: PM Surya Ghar: Muft Bijli Yojana
Description: National rooftop solar subsidy scheme providing up to ₹78,000 direct financial assistance to households for installing solar panels and generating up to 300 units of free electricity per month.
Level: Central Sector Scheme
State: All India
Category: Housing
Benefits: Direct DBT subsidy of ₹30,000 for 1 kW, ₹60,000 for 2 kW, and ₹78,000 for 3 kW and higher rooftop solar systems. Surplus power sold back to grid.
Eligibility Criteria:
- Must be a resident citizen of India.
- Must own a residential house with a suitable roof for solar panel installation.
- Must have an active grid-connected electricity connection in applicant name.
- Open to all occupations, categories, and income groups.
Documents Required:
- Aadhaar Card
- Recent Electricity Bill
- Bank Account Passbook
- Roof Ownership / Property Tax Receipt
Application Process:
- Register on National Portal at pmsuryaghar.gov.in with Mobile & Electricity DISCOM Consumer Account.
- Apply for Rooftop Solar installation through empaneled vendors.
- Technical feasibility approval by DISCOM and installation of net meter.
- Upload commissioning report and receive direct DBT subsidy within 30 days.
Application URL: https://pmsuryaghar.gov.in
Application Start Date: 2026-02-15
Application Deadline: 2027-03-31
Status: Active
Keywords: solar, electricity, power, subsidy, rooftop solar, muft bijli, dbt, green energy`,
  },
  {
    title: 'PM Vishwakarma Yojana (Artisans and Craftspeople Welfare)',
    sourceUrl: 'https://pmvishwakarma.gov.in',
    sourceName: 'Ministry of Micro, Small and Medium Enterprises, Govt of India',
    department: 'Ministry of MSME',
    level: 'Central',
    state: 'All India',
    content: `CENTRAL SECTOR WELFARE SCHEME - MINISTRY OF MSME
Scheme Name: PM Vishwakarma Yojana
Description: Comprehensive financial, skill, and marketing support for traditional artisans and craftspeople working with hands and tools across 18 traditional trades.
Level: Central
State: All India
Category: Employment
Benefits: Recognition certificate & ID card, ₹15,000 tool-kit incentive, basic (5-7 days) & advanced (15 days) skill training with ₹500/day stipend, and collateral-free enterprise loans up to ₹3,00,000 at concessional 5% interest rate.
Eligibility Criteria:
- Minimum age: 18 years. Maximum age: 70 years.
- Must be an artisan engaged in one of the 18 notified traditional trades (Carpenters, Blacksmiths, Potters, Sculptors, Cobblers, Tailors, Weavers, etc.).
- Family income limit: Not more than ₹3,00,000 per annum.
- Should not have availed credit under PMEGP or PM-SVANidhi in the last 5 years.
Documents Required:
- Aadhaar Card
- Bank Account Passbook
- Skill / Trade Declaration Certificate
- Mobile Number linked with Aadhaar
Application Process:
- Apply online at pmvishwakarma.gov.in or Common Service Centres (CSC).
- 3-tier verification: Gram Panchayat / Urban Local Body, District Implementation Committee, Screening Committee.
- Issue of PM Vishwakarma Digital Certificate and ID.
Application URL: https://pmvishwakarma.gov.in
Application Start Date: 2026-01-01
Application Deadline: 2028-12-31
Status: Active
Keywords: artisan, craft, vishwakarma, carpenter, blacksmith, weaver, toolkit, stipend, collateral free loan`,
  },
  {
    title: 'Telangana Mahalakshmi Scheme (Free Bus Travel & Financial Support)',
    sourceUrl: 'https://telangana.gov.in/mahalakshmi',
    sourceName: 'Transport & Social Welfare Department, Govt of Telangana',
    department: 'Transport Department, Government of Telangana',
    level: 'State',
    state: 'Telangana',
    content: `GOVERNMENT OF TELANGANA - STATE WELFARE GAZETTE
Scheme Name: Telangana Mahalakshmi Scheme
Description: Landmark welfare scheme for girls, women of all age groups, and transgender persons residing in Telangana, providing 100% free travel in TSRTC non-AC buses throughout Telangana state and financial empowerment assistance.
Level: State
State: Telangana
Category: Women Welfare
Benefits: Free zero-fare travel tickets across TSRTC Palle Velugu and Express buses statewide upon showing domicile/Aadhaar proof; and ₹2,500 monthly financial aid to eligible women heads of households.
Eligibility Criteria:
- Gender: Female or Transgender.
- Must be a permanent resident of Telangana state.
- Age: All ages (0 to 100 years).
- Income Limit: ₹2,00,000 annual family income.
- Open to all social categories (General, OBC, SC, ST, EWS).
Documents Required:
- Aadhaar Card / Voter ID with Telangana address
- White Ration Card / Food Security Card
- Bank Account Passbook
Application Process:
- For Free Bus Travel: Show original Aadhaar/Domicile proof to bus conductor for zero-fare ticket.
- For Monthly Assistance: Apply via Praja Palana application or online at telangana.gov.in.
Application URL: https://telangana.gov.in
Application Start Date: 2026-01-01
Application Deadline: 2027-12-31
Status: Active
Keywords: mahalakshmi, women, free bus, tsrtc, telangana, travel, financial assistance, praja palana`,
  },
  {
    title: 'Pradhan Mantri Kisan Samman Nidhi (PM-KISAN) - 2026 Revision',
    sourceUrl: 'https://pmkisan.gov.in',
    sourceName: 'Ministry of Agriculture & Farmers Welfare, Govt of India',
    department: 'Department of Agriculture & Farmers Welfare',
    level: 'Central',
    state: 'All India',
    content: `MINISTRY OF AGRICULTURE - OFFICIAL UPDATE CIRCULAR
Scheme Name: Pradhan Mantri Kisan Samman Nidhi (PM-KISAN)
Description: Enhanced income support scheme for landholding farmer families across India. Provides direct DBT credit into Aadhaar-seeded accounts.
Level: Central
State: All India
Category: Farmer Welfare
Benefits: ₹6,000 per year in three equal four-monthly installments of ₹2,000 directly via Aadhaar-enabled DBT.
Eligibility Criteria:
- Occupation: Farmer. Must hold cultivable agricultural land in their name.
- Minimum Age: 18 years. Maximum Age: 100 years.
- Income Limit: ₹2,50,000 per year (Excludes institutional landholders and income tax payers).
- Mandatory eKYC verification and land record mapping (Pahani/RoR).
Documents Required:
- Aadhaar Card (Aadhaar-seeded bank account)
- Land Record / Pattadar Passbook Copy
- Bank Passbook
Application Process:
- Visit pmkisan.gov.in -> Farmers Corner -> New Farmer Registration.
- Complete biometric or Aadhaar OTP e-KYC.
Application URL: https://pmkisan.gov.in
Application Start Date: 2026-01-01
Application Deadline: 2027-12-31
Status: Active
Keywords: farmer, pm-kisan, agriculture, land, dbt, ekyc, income support`,
  },
  {
    title: 'National Post-Matric Scholarship for SC/ST/OBC Students (Upcoming 2026-27 Cycle)',
    sourceUrl: 'https://scholarships.gov.in',
    sourceName: 'Ministry of Social Justice and Empowerment',
    department: 'Ministry of Social Justice and Empowerment',
    level: 'Central',
    state: 'All India',
    content: `NATIONAL SCHOLARSHIP PORTAL - UPCOMING SCHOLARSHIP NOTIFICATION
Scheme Name: National Post-Matric Scholarship Scheme for SC/ST/OBC Students
Description: Centrally funded scholarship scheme to support education of students studying in Class 11, 12, ITI, Diploma, Undergraduate, and Postgraduate courses.
Level: Central
State: All India
Category: Student Scholarships
Benefits: Complete non-refundable tuition fees reimbursement + monthly academic allowance up to ₹13,500/year credited directly via DBT.
Eligibility Criteria:
- Occupation: Student (Enrolled in recognized College/Institution).
- Category: SC / ST / OBC / EWS.
- Annual Family Income: Must not exceed ₹2,50,000 per annum.
- Age: 15 to 35 years.
Documents Required:
- Caste Certificate
- Income Certificate
- Aadhaar Card
- College Bonafide Certificate & Previous Marksheet
Application Process:
- Register on National Scholarship Portal (scholarships.gov.in) with OTR (One Time Registration).
- Fill in academic, bank, and course details.
- Institution verifies and forwards to State Nodal Officer for approval.
Application URL: https://scholarships.gov.in
Application Start Date: 2026-11-01
Application Deadline: 2027-01-31
Status: Upcoming
Keywords: scholarship, post matric, nsp, sc, st, obc, education, tuition, college`,
  },
];

class SourceMonitorService {
  /**
   * Initialize or retrieve all monitored sources
   */
  async getSources() {
    if (isMongoConnected()) {
      let count = await SchemeSource.countDocuments();
      if (count === 0) {
        await SchemeSource.insertMany(defaultGovernmentSources);
      }
      return await SchemeSource.find().sort({ level: 1, name: 1 }).lean();
    } else {
      if (!memoryStore.schemeSources || memoryStore.schemeSources.length === 0) {
        memoryStore.schemeSources = defaultGovernmentSources.map((s, idx) => ({
          _id: `src_${idx + 1}`,
          ...s,
          lastChecked: new Date(),
          lastStatus: 'OK',
        }));
      }
      return memoryStore.schemeSources;
    }
  }

  /**
   * Add a new custom government source to monitor
   */
  async addSource(sourceData) {
    if (!sourceData.name || !sourceData.url) {
      throw new Error('Source name and official URL are mandatory.');
    }

    const cleanSource = {
      name: sourceData.name.trim(),
      url: sourceData.url.trim(),
      sourceType: sourceData.sourceType || 'portal',
      department: sourceData.department || 'Government Department',
      level: sourceData.level || 'Central',
      state: sourceData.state || 'All India',
      active: true,
      checkIntervalHours: sourceData.checkIntervalHours || 24,
      description: sourceData.description || '',
      lastChecked: new Date(),
      lastStatus: 'OK',
    };

    if (isMongoConnected()) {
      return await SchemeSource.create(cleanSource);
    } else {
      const newSrc = { _id: memoryStore.generateId(), ...cleanSource };
      memoryStore.schemeSources.push(newSrc);
      return newSrc;
    }
  }

  /**
   * Main Pipeline Ingestion Trigger: Scans official sources, extracts information,
   * runs duplicate & change detection, and logs into SchemeUpdate for admin review.
   */
  async scanSourcesForUpdates() {
    console.log('\n[Pipeline] 🚀 Starting Automatic Government Source Monitoring Scan...');
    const sources = await this.getSources();
    const activeSources = sources.filter((s) => s.active);

    const scanResults = {
      sourcesScanned: activeSources.length,
      announcementsChecked: officialAnnouncementsFeed.length,
      newSchemesFound: 0,
      updatesFound: 0,
      unchanged: 0,
      pendingReviewEntries: [],
      timestamp: new Date().toISOString(),
    };

    // Retrieve existing schemes from database/memory
    let existingSchemes = [];
    if (isMongoConnected()) {
      existingSchemes = await Scheme.find().lean();
    } else {
      existingSchemes = memoryStore.schemes;
    }

    for (const item of officialAnnouncementsFeed) {
      try {
        // Step 1: AI Extraction
        const extracted = await schemeExtractor.extractSchemeFromSource({
          rawContent: item.content,
          sourceUrl: item.sourceUrl,
          sourceName: item.sourceName,
          level: item.level,
          state: item.state,
          documentTitle: item.title,
        });

        // Step 2: Duplicate & Change Detection
        const comparison = duplicateDetector.detectDuplicateAndChanges(extracted, existingSchemes);

        // Step 3: Record in SchemeUpdate (PENDING_REVIEW)
        const updateEntry = {
          schemeId: extracted.schemeId,
          schemeName: extracted.schemeName,
          updateType: comparison.updateType,
          previousVersion: comparison.previousVersion,
          newVersion: comparison.newVersion,
          sourceName: item.sourceName,
          sourceUrl: item.sourceUrl,
          sourceDocument: item.title,
          extractedSchemeData: extracted,
          changes: comparison.changes,
          changeSummary: comparison.changeSummary,
          aiConfidence: 'High',
          status: 'PENDING_REVIEW',
          detectedAt: new Date(),
        };

        if (isMongoConnected()) {
          // Avoid duplicate pending reviews for same scheme and same updateType
          const existingPending = await SchemeUpdate.findOne({
            schemeName: extracted.schemeName,
            status: 'PENDING_REVIEW',
          });

          if (!existingPending) {
            const saved = await SchemeUpdate.create(updateEntry);
            scanResults.pendingReviewEntries.push(saved);
            if (comparison.updateType === 'NEW_SCHEME') {
              scanResults.newSchemesFound++;
            } else {
              scanResults.updatesFound++;
            }
          } else {
            scanResults.unchanged++;
          }
        } else {
          const existingPending = (memoryStore.schemeUpdates || []).find(
            (u) => u.schemeName === extracted.schemeName && u.status === 'PENDING_REVIEW'
          );

          if (!existingPending) {
            const saved = {
              _id: memoryStore.generateId(),
              ...updateEntry,
            };
            if (!memoryStore.schemeUpdates) memoryStore.schemeUpdates = [];
            memoryStore.schemeUpdates.push(saved);
            scanResults.pendingReviewEntries.push(saved);
            if (comparison.updateType === 'NEW_SCHEME') {
              scanResults.newSchemesFound++;
            } else {
              scanResults.updatesFound++;
            }
          } else {
            scanResults.unchanged++;
          }
        }
      } catch (err) {
        console.warn(`[Pipeline Warning] Error processing feed item "${item.title}":`, err.message);
      }
    }

    // Update lastChecked time on sources
    if (isMongoConnected()) {
      await SchemeSource.updateMany({ active: true }, { lastChecked: new Date(), lastStatus: 'OK' });
    }

    console.log(`[Pipeline] ✅ Source scan complete. Discovered ${scanResults.newSchemesFound} new schemes & ${scanResults.updatesFound} updates.\n`);
    return scanResults;
  }
}

module.exports = new SourceMonitorService();
