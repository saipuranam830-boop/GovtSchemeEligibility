# GovtSchemeEligibility
## Government Welfare Scheme Eligibility Assistant (GovtSchemeEligibility)

An **Agentic AI + RAG-Powered Government Welfare Scheme Eligibility Assistant** designed for Indian citizens (farmers, students, women beneficiaries, rural citizens, and senior citizens) to discover welfare schemes, verify deterministic eligibility, audit supporting documents, receive step-by-step application guidance, and monitor deadlines.

---

## 🏛️ Research Concept & Architecture

```
Citizen Query
      │
      ▼
┌─────────────────────────────────┐
│     Citizen Profile Agent       │ (Extracts structured age, occupation, income, land, state)
└────────────────┬────────────────┘
                 │
                 ▼
┌─────────────────────────────────┐
│   Scheme Retrieval & RAG Layer  │ (Semantic chunk search + Official Gazette / Portal rules)
└────────────────┬────────────────┘
                 │
                 ▼
┌─────────────────────────────────┐
│        Eligibility Agent        │ (Deterministic rule matching: Age, Income limits, Land)
└────────────────┬────────────────┘
                 │
                 ▼
┌─────────────────────────────────┐
│   Document Verification Agent   │ (OCR metadata extraction & Profile discrepancy detection)
└────────────────┬────────────────┘
                 │
                 ▼
┌─────────────────────────────────┐
│      Recommendation Agent       │ (Benefit ranking, confidence scoring & explainability)
└────────────────┬────────────────┘
                 │
                 ▼
┌─────────────────────────────────┐
│    Deadline Monitoring Agent    │ (Application timeline tracking & urgent cut-off alerts)
└────────────────┬────────────────┘
                 │
                 ▼
┌─────────────────────────────────┐
│       LLM Reasoning Layer       │ (Multilingual synthesis in Telugu, Hindi & English)
└────────────────┬────────────────┘
                 │
                 ▼
  🎯 Personalized Scheme Guidance
```

---

## 🚀 Key Features

1. **Deterministic Multi-Agent Coordination**:
   - **Citizen Profile Agent**: Extracts parameters (`age`, `occupation`, `state`, `annualIncome`, `landAcres`, `category`).
   - **Scheme Retrieval Agent & RAG**: Semantic similarity matching with official government documents.
   - **Eligibility Agent**: Evaluates rule-based constraints (ceiling incomes, state jurisdictions, land requirements).
   - **Document Verification Agent**: Audits uploaded Aadhaar, Income Certificate, and Land Records for discrepancies.
   - **Recommendation Agent**: Ranks and synthesizes personalized justifications.
   - **Deadline Monitoring Agent**: Flags impending cut-off dates and urgent windows.

2. **Multilingual Support (Telugu, Hindi, English)**:
   - Dynamic instantaneous native UI translation.
   - Voice assistant with Speech-to-Text (Microphone) and Text-to-Speech (Speaker) for rural citizens.

3. **Citizen Document Locker**:
   - Upload PDF/Images for Aadhaar, Income Certificate, Caste Certificate, and Land Records (Pahani / Dharani).
   - Automated discrepancy auditing with warning flags.

4. **Application Progress & Guidance Tracker**:
   - 7-Phase interactive walkthrough from document prep to DBT disbursement.
   - Bookmark schemes and update application lifecycle (`Not Started` → `Under Review` → `Sanctioned`).

5. **Presentation-Ready Demo Personas**:
   - 🌾 **Farmer (Telangana)**: 2 Acres Land, ₹90,000 Income (PM-KISAN, Rythu Bandhu, PMFBY).
   - 🎓 **Student (Scholarship)**: OBC/SC Category, Class 12+/Degree (NSP Post-Matric).
   - 👴 **Senior Citizen**: 67 Years (IGNOAPS Pension, Ayushman Bharat).
   - 👩 **Woman Entrepreneur**: Small Business Owner (Telangana Maha Lakshmi, PMMY Mudra).
   - 🏛️ **Admin Officer**: Scheme and knowledge base management.

---

## 🛠️ Technology Stack

- **Frontend**: React.js, Vite, Tailwind CSS, Lucide Icons, React Router v6, Axios.
- **Backend**: Node.js, Express.js, JWT Authentication, Multer file upload.
- **Database**: MongoDB with Mongoose (with automatic in-memory fallback for offline reliability).
- **AI & RAG**: Google Gemini API (`@google/generative-ai`) + Semantic Cosine TF-IDF Retrieval Layer.

---

## 📦 Getting Started

### 1. Installation
```bash
# Install root dependencies
npm install

# Install server & client dependencies
npm run install:all
```

