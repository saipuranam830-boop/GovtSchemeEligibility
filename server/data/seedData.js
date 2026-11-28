/**
 * Official Government Welfare Schemes Dataset for SchemeSaathi AI
 * Primary Knowledge Base for RAG & Deterministic Agent Verification
 */

const initialSchemes = [
  {
    schemeId: "PM-KISAN-001",
    schemeName: "Pradhan Mantri Kisan Samman Nidhi (PM-KISAN)",
    description: "Central sector welfare scheme providing income support of ₹6,000 per year in three equal installments of ₹2,000 directly into the bank accounts of all landholding farmer families across India.",
    government: "Central",
    state: "All India",
    category: "Farmer Welfare",
    benefits: "₹6,000 per year paid in 3 equal four-monthly installments of ₹2,000 via Direct Benefit Transfer (DBT).",
    eligibility: {
      ageMin: 18,
      ageMax: 100,
      gender: "All",
      occupation: "Farmer",
      incomeLimit: 250000,
      categoryRequirement: "All",
      landRequirement: "Must own cultivable agricultural land in their name. Institutional landholders and high-income tax payers are excluded.",
      summary: "All landholding farmer families with cultivable landholding in their names. Excludes serving/retired government officers and income tax payers."
    },
    documentsRequired: [
      "Aadhaar Card (Mandatory & linked with bank)",
      "Land Ownership Document (Pahani / RoR / Land Record Copy)",
      "Active Bank Account Passbook (Aadhaar Seeded)",
      "Citizenship / Identity Proof"
    ],
    applicationProcess: [
      "Visit the official PM-KISAN portal (pmkisan.gov.in) or nearest CSC / Meeseva Centre.",
      "Click on 'Farmers Corner' and select 'New Farmer Registration'.",
      "Enter Aadhaar Number, select State, and verify with Mobile OTP.",
      "Fill in personal, land ownership details (Khata/Khasra/Survey No.), and bank IFSC.",
      "Upload land record documents and submit.",
      "Track status using Aadhaar number in 'Beneficiary Status' menu."
    ],
    applicationUrl: "https://pmkisan.gov.in",
    deadline: "2026-12-31",
    status: "Active",
    sourceUrl: "https://pmkisan.gov.in",
    sourceName: "Ministry of Agriculture & Farmers Welfare, Govt of India",
    lastUpdated: "2026-03-01",
    keywords: ["farmer", "kisan", "agriculture", "land", "dbt", "pm-kisan", "income support", "telangana", "cropland"]
  },
  {
    schemeId: "PMFBY-002",
    schemeName: "Pradhan Mantri Fasal Bima Yojana (PMFBY)",
    description: "Comprehensive crop insurance scheme protecting farmers against financial loss caused by unforeseen weather events, pests, natural calamities, and post-harvest damages.",
    government: "Central",
    state: "All India",
    category: "Agriculture",
    benefits: "Comprehensive risk insurance for crops with very low farmer premium (1.5% for Rabi, 2% for Kharif, 5% for commercial/horticultural crops). Balance premium subsidized by Govt.",
    eligibility: {
      ageMin: 18,
      ageMax: 85,
      gender: "All",
      occupation: "Farmer",
      incomeLimit: 500000,
      categoryRequirement: "All",
      landRequirement: "Must be growing notified crops in notified areas as owner farmer or tenant/sharecropper.",
      summary: "All farmers including sharecroppers and tenant farmers growing notified crops in notified areas."
    },
    documentsRequired: [
      "Aadhaar Card",
      "Land Possession Certificate / Land Record (ROR) / Sowing Certificate",
      "Bank Account details",
      "Crop Sowing declaration / Tenant agreement (if applicable)"
    ],
    applicationProcess: [
      "Visit pmfby.gov.in or apply through bank branch / Common Service Centre (CSC).",
      "Select Kharif or Rabi season and designated notified crop.",
      "Submit land record details and sowing certificate within cut-off dates.",
      "Pay the nominal farmer premium and collect insurance receipt."
    ],
    applicationUrl: "https://pmfby.gov.in",
    deadline: "2026-07-31",
    status: "Active",
    sourceUrl: "https://pmfby.gov.in",
    sourceName: "Ministry of Agriculture & Farmers Welfare",
    lastUpdated: "2026-02-15",
    keywords: ["crop insurance", "fasal bima", "farmer", "drought", "flood", "agriculture", "pmfby"]
  },
  {
    schemeId: "TEL-RYTHU-003",
    schemeName: "Telangana Rythu Bharosa / Rythu Bandhu Scheme",
    description: "Flagship Telangana state government agricultural investment support initiative providing direct financial assistance per acre per season to farmers for purchase of seeds, fertilizers, and farm inputs.",
    government: "State",
    state: "Telangana",
    category: "Farmer Welfare",
    benefits: "Direct financial assistance of ₹7,500 per acre per season (total ₹15,000 per acre per year) directly credited to farmer bank accounts.",
    eligibility: {
      ageMin: 18,
      ageMax: 100,
      gender: "All",
      occupation: "Farmer",
      incomeLimit: 1000000,
      categoryRequirement: "All",
      landRequirement: "Must own agricultural land in Telangana recorded in the Dharani land portal / Pattadar Passbook.",
      summary: "Resident farmers of Telangana holding valid Pattadar Passbooks / Dharani records."
    },
    documentsRequired: [
      "Pattadar Passbook / Dharani Land Record Copy",
      "Aadhaar Card",
      "Telangana Resident Proof",
      "Bank Passbook linked to Aadhaar"
    ],
    applicationProcess: [
      "Farmers enrolled in Dharani portal receive auto-credits.",
      "New patta holders must submit Pattadar passbook copy and Aadhaar to the local Agriculture Extension Officer (AEO) or Rythu Vedika.",
      "Verification by Mandal Agriculture Officer.",
      "Funds disbursed directly via Treasury DBT."
    ],
    applicationUrl: "https://rythubandhu.telangana.gov.in",
    deadline: "2026-11-30",
    status: "Active",
    sourceUrl: "https://rythubandhu.telangana.gov.in",
    sourceName: "Agriculture Department, Government of Telangana",
    lastUpdated: "2026-01-10",
    keywords: ["telangana", "rythu bandhu", "rythu bharosa", "farmer", "agriculture", "pattadar", "acres", "dharani"]
  },
  {
    schemeId: "AYUSH-PMJAY-004",
    schemeName: "Ayushman Bharat - Pradhan Mantri Jan Arogya Yojana (AB-PMJAY)",
    description: "The world's largest government-funded health assurance scheme providing a health cover of ₹5 Lakh per family per year for secondary and tertiary care hospitalization across India.",
    government: "Central",
    state: "All India",
    category: "Healthcare",
    benefits: "Cashless and paperless access to healthcare services up to ₹5,00,000 per family per year at empaneled public and private hospitals nationwide.",
    eligibility: {
      ageMin: 0,
      ageMax: 100,
      gender: "All",
      occupation: "All",
      incomeLimit: 250000,
      categoryRequirement: "All",
      landRequirement: "None / Deprived households based on SECC 2011 criteria or National Food Security Act (NFSA) / Ration Card holders.",
      summary: "Families identified through SECC 2011 database, BPL card holders, Antyodaya Anna Yojana beneficiaries, and eligible low-income citizens."
    },
    documentsRequired: [
      "Aadhaar Card",
      "Ration Card / Food Security Card / Family ID",
      "Income Certificate (if SECC not mapped)",
      "Mobile number"
    ],
    applicationProcess: [
      "Check eligibility at pmjay.gov.in or call 14555.",
      "Visit any empaneled hospital (Ayushman Mitra desk) or CSC centre.",
      "Undergo e-KYC verification using Aadhaar biometric/OTP.",
      "Receive instant digital Ayushman Card (Golden Card)."
    ],
    applicationUrl: "https://pmjay.gov.in",
    deadline: "2026-12-31",
    status: "Active",
    sourceUrl: "https://pmjay.gov.in",
    sourceName: "National Health Authority (NHA), Govt of India",
    lastUpdated: "2026-03-01",
    keywords: ["health", "hospital", "cashless", "ayushman", "pmjay", "5 lakh", "medical", "treatment"]
  },
  {
    schemeId: "NSP-POSTMATRIC-005",
    schemeName: "Post-Matric Scholarship Scheme for SC/ST/OBC Students",
    description: "Centrally sponsored scholarship scheme to provide financial assistance to meritorious and underprivileged students pursuing higher education after Class 10th.",
    government: "Central",
    state: "All India",
    category: "Student Scholarships",
    benefits: "Full reimbursement of non-refundable tuition fees, compulsory charges, plus monthly maintenance allowance up to ₹1,200/month for hostellers and ₹550/month for day scholars.",
    eligibility: {
      ageMin: 15,
      ageMax: 35,
      gender: "All",
      occupation: "Student",
      incomeLimit: 250000,
      categoryRequirement: "SC/ST/OBC/EWS",
      landRequirement: "None",
      summary: "Students studying in Class 11, 12, ITI, Diploma, Degree, PG, or Professional courses belonging to SC/ST/OBC with family income ≤ ₹2.5 Lakh/annum."
    },
    documentsRequired: [
      "Aadhaar Card",
      "Caste / Community Certificate",
      "Annual Income Certificate issued by competent authority (Tahsildar/MRO)",
      "Previous Year Marksheet / Academic Records",
      "College Admission Fee Receipt & Bonafide Certificate",
      "Student Bank Passbook"
    ],
    applicationProcess: [
      "Register on the National Scholarship Portal (scholarships.gov.in).",
      "Select 'Post Matric Scholarship' under Ministry of Social Justice / Tribal Affairs.",
      "Fill in academic details, institutional roll number, and caste/income info.",
      "Upload verified documents and submit for Institute Level Verification.",
      "District/State officer verifies and dispatches scholarship directly through PFMS/DBT."
    ],
    applicationUrl: "https://scholarships.gov.in",
    deadline: "2026-10-31",
    status: "Active",
    sourceUrl: "https://scholarships.gov.in",
    sourceName: "Ministry of Social Justice & Empowerment, Govt of India",
    lastUpdated: "2026-02-20",
    keywords: ["scholarship", "student", "education", "college", "degree", "post matric", "sc", "st", "obc", "tuition fees"]
  },
  {
    schemeId: "PMAY-G-006",
    schemeName: "Pradhan Mantri Awas Yojana - Gramin (PMAY-G)",
    description: "Government mission to provide financial assistance for the construction of pucca houses with basic amenities to all houseless and those living in kutcha/dilapidated houses in rural India.",
    government: "Central",
    state: "All India",
    category: "Housing",
    benefits: "Financial grant of ₹1,20,000 in plain areas and ₹1,30,000 in hilly/difficult areas for house construction, plus ₹12,000 for toilet under SBM, and 90 days of unskilled wage labor under MGNREGS (approx ₹25,000).",
    eligibility: {
      ageMin: 18,
      ageMax: 100,
      gender: "All",
      occupation: "All",
      incomeLimit: 200000,
      categoryRequirement: "All",
      landRequirement: "Must not possess a pucca house in their name anywhere in India.",
      summary: "Houseless rural families and households living in zero, one, or two-room houses with kutcha wall and kutcha roof as per SECC / Awaas+ list."
    },
    documentsRequired: [
      "Aadhaar Card of all family members",
      "Bank Account details",
      "MGNREGA Job Card Number",
      "Swachh Bharat Mission (SBM) registration number",
      "Land / Site document for house construction"
    ],
    applicationProcess: [
      "Gram Sabha identifies and verifies beneficiary lists through Awaas+ survey.",
      "Registration done through Block Development Officer (BDO) / Gram Panchayat.",
      "Geo-tagging of existing kutcha site and foundation level construction.",
      "Funds transferred directly in installments linked to construction stages via DBT."
    ],
    applicationUrl: "https://pmayg.nic.in",
    deadline: "2026-12-31",
    status: "Active",
    sourceUrl: "https://pmayg.nic.in",
    sourceName: "Ministry of Rural Development, Govt of India",
    lastUpdated: "2026-01-15",
    keywords: ["housing", "house", "pucca", "rural", "pmay", "awas", "gramin", "construction", "shelter"]
  },
  {
    schemeId: "MUDRA-007",
    schemeName: "Pradhan Mantri MUDRA Yojana (PMMY) - Shishu & Kishore",
    description: "Financial initiative enabling micro-enterprises and small business owners, especially women and rural entrepreneurs, to obtain collateral-free loans up to ₹10 Lakhs at affordable interest rates.",
    government: "Central",
    state: "All India",
    category: "Financial Assistance",
    benefits: "Collateral-free business loans: Shishu (up to ₹50,000), Kishore (₹50,001 to ₹5,00,000), and Tarun (₹5,00,001 to ₹10,00,000) with low interest and MUDRA debit card.",
    eligibility: {
      ageMin: 18,
      ageMax: 65,
      gender: "All",
      occupation: "Self-Employed / Business / Entrepreneur / Artisan",
      incomeLimit: 1000000,
      categoryRequirement: "All",
      landRequirement: "None",
      summary: "Any Indian citizen with a business plan for a non-farm sector income-generating activity like manufacturing, processing, trading, or service sector."
    },
    documentsRequired: [
      "Identity Proof (Aadhaar / Voter ID / PAN)",
      "Residence Proof (Electricity Bill / Ration Card)",
      "Business Enterprise Registration / License (Udyam Registration)",
      "Business Plan / Project Report for machinery and working capital",
      "Bank Statement for last 6 months"
    ],
    applicationProcess: [
      "Prepare business proposal and apply via udyamimitra.in portal or visit any Commercial Bank/RRB/MFI.",
      "Submit standard MUDRA application form with identity and business documents.",
      "Bank evaluates credit proposal without demanding collateral security.",
      "Sanction letter issued and loan credited to account with MUDRA card."
    ],
    applicationUrl: "https://www.mudra.org.in",
    deadline: "2026-12-31",
    status: "Active",
    sourceUrl: "https://www.mudra.org.in",
    sourceName: "Department of Financial Services, Ministry of Finance",
    lastUpdated: "2026-02-10",
    keywords: ["loan", "business", "entrepreneur", "mudra", "shishu", "women entrepreneur", "startup", "credit", "self employed"]
  },
  {
    schemeId: "TEL-MAHALAKSHMI-008",
    schemeName: "Telangana Maha Lakshmi Scheme for Women",
    description: "State empowerment program providing free bus travel for girls and women of all ages, subsidized LPG gas cylinders at ₹500, and monthly financial support to women heads of families.",
    government: "State",
    state: "Telangana",
    category: "Women Welfare",
    benefits: "1. 100% Free bus travel in TSRTC Palle Velugu & Express buses within Telangana.\n2. Domestic LPG gas cylinder subsidy (Cylinder at ₹500).\n3. ₹2,500 per month financial assistance to women head of households.",
    eligibility: {
      ageMin: 18,
      ageMax: 100,
      gender: "Female",
      occupation: "All",
      incomeLimit: 200000,
      categoryRequirement: "All",
      landRequirement: "None",
      summary: "Resident women of Telangana state holding valid White Food Security / BPL Ration Card."
    },
    documentsRequired: [
      "Aadhaar Card of applicant woman",
      "Telangana Resident Proof",
      "Telangana White Ration Card / Food Security Card",
      "Active Gas Connection Book / Passbook",
      "Bank Account details linked with Aadhaar"
    ],
    applicationProcess: [
      "Free bus travel: Show original Aadhaar or Voter ID proof to conductor on board.",
      "Gas Subsidy & Monthly aid: Fill Praja Palana application form at Ward/Gram Sabha.",
      "Submit along with White Ration Card and Gas Connection copy.",
      "Verification by Mandal Revenue / Municipal staff."
    ],
    applicationUrl: "https://telangana.gov.in",
    deadline: "2026-12-31",
    status: "Active",
    sourceUrl: "https://telangana.gov.in",
    sourceName: "Women & Child Welfare Department, Govt of Telangana",
    lastUpdated: "2026-03-01",
    keywords: ["women", "telangana", "free bus", "gas subsidy", "500 cylinder", "mahalakshmi", "praja palana", "female"]
  },
  {
    schemeId: "IGNOAPS-009",
    schemeName: "Indira Gandhi National Old Age Pension Scheme (IGNOAPS)",
    description: "National social assistance program providing non-contributory monthly pension to senior citizens living below the poverty line.",
    government: "Central",
    state: "All India",
    category: "Pension",
    benefits: "Monthly cash pension of ₹1,000 to ₹3,000 (Central contribution + State top-up, up to ₹2,016/month in states like Telangana Aasara) directly transferred to bank account.",
    eligibility: {
      ageMin: 60,
      ageMax: 100,
      gender: "All",
      occupation: "All",
      incomeLimit: 150000,
      categoryRequirement: "All",
      landRequirement: "None",
      summary: "Indian citizens aged 60 years or above belonging to a household living below the poverty line (BPL)."
    },
    documentsRequired: [
      "Age Proof / Birth Certificate / Aadhaar / Voter ID (must indicate age ≥ 60 years)",
      "BPL Card / Food Security Ration Card",
      "Income Certificate issued by Tahsildar/Revenue Authority",
      "Bank Account Passbook (Single Account)"
    ],
    applicationProcess: [
      "Apply through Gram Panchayat / Municipal Office / Meeseva / CSC portal.",
      "Submit prescribed application form with age and BPL proofs.",
      "Field verification conducted by Village Revenue Officer (VRO).",
      "Sanction order issued by District Collectorate and monthly pension credited."
    ],
    applicationUrl: "https://nsap.nic.in",
    deadline: "2026-12-31",
    status: "Active",
    sourceUrl: "https://nsap.nic.in",
    sourceName: "Ministry of Rural Development, Govt of India",
    lastUpdated: "2026-01-20",
    keywords: ["pension", "senior citizen", "old age", "elderly", "60 years", "ignoaps", "aasara", "bpl", "social security"]
  },
  {
    schemeId: "SSY-010",
    schemeName: "Sukanya Samriddhi Yojana (SSY)",
    description: "High-interest government-backed small deposit savings scheme targeted at parents of girl children to build a fund for her future higher education and marriage expenses.",
    government: "Central",
    state: "All India",
    category: "Women Welfare",
    benefits: "Guaranteed sovereign return with high interest rate (currently 8.2% p.a. compounded yearly), triple tax exemption (EEE under Section 80C), minimum deposit just ₹250/year.",
    eligibility: {
      ageMin: 0,
      ageMax: 10,
      gender: "Female",
      occupation: "Student / Child",
      incomeLimit: 2000000,
      categoryRequirement: "All",
      landRequirement: "None",
      summary: "Can be opened by parent or legal guardian in the name of a girl child from her birth till she attains 10 years of age (max 2 girls per family)."
    },
    documentsRequired: [
      "Birth Certificate of the girl child",
      "Identity and Residence proof of parent/guardian (Aadhaar / PAN)",
      "Passport size photographs",
      "Medical certificate in case of twin/triplet girl children"
    ],
    applicationProcess: [
      "Visit any Post Office branch or authorized Commercial Bank (SBI, PNB, Canara, etc.).",
      "Fill the SSY Account Opening Form (Form-1).",
      "Attach girl child birth certificate and parent KYC documents.",
      "Deposit initial minimum amount of ₹250 and receive SSY Passbook."
    ],
    applicationUrl: "https://www.indiapost.gov.in",
    deadline: "2026-12-31",
    status: "Active",
    sourceUrl: "https://www.indiapost.gov.in",
    sourceName: "National Savings Institute, Ministry of Finance",
    lastUpdated: "2026-02-01",
    keywords: ["girl child", "daughter", "sukanya", "savings", "education fund", "women", "post office", "8.2% interest"]
  },
  {
    schemeId: "SVANIDHI-011",
    schemeName: "PM Street Vendor's AtmaNirbhar Nidhi (PM SVANidhi)",
    description: "Special micro-credit facility providing affordable working capital loans to street vendors and hawkers to resume their livelihoods without collateral.",
    government: "Central",
    state: "All India",
    category: "Employment",
    benefits: "Initial working capital loan up to ₹10,000 (1st tranche), ₹20,000 (2nd tranche), and ₹50,000 (3rd tranche) on timely repayment, with 7% interest subsidy and cashback on digital transactions up to ₹1,200/year.",
    eligibility: {
      ageMin: 18,
      ageMax: 70,
      gender: "All",
      occupation: "Street Vendor / Hawker / Small Trader",
      incomeLimit: 300000,
      categoryRequirement: "All",
      landRequirement: "None",
      summary: "Street vendors/hawkers vending in urban areas possessing Certificate of Vending / Identity Card issued by Urban Local Bodies (ULBs)."
    },
    documentsRequired: [
      "Aadhaar Card",
      "Vending Certificate / Identity Card / Letter of Recommendation from ULB/Town Vending Committee",
      "Bank Account details linked with mobile",
      "UPI ID / QR Code for digital transactions"
    ],
    applicationProcess: [
      "Apply online on pmsvanidhi.mohua.gov.in or through CSC / ULB office.",
      "Enter mobile number and Aadhaar e-KYC.",
      "Select Lending Institution (Bank/NBFC).",
      "Verification by Town Vending Committee.",
      "Loan disbursed directly into bank account within 15 days."
    ],
    applicationUrl: "https://pmsvanidhi.mohua.gov.in",
    deadline: "2026-12-31",
    status: "Active",
    sourceUrl: "https://pmsvanidhi.mohua.gov.in",
    sourceName: "Ministry of Housing and Urban Affairs (MoHUA)",
    lastUpdated: "2026-01-25",
    keywords: ["street vendor", "hawker", "loan", "svanidhi", "working capital", "urban", "self employed", "cashback"]
  },
  {
    schemeId: "PMSYM-012",
    schemeName: "Pradhan Mantri Shram Yogi Maan-dhan (PM-SYM)",
    description: "Voluntary and contributory pension scheme for unorganized workers like rickshaw pullers, domestic workers, agricultural laborers, construction workers, and cobblers.",
    government: "Central",
    state: "All India",
    category: "Pension",
    benefits: "Assured monthly pension of ₹3,000 per month after attaining 60 years of age. 50% matching contribution deposited monthly by the Central Government.",
    eligibility: {
      ageMin: 18,
      ageMax: 40,
      gender: "All",
      occupation: "Unorganised Worker / Labourer / Driver / Construction Worker",
      incomeLimit: 180000,
      categoryRequirement: "All",
      landRequirement: "None",
      summary: "Unorganised workers aged 18 to 40 years with monthly income ≤ ₹15,000. Must not be covered under EPFO/ESIC/NPS and not an income tax payer."
    },
    documentsRequired: [
      "Aadhaar Card",
      "Savings Bank Account / Jan Dhan Account with auto-debit facility",
      "Mobile Number"
    ],
    applicationProcess: [
      "Visit nearest Common Service Centre (CSC) with Aadhaar and bank passbook.",
      "Monthly contribution (₹55 to ₹200 depending on entry age) calculated.",
      "Initial installment paid in cash at CSC; subsequent deductions via auto-debit.",
      "Unique Shram Yogi Pension Card issued instantly."
    ],
    applicationUrl: "https://maandhan.in",
    deadline: "2026-12-31",
    status: "Active",
    sourceUrl: "https://maandhan.in",
    sourceName: "Ministry of Labour & Employment, Govt of India",
    lastUpdated: "2026-02-15",
    keywords: ["labour", "pension", "unorganised worker", "shram yogi", "construction worker", "driver", "3000 pension"]
  }
];