### 2. Configure Environment (.env)
Create `.env` in `server/`:
```env
PORT=5000
MONGODB_URI=mongodb://127.0.0.1:27017/schemesaathi
JWT_SECRET=schemesaathi_jwt_secret_key_secure_2026_gov_portal
GEMINI_API_KEY=your_optional_gemini_api_key
```

### 3. Run Application
```bash
# Start both Backend (Port 5000) and Frontend (Port 5173) simultaneously:
npm run dev
```

- **Frontend Web App**: [http://localhost:5173](http://localhost:5173)
- **Backend REST API**: [http://localhost:5000](http://localhost:5000)
- **API Health Check**: [http://localhost:5000/api/health](http://localhost:5000/api/health)

---

## ❓ System Architecture & RAG - Frequently Asked Questions

### 1. Show me where RAG is used in your code.
Retrieval-Augmented Generation (RAG) is implemented in the following core server modules:
- **Vector Search Engine** ([`server/services/rag/ragEngine.js`](file:///C:/Users/schos/Desktop/S.Saathi/server/services/rag/ragEngine.js)): Performs TF-IDF term vectorization and Cosine Similarity scoring across official scheme policy chunks (`RAGChunk` model).
- **Scheme Retrieval Agent** ([`server/services/agents/schemeRetrievalAgent.js`](file:///C:/Users/schos/Desktop/S.Saathi/server/services/agents/schemeRetrievalAgent.js)): Queries `RAGEngine.retrieveRelevantContext(query, topK=3)` to fetch candidate schemes with grounded policy text.
- **Dynamic RAG Synchronization** ([`server/services/pipeline/schemeUpdatePipeline.js`](file:///C:/Users/schos/Desktop/S.Saathi/server/services/pipeline/schemeUpdatePipeline.js)): Automatically executes `syncRAGKnowledgeChunk()` whenever an admin approves a scheme update to re-index rules, income limits, and application links into the vector store.
- **LLM Grounding Layer** ([`server/services/llm/geminiService.js`](file:///C:/Users/schos/Desktop/S.Saathi/server/services/llm/geminiService.js)): Injects retrieved RAG chunks directly into Google Gemini's system/user prompts to ensure 100% grounded responses.

---

### 2. Where is the LLM called?
- **LLM Module**: [`server/services/llm/geminiService.js`](file:///C:/Users/schos/Desktop/S.Saathi/server/services/llm/geminiService.js) in function `generateAgentResponse()`.
- **Orchestration Point**: Injected as **Step 7** inside [`server/services/agents/agentOrchestrator.js`](file:///C:/Users/schos/Desktop/S.Saathi/server/services/agents/agentOrchestrator.js).
- **Implementation Details**: Uses `@google/generative-ai` with `gemini-1.5-flash`. The prompt enforces strict constraints (never promise guaranteed approval, cite official sources, format responses in English/Telugu/Hindi). Includes a deterministic grounded fallback (`generateGroundedResponseFallback`) if the Gemini API key is unconfigured.

---

### 3. Where is the Agentic AI?
The Agentic AI is an orchestrated multi-agent system located in [`server/services/agents/`](file:///C:/Users/schos/Desktop/S.Saathi/server/services/agents/):
- **Agent Orchestrator** ([`agentOrchestrator.js`](file:///C:/Users/schos/Desktop/S.Saathi/server/services/agents/agentOrchestrator.js)): Manages sequential execution, state passing, and execution tracing.
- **Citizen Profile Agent** ([`citizenProfileAgent.js`](file:///C:/Users/schos/Desktop/S.Saathi/server/services/agents/citizenProfileAgent.js)): Extracts demographic entities (`age`, `occupation`, `state`, `annualIncome`, `landAcres`, `category`) from unstructured queries.
- **Scheme Retrieval Agent & RAG** ([`schemeRetrievalAgent.js`](file:///C:/Users/schos/Desktop/S.Saathi/server/services/agents/schemeRetrievalAgent.js)): Executes semantic vector search.
- **Eligibility Agent** ([`eligibilityAgent.js`](file:///C:/Users/schos/Desktop/S.Saathi/server/services/agents/eligibilityAgent.js)): Performs deterministic rule evaluation.
- **Document Verification Agent** ([`documentVerificationAgent.js`](file:///C:/Users/schos/Desktop/S.Saathi/server/services/agents/documentVerificationAgent.js)): Audits OCR-extracted document fields against profile data.
- **Recommendation Agent** ([`recommendationAgent.js`](file:///C:/Users/schos/Desktop/S.Saathi/server/services/agents/recommendationAgent.js)): Computes match confidence scores and ranks top opportunities.
- **Deadline Monitoring Agent** ([`deadlineMonitoringAgent.js`](file:///C:/Users/schos/Desktop/S.Saathi/server/services/agents/deadlineMonitoringAgent.js)): Calculates cut-off dates and urgency flags.

---

### 4. How does a new government scheme automatically enter your system?
Through an automated end-to-end ingestion pipeline in [`server/services/pipeline/`](file:///C:/Users/schos/Desktop/S.Saathi/server/services/pipeline/):
1. **Source Monitoring** ([`sourceMonitorService.js`](file:///C:/Users/schos/Desktop/S.Saathi/server/services/pipeline/sourceMonitorService.js)): Periodically polls registered government web portals (e.g., myscheme.gov.in, telangana.gov.in).
2. **AI Extraction** ([`schemeExtractorService.js`](file:///C:/Users/schos/Desktop/S.Saathi/server/services/pipeline/schemeExtractorService.js)): Uses AI parsing to extract structured scheme criteria (income ceilings, target occupation, age bracket, state).
3. **Change Detection** ([`duplicateAndChangeDetector.js`](file:///C:/Users/schos/Desktop/S.Saathi/server/services/pipeline/duplicateAndChangeDetector.js)): Detects duplicates and version changes.
4. **Admin Review Queue**: Stores pending candidate updates in `SchemeUpdate` collection (`PENDING_REVIEW`).
5. **Approval & Vector Indexing** ([`schemeUpdatePipeline.js`](file:///C:/Users/schos/Desktop/S.Saathi/server/services/pipeline/schemeUpdatePipeline.js)): Upon admin approval (`approveSchemeUpdate`), the scheme is saved to MongoDB (`Scheme`) and automatically chunked and indexed into the RAG knowledge base (`RAGChunk`).

---

### 5. What happens when the user uploads a document?
When a citizen uploads a supporting document (Aadhaar, Income Cert, Caste Cert, Land Record):
1. **File Ingestion**: Upload route ([`server/controllers/documentController.js`](file:///C:/Users/schos/Desktop/S.Saathi/server/controllers/documentController.js)) receives the PDF/Image via Multer.
2. **OCR Metadata Extraction**: [`documentVerificationAgent.js`](file:///C:/Users/schos/Desktop/S.Saathi/server/services/agents/documentVerificationAgent.js) invokes [`documentAiService.js`](file:///C:/Users/schos/Desktop/S.Saathi/server/services/ocr/documentAiService.js) to extract text, document type, and key attributes (`fullName`, `annualIncome`, `landAcres`, `district`).
3. **Document Type Verification**: Verifies if the uploaded file matches the chosen slot (detects slot mismatches).
4. **Full Name Verification**: Audits document name against the citizen's registered profile name.
5. **Discrepancy Auditing**: Compares document values against existing profile values (e.g., Income Certificate ₹1,20,000 vs Profile ₹90,000) and flags warnings.
6. **Profile Syncing**: Upon user confirmation (`confirmAutofill`), updates the user profile and marks verified fields with source attributions (`verifiedSources`).

---

### 6. How do you determine that a person is eligible?
Eligibility is calculated **deterministically** inside [`server/services/agents/eligibilityAgent.js`](file:///C:/Users/schos/Desktop/S.Saathi/server/services/agents/eligibilityAgent.js) using exact mathematical rule evaluations:
- **Occupation Check**: Matches citizen occupation against target scheme beneficiary group.
- **State Domicile**: Verifies pan-India vs specific state residency (e.g., Telangana).
- **Age Bounds**: Validates `age >= ageMin && age <= ageMax`.
- **Gender Constraint**: Validates gender restrictions (e.g., female-only schemes).
- **Income Ceiling**: Checks `annualIncome <= incomeLimit`.
- **Land Holding**: Evaluates agricultural land ownership (`landAcres`).
- **Social Category**: Validates SC/ST/OBC/EWS requirements.

The agent classifies status into `Eligible`, `Potentially Eligible`, `Not Eligible`, or `More Information Required`, generating line-item proof for each criterion.

---

### 7. What happens internally after I click Search?
1. **Frontend Trigger**: `Home.jsx` / `Search.jsx` sends a POST request to `/api/ai/chat` with `query`, `language`, and user `profile`.
2. **Pipeline Execution**: [`agentOrchestrator.js`](file:///C:/Users/schos/Desktop/S.Saathi/server/services/agents/agentOrchestrator.js) executes the 7-step multi-agent pipeline sequentially.
3. **Trace & State Passing**: Profile extraction -> RAG vector search -> Rule-based eligibility matching -> Document verification audit -> Recommendation ranking -> Deadline monitoring -> Multilingual LLM response generation.
4. **Client Render**: Returns structured response containing step-by-step agent execution trace, match percentage scores, eligibility badges, deadline warnings, and grounded AI reasoning.

---

### 8. Why can't you use a normal chatbot instead of Agentic AI + RAG?
- **Zero Hallucinations on Policy Rules**: Generic LLMs hallucinate eligibility criteria, income ceilings, and deadlines. RAG grounds every response in official government gazettes.
- **Deterministic Boundary Precision**: Eligibility requires strict logical boundary enforcement (e.g. `income <= ₹1,50,000`). Probabilistic chatbots cannot reliably guarantee mathematical rule compliance.
- **Real-Time Policy Ingestion**: Government schemes frequently change. The automated pipeline ingests and updates RAG knowledge vectors without requiring LLM re-training.
- **Auditability & Explainability**: Agentic AI logs an explicit execution trace showing *why* a citizen is eligible, which criteria matched, and which official documents verify it.

---

### 9. What is your base paper and what did you improve?
- **Base Concept / Foundation**:
  - Grounded in the **Agentic RAG Architecture** (Yao et al., *ReAct: Synergizing Reasoning and Acting in Language Models*, 2022; Lewis et al., *Retrieval-Augmented Generation for Knowledge-Intensive NLP Tasks*, 2020).
- **Key System Innovations & Improvements**:
  1. **Hybrid Deterministic + Probabilistic Core**: Combined a deterministic mathematical rule engine for eligibility evaluation with a probabilistic LLM for multilingual natural language explanations.
  2. **Multilingual Speech & Dialect Interface**: First-class support for rural Indian citizens with native script rendering (Telugu, Hindi, English) and Speech-to-Text / Text-to-Speech integration.
  3. **Automated Document Locker & Discrepancy Auditor**: Integrated OCR parsing with cross-field discrepancy checks (Name Mismatch, Income variance, Land holding difference) before application submission.
  4. **Continuous Ingestion Pipeline**: Created an automated government portal monitoring pipeline that extracts, detects changes, queues admin approvals, and synchronizes RAG vector chunks dynamically.
  5. **Official DigiLocker Integration**: Integrated the official MeriPehchan / DigiLocker OAuth 2.0 API for tamper-proof document verification (Aadhaar, Income, Caste, Domicile, PAN) directly synchronizing verified variables into deterministic scheme eligibility.

---

### 10. Official DigiLocker API Integration & Verification
GovtSchemeEligibility includes official DigiLocker API integration following the Government of India DigiLocker / MeriPehchan OAuth 2.0 specification:

- **OAuth 2.0 Authorization Flow**:
  - Secure server-side code exchange (`/api/digilocker/callback`) protecting client secrets and access tokens.
  - Single-use cryptographically random 32-byte CSRF `state` tokens.
  - Supported statuses: `Not Connected`, `Verification Pending`, `Verified`, `Verification Failed`.

- **Supported Government Documents**:
  1. **Aadhaar Card (UIDAI)**: Verifies age, DOB, gender, masked Aadhaar (`XXXX-XXXX-1234`), and state domicile.
  2. **Income Certificate (Revenue Department / Meeseva)**: Verifies annual household income for income-ceiling schemes.
  3. **Caste / Community Certificate**: Verifies category (SC / ST / OBC / EWS) for targeted quota schemes.
  4. **Residence / Domicile Certificate**: Verifies state, district, and mandal residency.
  5. **PAN Card (Income Tax Department)**: Verifies taxpayer identification and DOB.
  6. **Ration Card (Food & Civil Supplies)**: Verifies BPL / White Ration Card entitlements.

- **Connection to Welfare Scheme Eligibility Engine**:
  - Verified attributes are automatically attributed to `profile.verifiedSources` (e.g. `verifiedSources.annualIncome = 'DigiLocker'`).
  - When [`eligibilityAgent.js`](file:///c:/Users/schos/Desktop/S.Saathi/server/services/agents/eligibilityAgent.js) evaluates rules, it cites DigiLocker verification directly in the citizen's eligibility proof.

- **DigiLocker API Credentials Setup**:
  ```env
  DIGILOCKER_CLIENT_ID=your_digilocker_client_id
  DIGILOCKER_CLIENT_SECRET=your_digilocker_client_secret
  DIGILOCKER_REDIRECT_URI=http://localhost:5000/api/digilocker/callback
  DIGILOCKER_AUTH_URL=https://digilocker.meripehchan.gov.in/public/oauth2/1/authorize
  DIGILOCKER_TOKEN_URL=https://digilocker.meripehchan.gov.in/public/oauth2/1/token
  DIGILOCKER_API_BASE_URL=https://digilocker.meripehchan.gov.in/public/oauth2
  DIGILOCKER_ENV=sandbox
  ```
  *Note: If credentials are not yet configured, the system displays "Verification Pending" with step-by-step developer onboarding instructions, strictly avoiding fake verification.*