const initialKnowledgeChunks = [
  {
    chunkId: "RAG-PMKISAN-DOC-01",
    schemeId: "PM-KISAN-001",
    title: "PM-KISAN Operational Guidelines & Eligibility Criteria",
    content: "Under the PM-KISAN Scheme, financial assistance of ₹6,000/- per annum is provided to all landholding farmer families across the country, subject to certain exclusion criteria relating to higher income brackets. The amount is directly credited to beneficiary bank accounts in three 4-monthly installments of ₹2,000/- each. Eligible farmers must hold cultivable agricultural land registered in land revenue records in their own names. Institutional landholders, former and present holders of constitutional posts, ministers, MPs, MLAs, municipal chairpersons, serving or retired government employees, doctors, engineers, lawyers, chartered accountants, and individuals who paid income tax in the last assessment year are excluded.",
    sourceName: "Ministry of Agriculture & Farmers Welfare, Operational Guidelines 2024-2026",
    sourceUrl: "https://pmkisan.gov.in/Documents/OperationalGuidelines.pdf",
    tags: ["PM-KISAN", "Farmer", "Land", "Exclusions", "Income Limit", "Aadhaar"]
  },
  {
    chunkId: "RAG-RYTHU-DOC-02",
    schemeId: "TEL-RYTHU-003",
    title: "Telangana Rythu Bharosa / Rythu Bandhu Direct Investment Scheme",
    content: "Rythu Bharosa / Rythu Bandhu is an Agriculture Investment Support Scheme implemented by the Government of Telangana to support farmers in procuring quality seeds, fertilizers, pesticides, and meeting field preparation expenses. The assistance is provided at ₹7,500/- per acre per season for two crop seasons (Kharif and Rabi), totaling ₹15,000/- per acre per year. Every farmer possessing agricultural land registered in the Dharani land registry or possessing a computerized Pattadar Passbook issued by the Revenue Department of Telangana is eligible. Tenant farmers and leased lands are verified through designated local committees.",
    sourceName: "Telangana Agriculture Department G.O. Ms. No. 28",
    sourceUrl: "https://rythubandhu.telangana.gov.in",
    tags: ["Rythu Bandhu", "Rythu Bharosa", "Telangana", "Acre", "Pattadar", "Dharani", "Pahani"]
  },
  {
    chunkId: "RAG-PMJAY-DOC-03",
    schemeId: "AYUSH-PMJAY-004",
    title: "Ayushman Bharat National Health Protection Scheme Scope & Hospital Coverage",
    content: "Ayushman Bharat PM-JAY provides health assurance cover of up to ₹5 Lakhs per family per year for secondary and tertiary care hospitalization across more than 27,000 empaneled hospitals across India. There is no cap on family size or age of members. Pre-existing conditions are covered from day one. Services include pre- and post-hospitalization expenses, diagnostics, medicines, surgeries, ICU care, and food during admission. Beneficiaries only require an Ayushman Golden Card generated via Aadhaar biometric authentication at empaneled hospitals or Ayushman Aarogya Mandirs.",
    sourceName: "National Health Authority PM-JAY Information Portal",
    sourceUrl: "https://pmjay.gov.in",
    tags: ["Ayushman Bharat", "PM-JAY", "Health Cover", "5 Lakh", "Hospitalization", "Cashless"]
  },
  {
    chunkId: "RAG-NSP-DOC-04",
    schemeId: "NSP-POSTMATRIC-005",
    title: "National Scholarship Portal - Post Matric Scholarship Guidelines",
    content: "The Post-Matric Scholarship Scheme for SC/ST/OBC students is designed to reduce dropout rates at higher educational levels. It is applicable to students enrolled in recognized higher secondary schools, colleges, universities, and professional institutions (Engineering, Medical, Law, Management). Total parental/family annual income from all sources must not exceed ₹2,50,000/- per annum. The scheme covers 100% compulsory tuition fees directly to institutions, and maintenance allowance directly to the student's Aadhaar-linked bank account through the Public Financial Management System (PFMS).",
    sourceName: "Ministry of Social Justice & Empowerment, Govt of India",
    sourceUrl: "https://scholarships.gov.in",
    tags: ["Post Matric", "Scholarship", "SC", "ST", "OBC", "College", "Tuition Fee", "Student"]
  },
  {
    chunkId: "RAG-MAHALAKSHMI-DOC-05",
    schemeId: "TEL-MAHALAKSHMI-008",
    title: "Telangana Maha Lakshmi Welfare Guarantee For Women",
    content: "The Maha Lakshmi scheme provides comprehensive socio-economic security for resident women in Telangana. Pillar 1: Free travel in TSRTC non-AC buses within Telangana state limits upon presenting any government photo ID proving Telangana domicile. Pillar 2: Subsidized domestic LPG refills at ₹500 per cylinder for white ration card holders with active gas connections. Pillar 3: Monthly financial assistance of ₹2,500 credited to the female head of eligible low-income families identified through Praja Palana applications.",
    sourceName: "Government of Telangana - Praja Palana Directives",
    sourceUrl: "https://telangana.gov.in",
    tags: ["Maha Lakshmi", "Telangana", "Women", "Free Bus", "LPG 500", "Praja Palana"]
  },
  {
    chunkId: "RAG-MUDRA-DOC-06",
    schemeId: "MUDRA-007",
    title: "Pradhan Mantri MUDRA Yojana Micro-Enterprise Loan Norms",
    content: "PMMY provides credit up to ₹10 Lakhs to non-corporate, non-farm small/micro enterprises. Loans are given by Commercial Banks, RRBs, Small Finance Banks, MFIs, and NBFCs. Three products are offered: Shishu (covering loans up to ₹50,000), Kishore (loans above ₹50,000 and up to ₹5 Lakh), and Tarun (loans above ₹5 Lakh and up to ₹10 Lakh). No collateral security or third-party guarantee is required. Borrowers receive a MUDRA Card which is an RuPay debit card allowing flexible withdrawal of working capital.",
    sourceName: "MUDRA Bank Operational Handbook 2024",
    sourceUrl: "https://www.mudra.org.in",
    tags: ["MUDRA", "Loan", "Business", "Shishu", "Kishore", "Entrepreneur", "Collateral-free"]
  }
];

module.exports = { initialSchemes, initialKnowledgeChunks };
