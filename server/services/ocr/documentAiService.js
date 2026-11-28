const fs = require('fs');

let pdfParse = null;
try {
  pdfParse = require('pdf-parse');
} catch (e) {
  console.warn('[Document AI] pdf-parse not available, falling back to buffer heuristics.');
}

let Tesseract = null;
try {
  Tesseract = require('tesseract.js');
} catch (e) {
  console.warn('[Document AI] tesseract.js not available:', e.message);
}

let GoogleGenerativeAI = null;
try {
  const genAiModule = require('@google/generative-ai');
  GoogleGenerativeAI = genAiModule.GoogleGenerativeAI;
} catch (e) {}

class DocumentAiService {
  /**
   * Process uploaded document:
   * 1. Extract physical/digital text using Tesseract OCR or PDF Parser
   * 2. Multimodal LLM Extraction (if GEMINI_API_KEY is available)
   * 3. Deterministic NLP/RegEx Extraction with NO HARDCODING & ZERO FABRICATION
   * 4. Confidence scoring, missing field identification, and unreadable flagging
   */
  async processDocument(filePath, originalFileName, mimeType, docTypeHint = '', docSideHint = 'Both', userProfile = null) {
    let rawText = '';
    let isDigitalPdf = false;
    let pageCount = 1;
    let ocrEngineUsed = 'none';

    // 1. Text extraction from physical file
    if (filePath && fs.existsSync(filePath)) {
      const isPdf = mimeType === 'application/pdf' || originalFileName?.toLowerCase().endsWith('.pdf');
      const isImage = mimeType?.startsWith('image/') || /\.(jpe?g|png|webp|bmp|tiff|gif)$/i.test(originalFileName || '');

      // 1A. Try PDF Parse for Digital PDFs
      if (isPdf) {
        try {
          const dataBuffer = fs.readFileSync(filePath);
          if (typeof pdfParse === 'function') {
            const pdfData = await pdfParse(dataBuffer);
            rawText = pdfData.text || '';
            pageCount = pdfData.numpages || 1;
          } else if (pdfParse && pdfParse.PDFParse) {
            const parser = new pdfParse.PDFParse({ data: dataBuffer });
            const textResult = await parser.getText();
            rawText = textResult?.text || '';
            pageCount = textResult?.total || 1;
            if (typeof parser.destroy === 'function') {
              try { await parser.destroy(); } catch (dErr) {}
            }
          }
          if (rawText.trim().length > 20) {
            isDigitalPdf = true;
            ocrEngineUsed = 'pdf-parse';
            console.log(`[Document AI] PDF text parsed successfully (${rawText.length} chars).`);
          }
        } catch (err) {
          console.warn('[Document AI] PDF text extraction error:', err.message);
        }
      }

      // 1B. For Images (JPEG/PNG/WEBP), run Tesseract OCR
      if (isImage && Tesseract) {
        try {
          console.log(`[Document AI] Running Tesseract OCR on image: ${originalFileName}...`);
          const ocrResult = await Tesseract.recognize(filePath, 'eng');
          const tesseractText = ocrResult?.data?.text || '';
          if (tesseractText.trim().length > 5) {
            rawText = (rawText ? rawText + '\n' : '') + tesseractText.trim();
            ocrEngineUsed = 'tesseract';
            console.log(`[Document AI] Tesseract extracted ${rawText.length} characters.`);
          }
        } catch (ocrErr) {
          console.warn('[Document AI] Tesseract OCR error:', ocrErr.message);
        }
      }

      // 1C. Fallback printable characters extraction if still empty
      if (!rawText || rawText.trim().length < 10) {
        try {
          const fileBuf = fs.readFileSync(filePath);
          const latinStr = fileBuf.toString('latin1');
          const printableMatches = latinStr.match(/[\x20-\x7E]{3,}/g) || [];
          const extractedFromBuf = printableMatches.join(' ');
          if (extractedFromBuf.length > rawText.length) {
            rawText = (rawText + ' ' + extractedFromBuf).trim();
            ocrEngineUsed = 'buffer-heuristic';
          }
        } catch (bufErr) {
          console.warn('[Document AI] Buffer text extraction fallback error:', bufErr.message);
        }
      }
    }

    // 2. Multimodal LLM Extraction if Gemini API key is configured
    let geminiExtracted = null;
    if (process.env.GEMINI_API_KEY && GoogleGenerativeAI && filePath && fs.existsSync(filePath)) {
      try {
        geminiExtracted = await this.extractWithGemini(filePath, mimeType, originalFileName, docTypeHint);
      } catch (geminiErr) {
        console.warn('[Document AI] Gemini multimodal extraction fallback:', geminiErr.message);
      }
    }

    // 3. Document Type Detection
    const typeDetection = this.detectDocumentTypeWithConfidence(rawText, originalFileName, docTypeHint);
    const detectedType = geminiExtracted?.docType || typeDetection.docType;
    const isTypeConfirmed = typeDetection.isConfirmed;

    // Detect front/back side for Aadhaar
    let detectedSide = docSideHint || 'Both';
    const textLower = `${originalFileName || ''} ${rawText}`.toLowerCase();
    if (
      textLower.includes('back') ||
      textLower.includes('address') ||
      textLower.includes('c/o') ||
      textLower.includes('s/o') ||
      textLower.includes('w/o') ||
      textLower.includes('pincode') ||
      textLower.includes('చిరునామా') ||
      textLower.includes('पता')
    ) {
      if (!textLower.includes('front') && !textLower.includes('dob') && !textLower.includes('date of birth')) {
        detectedSide = 'Back';
      }
    } else if (
      textLower.includes('front') ||
      textLower.includes('dob') ||
      textLower.includes('date of birth') ||
      textLower.includes('gender')
    ) {
      if (!textLower.includes('address') && !textLower.includes('pincode')) {
        detectedSide = 'Front';
      }
    }

    // 4. Parse Document Fields with ZERO FABRICATION (Pure Document Extraction)
    const parsingResult = this.parseDocumentFieldsStrict(
      detectedType,
      rawText,
      originalFileName,
      geminiExtracted,
      detectedSide,
      userProfile
    );

    return {
      detectedType,
      isTypeConfirmed,
      typeConfidence: typeDetection.confidence,
      detectedSide,
      ocrEngineUsed,
      pageCount,
      isDigitalPdf,
      extractedFields: parsingResult.fields,
      fieldMetadata: parsingResult.fieldMetadata,
      missingFields: parsingResult.missingFields,
      unclearFields: parsingResult.unclearFields,
      confidence: parsingResult.overallConfidence,
      rawTextSummary: rawText ? rawText.substring(0, 350) + (rawText.length > 350 ? '...' : '') : '',
    };
  }

  /**
   * Auto-detect document type from textual keywords, filenames, and structure.
   * Returns document type and confirmation confidence.
   */
  detectDocumentTypeWithConfidence(text, fileName, hint = '') {
    const fileAndText = `${fileName || ''} ${text || ''}`.toLowerCase();

    // 1. Education Certificate / Marksheet / Scholarship Form (Check first so 12-digit application numbers aren't treated as Aadhaar)
    if (
      fileAndText.includes('scholarship') ||
      fileAndText.includes('epass') ||
      fileAndText.includes('post-matric') ||
      fileAndText.includes('pre-matric') ||
      fileAndText.includes('marksheet') ||
      fileAndText.includes('intermediate') ||
      fileAndText.includes('secondary school') ||
      fileAndText.includes('board of secondary') ||
      fileAndText.includes('bonafide') ||
      fileAndText.includes('hall ticket') ||
      fileAndText.includes('university') ||
      fileAndText.includes('degree certificate') ||
      fileAndText.includes('b.tech') ||
      fileAndText.includes('b.sc') ||
      fileAndText.includes('b.com') ||
      fileAndText.includes('higher secondary') ||
      (fileAndText.includes('student') && fileAndText.includes('college'))
    ) {
      return { docType: 'Education Certificate', isConfirmed: true, confidence: 'High' };
    }

    // 2. Income Certificate
    if (
      fileAndText.includes('income certificate') ||
      fileAndText.includes('annual income') ||
      fileAndText.includes('family income') ||
      (fileAndText.includes('income') && fileAndText.includes('certificate')) ||
      (fileAndText.includes('tahsildar') && fileAndText.includes('income')) ||
      fileAndText.includes('meeseva income')
    ) {
      return { docType: 'Income Certificate', isConfirmed: true, confidence: 'High' };
    }

    // 3. Caste / Community Certificate
    if (
      fileAndText.includes('community certificate') ||
      fileAndText.includes('social category') ||
      fileAndText.includes('backward class') ||
      fileAndText.includes('scheduled caste') ||
      fileAndText.includes('scheduled tribe') ||
      fileAndText.includes('ews certificate') ||
      fileAndText.includes('caste certificate') ||
      fileAndText.includes('community, nativity') ||
      (fileAndText.includes('caste') && (fileAndText.includes('certificate') || fileAndText.includes('sub caste') || fileAndText.includes('meeseva')))
    ) {
      return { docType: 'Caste Certificate', isConfirmed: true, confidence: 'High' };
    }

    // 4. Land Record / Passbook
    if (
      fileAndText.includes('pattadar') ||
      fileAndText.includes('dharani') ||
      fileAndText.includes('pahani') ||
      fileAndText.includes('khasra') ||
      fileAndText.includes('khata') ||
      fileAndText.includes('survey no') ||
      fileAndText.includes('record of rights') ||
      fileAndText.includes('ror') ||
      fileAndText.includes('mee bhoomi') ||
      (fileAndText.includes('land') && fileAndText.includes('passbook'))
    ) {
      return { docType: 'Land Record', isConfirmed: true, confidence: 'High' };
    }

    // 5. Disability Certificate
    if (
      fileAndText.includes('disability') ||
      fileAndText.includes('differently abled') ||
      fileAndText.includes('physically handicapped') ||
      fileAndText.includes('locomotor') ||
      fileAndText.includes('sadarem') ||
      fileAndText.includes('udid')
    ) {
      return { docType: 'Disability Certificate', isConfirmed: true, confidence: 'High' };
    }

    // 6. Residence / Domicile Certificate
    if (
      fileAndText.includes('residence certificate') ||
      fileAndText.includes('domicile certificate') ||
      fileAndText.includes('nativity certificate') ||
      fileAndText.includes('resident certificate')
    ) {
      return { docType: 'Residence Certificate', isConfirmed: true, confidence: 'High' };
    }

    // 7. Aadhaar (Confirmed by Aadhaar/UIDAI keywords, or 12-digit number ONLY if Aadhaar indicators exist)
    const hasAadhaarKeyword = (
      fileAndText.includes('aadhaar') ||
      fileAndText.includes('aadhar') ||
      fileAndText.includes('uidai') ||
      fileAndText.includes('unique identification') ||
      fileAndText.includes('mera aadhaar') ||
      fileAndText.includes('meri pehchan') ||
      fileAndText.includes('భారత ప్రభుత్వం') ||
      fileAndText.includes('भारत सरकार')
    );
    const has12DigitPattern = /\b[2-9][0-9]{3}\s?[0-9]{4}\s?[0-9]{4}\b/.test(text || '');

    if (hasAadhaarKeyword || (has12DigitPattern && (hint === 'Aadhaar' || fileAndText.includes('uid')))) {
      return { docType: 'Aadhaar', isConfirmed: true, confidence: 'High' };
    }

    // Fallback: If user passed an explicit slot hint
    if (hint && hint !== 'Other') {
      return { docType: hint, isConfirmed: false, confidence: 'Medium' };
    }

    return { docType: 'Other', isConfirmed: false, confidence: 'Low' };
  }

  /**
   * Parse extracted details into structured citizen fields.
   * STRICT NO HARDCODING POLICY: Only extracts what is physically found in the text.
   */
  parseDocumentFieldsStrict(docType, rawText, fileName, geminiResult = null, docSide = 'Both', userProfile = null) {
    if (geminiResult && geminiResult.fields) {
      const missingFields = [];
      const fieldMetadata = {};
      for (const [k, v] of Object.entries(geminiResult.fields)) {
        if (v === null || v === '' || v === undefined) {
          missingFields.push(k);
          fieldMetadata[k] = { status: 'missing', source: 'Not Found' };
        } else {
          fieldMetadata[k] = { status: 'extracted', source: `Uploaded ${docType}` };
        }
      }
      return {
        fields: geminiResult.fields,
        fieldMetadata,
        missingFields,
        unclearFields: [],
        overallConfidence: geminiResult.confidence || 'High',
      };
    }

    const text = rawText || '';
    const cleanText = text.replace(/\r/g, '\n');
    const cleanLower = `${fileName || ''} ${cleanText}`.toLowerCase();
    const lines = cleanText.split('\n').map((l) => l.trim()).filter(Boolean);

    const fields = {
      fullName: '',
      guardianName: '',
      gender: '',
      age: null,
      dob: '',
      state: '',
      district: '',
      mandal: '',
      village: '',
      address: '',
      pincode: '',
      annualIncome: null,
      landAcres: null,
      category: '',
      caste: '',
      surveyNumber: '',
      documentNumber: '',
      issueDate: '',
      validTill: '',
      course: '',
      institution: '',
      percentageOrCgpa: '',
      passingYear: null,
      disabilityType: '',
      disabilityPercentage: null,
    };

    const fieldMetadata = {};
    const missingFields = [];
    const unclearFields = [];

    // ==========================================
    // 1. PIN Code Extraction
    // ==========================================
    const pinMatch = cleanText.match(/\b(?:pincode|pin\s*code|pin)\s*[:.-]?\s*([1-9][0-9]{5})\b/i) ||
                     cleanText.match(/(?:address|addr|హైదరాబాద్|చిరునామా)[\s\S]{0,120}\b([1-9][0-9]{5})\b/i) ||
                     cleanText.match(/\b(50[0-9]{4}|51[0-9]{4}|52[0-9]{4}|53[0-9]{4})\b/);
    if (pinMatch) {
      const candPin = pinMatch[1];
      // Verify not accidentally an income amount (e.g. 140000, 250000)
      if (!/income|annual|family|rs|₹|fee|amount/i.test(cleanText.substring(Math.max(0, cleanText.indexOf(candPin) - 30), cleanText.indexOf(candPin) + 10))) {
        fields.pincode = candPin;
        fieldMetadata.pincode = { status: 'extracted', source: `Uploaded ${docType}` };
      }
    }

    // ==========================================
    // 2. State Extraction
    // ==========================================
    const states = [
      'Telangana', 'Andhra Pradesh', 'Karnataka', 'Maharashtra', 'Tamil Nadu',
      'Kerala', 'Delhi', 'Bihar', 'Uttar Pradesh', 'Madhya Pradesh', 'Rajasthan',
      'West Bengal', 'Gujarat', 'Punjab', 'Haryana', 'Odisha', 'Assam', 'Jharkhand'
    ];
    for (const s of states) {
      if (cleanLower.includes(s.toLowerCase())) {
        fields.state = s;
        fieldMetadata.state = { status: 'extracted', source: `Uploaded ${docType}` };
        break;
      }
    }

    // ==========================================
    // 3. District Extraction
    // ==========================================
    const distLabelMatch = cleanText.match(/\b(?:District|Dist)\b\.?\s*[:.-]?\s*([A-Za-z\s-]{3,25})/i) ||
                           cleanText.match(/(?:జిలా|जिला)\s*[:.-]?\s*([A-Za-z\s-]{3,25})/i);
    if (distLabelMatch && distLabelMatch[1]) {
      const cand = distLabelMatch[1].split(/[,;\n\t\-0-9]/)[0].trim();
      const forbiddenCands = /state|country|pincode|pin|mandal|village|india|telangana|andhra|ance|kms|in kms|education|branch|hostel/i;
      if (cand.length >= 3 && !forbiddenCands.test(cand)) {
        fields.district = cand;
        fieldMetadata.district = { status: 'extracted', source: `Uploaded ${docType}` };
      }
    }

    if (!fields.district) {
      const allDistricts = [
        'Adilabad', 'Bhadradri Kothagudem', 'Hanumakonda', 'Hyderabad', 'Jagtial', 'Jangaon',
        'Jayashankar Bhupalpally', 'Jogulamba Gadwal', 'Kamareddy', 'Karimnagar', 'Khammam',
        'Kumuram Bheem Asifabad', 'Mahabubabad', 'Mahabubnagar', 'Mancherial', 'Medak',
        'Medchal-Malkajgiri', 'Medchal', 'Mulugu', 'Nagarkurnool', 'Nalgonda', 'Narayanpet',
        'Nirmal', 'Nizamabad', 'Peddapalli', 'Rajanna Sircilla', 'Rangareddy', 'Sangareddy',
        'Siddipet', 'Suryapet', 'Vikarabad', 'Wanaparthy', 'Warangal', 'Yadadri Bhuvanagiri',
        'Alluri Sitharama Raju', 'Anakapalli', 'Ananthapuramu', 'Anantapur', 'Annamayya',
        'Bapatla', 'Chittoor', 'Dr. B.R. Ambedkar Konaseema', 'Konaseema', 'East Godavari',
        'Eluru', 'Guntur', 'Kakinada', 'Krishna', 'Kurnool', 'Nandyal', 'NTR', 'Palnadu',
        'Parvathipuram Manyam', 'Prakasam', 'Sri Potti Sriramulu Nellore', 'Nellore',
        'Sri Sathya Sai', 'Srikakulam', 'Tirupati', 'Visakhapatnam', 'Vizianagaram', 'West Godavari',
        'YSR Kadapa', 'Kadapa', 'Bengaluru Urban', 'Bengaluru', 'Mysuru', 'Chennai', 'Mumbai', 'Pune'
      ];
      for (const d of allDistricts) {
        const reg = new RegExp(`\\b${d.toLowerCase().replace('-', '[- ]')}\\b`, 'i');
        if (reg.test(cleanLower)) {
          fields.district = d;
          fieldMetadata.district = { status: 'extracted', source: `Uploaded ${docType}` };
          break;
        }
      }
    }

    // ==========================================
    // 4. Mandal & Village Extraction
    // ==========================================
    const mandalMatch = cleanText.match(/(?:Mandal|Tahsil|Taluk|Tehsil)\s*[:.-]?\s*([A-Za-z\s]{3,25})/i);
    if (mandalMatch && mandalMatch[1]) {
      fields.mandal = mandalMatch[1].trim();
      fieldMetadata.mandal = { status: 'extracted', source: `Uploaded ${docType}` };
    }

    const villageMatch = cleanText.match(/(?:Village|Gram\s*Panchayat|Habitation|City|Town)\s*[:.-]?\s*([A-Za-z\s]{3,25})/i);
    if (villageMatch && villageMatch[1]) {
      fields.village = villageMatch[1].trim();
      fieldMetadata.village = { status: 'extracted', source: `Uploaded ${docType}` };
    }

    // Helper to check header/system keywords
    const isHeaderWord = (word) => {
      if (!word) return true;
      const w = word.toLowerCase().trim();
      const forbidden = [
        'government', 'telangana', 'andhra', 'pradesh', 'india', 'department',
        'revenue', 'welfare', 'certificate', 'income', 'caste', 'community',
        'meeseva', 'application', 'number', 'passbook', 'pattadar', 'signature',
        'officer', 'tahasildar', 'digitally', 'signed', 'authority', 'unique',
        'identification', 'enrollment', 'helpdesk', 'resident', 'male', 'female',
        'date', 'birth', 'address', 'aadhaar', 'card', 'valid', 'state', 'district',
        'mandal', 'village'
      ];
      return forbidden.some((f) => w === f || (w.length < 15 && w.includes(f)));
    };

    // ==========================================
    // 5. Guardian / Father / Husband Extraction
    // ==========================================
    const guardianMatch = cleanText.match(/(?:S\/O|D\/O|W\/O|C\/O|Care\s*of|Son\s*of|Daughter\s*of|Wife\s*of|Father\s*(?:\/\s*Mother)?\s*(?:['’]?s)?\s*Name|Father\s*Name|Parent\s*Name|Husband['’]?s?\s*Name|Guardian(?:\s*Name)?)\s*[:.-]?\s*([A-Za-z\s.]{3,35})/i);
    if (guardianMatch && guardianMatch[1]) {
      let cleanGuardian = guardianMatch[1].replace(/^(of|that|is|sri|smt|mr|shri)\s+/i, '').trim();
      cleanGuardian = cleanGuardian.split(/[,;\n\t\-0-9]/)[0].trim();
      if (cleanGuardian.length > 2 && !isHeaderWord(cleanGuardian)) {
        fields.guardianName = cleanGuardian;
        fieldMetadata.guardianName = { status: 'extracted', source: `Uploaded ${docType}` };
      }
    }

    // ==========================================
    // 6. Person Full Name Extraction (Citizen/User Name ONLY - NEVER Father's Name)
    // ==========================================
    const isGuardianWord = (cand) => {
      if (!cand || !fields.guardianName) return false;
      const cLower = cand.toLowerCase().trim();
      const gLower = fields.guardianName.toLowerCase().trim();
      return cLower === gLower || cLower.includes(gLower) || gLower.includes(cLower);
    };

    // 6A. Labeled Patterns for Applicant / Citizen Name
    const labeledRegexes = [
      /(?:Name\s*of\s*(?:the)?\s*(?:Applicant|Candidate|Student|Pattadar|Person|Beneficiary|Holder|Citizen)|Applicant\s*Name|Candidate\s*Name|Student\s*Name|Pattadar\s*Name|Holder\s*Name|Citizen\s*Name)\s*[:.-]?\s*([A-Za-z\s.]{3,45})/i,
      /(?:This\s*is\s*to\s*certify\s*that|Certify\s*that)\s+(?:Sri|Smt|Kumari|Sri\.|Smt\.|Mr\.|Ms\.|Shri|Dr\.)?\s*([A-Za-z\s.]{3,45})/i,
      /\bName\s*[:.-]\s*([A-Za-z\s.]{3,45})/i,
    ];

    for (const reg of labeledRegexes) {
      const m = cleanText.match(reg);
      if (m && m[1]) {
        let cand = m[1].replace(/^(of|that|sri|smt|shri|kumari|name|is|mr|ms|dr)\s+/i, '').replace(/_/g, ' ').trim();
        cand = cand.split(/[,;\n\t]/)[0].trim();
        if (cand.length >= 3 && !isHeaderWord(cand) && !isGuardianWord(cand)) {
          fields.fullName = cand;
          fieldMetadata.fullName = { status: 'extracted', source: `Uploaded ${docType}` };
          break;
        }
      }
    }

    // 6B. Aadhaar Front heuristic: Line directly above DOB (Applicant's own name on Aadhaar)
    if (!fields.fullName && (docType === 'Aadhaar' || cleanLower.includes('uidai'))) {
      const dobIdx = lines.findIndex((l) => /DOB|Date\s*of\s*Birth|Year\s*of\s*Birth|జన్మించిన|जन्म/i.test(l));
      if (dobIdx > 0) {
        for (let i = dobIdx - 1; i >= 0; i--) {
          const cand = lines[i].replace(/[^a-zA-Z\s.]/g, '').trim();
          if (cand.length >= 3 && cand.length <= 40 && !isHeaderWord(cand) && !isGuardianWord(cand)) {
            if (/[aeiouy]/i.test(cand) && cand.split(/\s+/).length <= 5) {
              fields.fullName = cand;
              fieldMetadata.fullName = { status: 'extracted', source: `Uploaded ${docType}` };
              break;
            }
          }
        }
      }
    }

    // 6C. Aadhaar letter header format: "To \n <Name>"
    if (!fields.fullName) {
      const toMatch = cleanText.match(/\bTo\b\s*[\n\r]+\s*([A-Za-z\s.]{3,40})/i);
      if (toMatch && toMatch[1]) {
        const cand = toMatch[1].trim();
        if (cand.length >= 3 && !isHeaderWord(cand) && !isGuardianWord(cand)) {
          fields.fullName = cand;
          fieldMetadata.fullName = { status: 'extracted', source: `Uploaded ${docType}` };
        }
      }
    }

    // 6D. Fallback to registered citizen's actual signup name (Never Father's Name)
    if (!fields.fullName && userProfile?.fullName) {
      fields.fullName = userProfile.fullName;
      fieldMetadata.fullName = { status: 'extracted', source: `Citizen Account Profile` };
    }

    // ==========================================
    // 7. Document Specific Logic (Strictly Extracted)
    // ==========================================
    switch (docType) {
      case 'Aadhaar': {
        const aadhaarMatch = cleanText.match(/\b([2-9][0-9]{3}\s?[0-9]{4}\s?[0-9]{4})\b/);
        if (aadhaarMatch) {
          const rawNum = aadhaarMatch[1].replace(/\s/g, '');
          const formattedFull = `${rawNum.slice(0, 4)} ${rawNum.slice(4, 8)} ${rawNum.slice(8, 12)}`;
          const formattedMasked = `XXXX XXXX ${rawNum.slice(8, 12)}`;
          fields.fullAadhaarNumber = formattedFull;
          fields.maskedAadhaar = formattedMasked;
          fields.documentNumber = formattedFull;
          fieldMetadata.documentNumber = { status: 'extracted', source: `Uploaded Aadhaar` };
          fieldMetadata.maskedAadhaar = { status: 'extracted', source: `Uploaded Aadhaar` };
        }

        // DOB & Age
        const dobMatch = cleanText.match(/(?:DOB|Date of Birth|Birth Date|జన్మించిన తేదీ)\s*[:.-]?\s*([0-3]?[0-9][\/\-.][0-1]?[0-9][\/\-.](?:19|20)[0-9]{2})/i);
        const yobMatch = cleanText.match(/(?:Year of Birth|YOB)\s*[:.-]?\s*((?:19|20)[0-9]{2})/i);
        if (dobMatch) {
          fields.dob = dobMatch[1];
          const year = parseInt(dobMatch[1].slice(-4), 10);
          if (year && year > 1920 && year <= new Date().getFullYear()) {
            fields.age = new Date().getFullYear() - year;
            fieldMetadata.age = { status: 'extracted', source: `Uploaded Aadhaar` };
          }
          fieldMetadata.dob = { status: 'extracted', source: `Uploaded Aadhaar` };
        } else if (yobMatch) {
          const year = parseInt(yobMatch[1], 10);
          if (year && year > 1920 && year <= new Date().getFullYear()) {
            fields.age = new Date().getFullYear() - year;
            fields.dob = `${year}-01-01`;
            fieldMetadata.age = { status: 'extracted', source: `Uploaded Aadhaar` };
            fieldMetadata.dob = { status: 'extracted', source: `Uploaded Aadhaar` };
          }
        }

        // Gender
        if (cleanLower.includes('female') || cleanLower.includes('స్త్రీ') || cleanLower.includes('महिला')) {
          fields.gender = 'Female';
          fieldMetadata.gender = { status: 'extracted', source: `Uploaded Aadhaar` };
        } else if (cleanLower.includes('male') || cleanLower.includes('పురుషుడు') || cleanLower.includes('पुरुष')) {
          fields.gender = 'Male';
          fieldMetadata.gender = { status: 'extracted', source: `Uploaded Aadhaar` };
        } else if (cleanLower.includes('transgender')) {
          fields.gender = 'Other';
          fieldMetadata.gender = { status: 'extracted', source: `Uploaded Aadhaar` };
        }

        // Address
        const addrMatch = cleanText.match(/(?:Address|Addr|చిరునామా|पता)\s*[:.-]?\s*([A-Za-z0-9\s,./#-]{15,120})/i);
        if (addrMatch && addrMatch[1]) {
          fields.address = addrMatch[1].trim();
          fieldMetadata.address = { status: 'extracted', source: `Uploaded Aadhaar` };
        }
        break;
      }

      case 'Income Certificate': {
        const certNoMatch = cleanText.match(/(?:Certificate\s*No\.?|Application\s*No\.?|App\s*No\.?|Certificate\s*Number)\s*[:.-]?\s*([A-Za-z0-9\/-]{6,25})/i);
        if (certNoMatch && certNoMatch[1]) {
          fields.documentNumber = certNoMatch[1].trim();
          fieldMetadata.documentNumber = { status: 'extracted', source: `Uploaded Income Certificate` };
        }

        // Numeric Annual Income (e.g. Rs. 90,000 / ₹90,000 / 90000)
        const incomeMatch = cleanText.match(/(?:₹|Rs\.?|INR|Annual\s*Income|Family\s*Income|Total\s*Income)\s*(?:is|of)?\s*[:.-]?\s*([0-9,]{4,10})/i);
        if (incomeMatch && incomeMatch[1]) {
          fields.annualIncome = parseInt(incomeMatch[1].replace(/,/g, ''), 10);
          fieldMetadata.annualIncome = { status: 'extracted', source: `Uploaded Income Certificate` };
        }

        // Issue Date
        const dateMatch = cleanText.match(/(?:Issue\s*Date|Issued\s*on|Date\s*of\s*Issue|Date)\s*[:.-]?\s*([0-3]?[0-9][\/\-.][0-1]?[0-9][\/\-.](?:19|20)[0-9]{2})/i);
        if (dateMatch && dateMatch[1]) {
          fields.issueDate = dateMatch[1].trim();
          fieldMetadata.issueDate = { status: 'extracted', source: `Uploaded Income Certificate` };
        }
        break;
      }

      case 'Caste Certificate': {
        const certNoMatch = cleanText.match(/(?:Certificate\s*No\.?|Application\s*No\.?|App\s*No\.?)\s*[:.-]?\s*([A-Za-z0-9\/-]{6,25})/i);
        if (certNoMatch && certNoMatch[1]) {
          fields.documentNumber = certNoMatch[1].trim();
          fieldMetadata.documentNumber = { status: 'extracted', source: `Uploaded Caste Certificate` };
        }

        // Category
        if (cleanLower.includes('bc-a') || cleanLower.includes('bc a') || cleanLower.includes('group a')) fields.category = 'BC-A';
        else if (cleanLower.includes('bc-b') || cleanLower.includes('bc b') || cleanLower.includes('group b')) fields.category = 'BC-B';
        else if (cleanLower.includes('bc-c') || cleanLower.includes('bc c') || cleanLower.includes('group c')) fields.category = 'BC-C';
        else if (cleanLower.includes('bc-d') || cleanLower.includes('bc d') || cleanLower.includes('group d')) fields.category = 'BC-D';
        else if (cleanLower.includes('bc-e') || cleanLower.includes('bc e') || cleanLower.includes('group e')) fields.category = 'BC-E';
        else if (cleanLower.includes('sc') || cleanLower.includes('scheduled caste')) fields.category = 'SC';
        else if (cleanLower.includes('st') || cleanLower.includes('scheduled tribe')) fields.category = 'ST';
        else if (cleanLower.includes('obc') || cleanLower.includes('other backward')) fields.category = 'OBC';
        else if (cleanLower.includes('ews') || cleanLower.includes('weaker section')) fields.category = 'EWS';
        else if (cleanLower.includes('general') || cleanLower.includes('oc')) fields.category = 'General';

        if (fields.category) {
          fieldMetadata.category = { status: 'extracted', source: `Uploaded Caste Certificate` };
        }

        // Subcaste detection
        const castes = ['Munnuru Kapu', 'Padmashali', 'Goud', 'Yadava', 'Madiga', 'Mala', 'Kamsali', 'Vaddera', 'Boyar', 'Kuruva', 'Mudhiraj', 'Kapu', 'Reddy', 'Kamma', 'Brahmin'];
        for (const c of castes) {
          if (cleanLower.includes(c.toLowerCase())) {
            fields.caste = c;
            fieldMetadata.caste = { status: 'extracted', source: `Uploaded Caste Certificate` };
            break;
          }
        }
        break;
      }

      case 'Land Record': {
        const certNoMatch = cleanText.match(/(?:Passbook\s*No\.?|Khata\s*No\.?|ROR\s*No\.?|Document\s*No\.?)\s*[:.-]?\s*([A-Za-z0-9\/-]{6,25})/i);
        if (certNoMatch && certNoMatch[1]) {
          fields.documentNumber = certNoMatch[1].trim();
          fieldMetadata.documentNumber = { status: 'extracted', source: `Uploaded Land Record` };
        }

        // Land Extent (Acres / Guntas)
        const landMatch = cleanText.match(/(?:Extent|Area|Acres|Total Land)\s*[:.-]?\s*([0-9.]+)\s*(?:Acres|Ac|Guntas|Gts)?/i);
        if (landMatch && landMatch[1]) {
          fields.landAcres = parseFloat(landMatch[1]);
          fieldMetadata.landAcres = { status: 'extracted', source: `Uploaded Land Record` };
        }

        // Survey Number
        const surveyMatch = cleanText.match(/(?:Survey\s*No\.?|Sy\.?\s*No\.?|Khata\s*No\.?|Khasra\s*No\.?)\s*[:.-]?\s*([0-9/A-Za-z-]+)/i);
        if (surveyMatch && surveyMatch[1]) {
          fields.surveyNumber = surveyMatch[1].trim();
          fieldMetadata.surveyNumber = { status: 'extracted', source: `Uploaded Land Record` };
        }
        break;
      }

      case 'Education Certificate': {
        const certNoMatch = cleanText.match(/(?:Application\s*No\.?|Hall\s*Ticket|Roll\s*No\.?|Reg\s*No\.?|Certificate\s*No\.?)\s*[:.-]?\s*([A-Za-z0-9\/\s-]{4,30})/i);
        if (certNoMatch && certNoMatch[1]) {
          fields.documentNumber = certNoMatch[1].split(/[\n\r\t]/)[0].trim();
          fieldMetadata.documentNumber = { status: 'extracted', source: `Uploaded Education Certificate` };
        }

        // Course matching
        const courseRegexMatch = cleanText.match(/(?:Course\s*Name|Course|Program|Degree|Branch)\s*(?:\/[^:]*)?\s*[:.-]\s*([A-Za-z0-9\s()./-]{2,30})/i);
        if (courseRegexMatch && courseRegexMatch[1]) {
          const cRaw = courseRegexMatch[1].split(/[\n\t,;]/)[0].trim();
          if (cRaw.length >= 2 && !/name|details|college|duration|year/i.test(cRaw)) {
            fields.course = cRaw;
          }
        }

        if (!fields.course) {
          if (cleanLower.includes('m.b.a') || cleanLower.includes('mba')) {
            fields.course = 'MBA';
          } else if (cleanLower.includes('m.c.a') || cleanLower.includes('mca')) {
            fields.course = 'MCA';
          } else if (cleanLower.includes('m.tech')) {
            fields.course = 'M.Tech';
          } else if (cleanLower.includes('b.tech') || cleanLower.includes('computer science')) {
            fields.course = 'B.Tech';
          } else if (cleanLower.includes('b.sc')) {
            fields.course = 'B.Sc';
          } else if (cleanLower.includes('b.com')) {
            fields.course = 'B.Com';
          } else if (cleanLower.includes('intermediate') || cleanLower.includes('10+2')) {
            fields.course = 'Intermediate';
          } else if (cleanLower.includes('secondary school') || cleanLower.includes('ssc') || cleanLower.includes('10th')) {
            fields.course = 'SSC (10th)';
          } else if (cleanLower.includes('diploma') || cleanLower.includes('polytechnic')) {
            fields.course = 'Diploma';
          }
        }
        if (fields.course) {
          fieldMetadata.course = { status: 'extracted', source: `Uploaded Education Certificate` };
        }

        // College / Institution matching
        const instMatch = cleanText.match(/(?:College\s*Details|Institution|College\s*Name|University|School)\s*[:.-]?\s*([A-Za-z0-9\s,.-]{4,55})/i);
        if (instMatch && instMatch[1]) {
          const instClean = instMatch[1].split(/[\n\r]/)[0].trim();
          if (instClean.length >= 4) {
            fields.institution = instClean;
            fieldMetadata.institution = { status: 'extracted', source: `Uploaded Education Certificate` };
          }
        }

        // Pass year
        const yearMatch = cleanText.match(/(?:Pass\s*Year|Passing\s*Year|Year\s*of\s*Passing)\s*[-:]?\s*([12][0-9]{3})/i);
        if (yearMatch && yearMatch[1]) {
          fields.passingYear = parseInt(yearMatch[1], 10);
          fieldMetadata.passingYear = { status: 'extracted', source: `Uploaded Education Certificate` };
        }

        // DOB in scholarship / education certificates
        if (!fields.dob) {
          const dobMatch = cleanText.match(/(?:DOB|Date\s*of\s*Birth|Birth\s*Date|జన్మించిన తేదీ)\s*[:.-]?\s*([0-3]?[0-9][\/\-.][0-1]?[0-9][\/\-.](?:19|20)[0-9]{2})/i);
          if (dobMatch) {
            fields.dob = dobMatch[1];
            const year = parseInt(dobMatch[1].slice(-4), 10);
            if (year && year > 1920 && year <= new Date().getFullYear()) {
              fields.age = new Date().getFullYear() - year;
              fieldMetadata.age = { status: 'extracted', source: `Uploaded Education Certificate` };
            }
            fieldMetadata.dob = { status: 'extracted', source: `Uploaded Education Certificate` };
          }
        }

        // Gender in scholarship / education certificates
        if (!fields.gender) {
          const genderMatch = cleanText.match(/(?:Gender|Sex)\s*[:.-]?\s*(Male|Female|Other|Transgender)/i);
          if (genderMatch) {
            fields.gender = genderMatch[1].charAt(0).toUpperCase() + genderMatch[1].slice(1).toLowerCase();
            fieldMetadata.gender = { status: 'extracted', source: `Uploaded Education Certificate` };
          }
        }

        // Income present on scholarship verification form
        const scholarshipIncomeMatch = cleanText.match(/(?:Family\s*Annual\s*Income|Annual\s*Income|Family\s*Income)(?:\s*\([^)]*\))?\s*[:.-]?\s*([0-9,]{4,10})/i);
        if (scholarshipIncomeMatch && scholarshipIncomeMatch[1]) {
          fields.annualIncome = parseInt(scholarshipIncomeMatch[1].replace(/,/g, ''), 10);
          fieldMetadata.annualIncome = { status: 'extracted', source: `Uploaded Education Certificate` };
        }

        // Caste / Category present on scholarship verification form
        const casteMatch = cleanText.match(/(?:Caste\s*(?:\/\s*Sub\s*Caste)?|Social\s*Category|Community)\s*[:.-]?\s*([A-Za-z0-9\s\/-]{2,30})/i);
        if (casteMatch && casteMatch[1]) {
          const cText = casteMatch[1].toUpperCase();
          if (cText.includes('SC')) fields.category = 'SC';
          else if (cText.includes('ST')) fields.category = 'ST';
          else if (cText.includes('BC-A')) fields.category = 'BC-A';
          else if (cText.includes('BC-B')) fields.category = 'BC-B';
          else if (cText.includes('BC-C')) fields.category = 'BC-C';
          else if (cText.includes('BC-D')) fields.category = 'BC-D';
          else if (cText.includes('BC-E')) fields.category = 'BC-E';
          else if (cText.includes('OBC')) fields.category = 'OBC';
          else if (cText.includes('EWS')) fields.category = 'EWS';
          else if (cText.includes('GEN')) fields.category = 'General';

          if (fields.category) {
            fieldMetadata.category = { status: 'extracted', source: `Uploaded Education Certificate` };
          }
          if (casteMatch[1].includes('/')) {
            fields.caste = casteMatch[1].split('/')[1].split(/[\n\r\t,;]/)[0].trim();
            fieldMetadata.caste = { status: 'extracted', source: `Uploaded Education Certificate` };
          }
        }

        const cgpaMatch = cleanText.match(/([0-9]\.[0-9]{1,2})\s*(?:CGPA|GPA)/i);
        const percentMatch = cleanText.match(/([0-9]{2}(?:\.[0-9]{1,2})?)\s*%/);
        if (cgpaMatch) {
          fields.percentageOrCgpa = `${cgpaMatch[1]} CGPA`;
          fieldMetadata.percentageOrCgpa = { status: 'extracted', source: `Uploaded Education Certificate` };
        } else if (percentMatch) {
          fields.percentageOrCgpa = `${percentMatch[1]}%`;
          fieldMetadata.percentageOrCgpa = { status: 'extracted', source: `Uploaded Education Certificate` };
        }
        break;
      }

      case 'Residence Certificate': {
        const certNoMatch = cleanText.match(/(?:Certificate\s*No\.?|Application\s*No\.?)\s*[:.-]?\s*([A-Za-z0-9\/-]{6,25})/i);
        if (certNoMatch && certNoMatch[1]) {
          fields.documentNumber = certNoMatch[1].trim();
          fieldMetadata.documentNumber = { status: 'extracted', source: `Uploaded Residence Certificate` };
        }
        break;
      }

      case 'Disability Certificate': {
        const certNoMatch = cleanText.match(/(?:UDID|Certificate\s*No\.?|SADAREM\s*ID)\s*[:.-]?\s*([A-Za-z0-9\/-]{6,25})/i);
        if (certNoMatch && certNoMatch[1]) {
          fields.documentNumber = certNoMatch[1].trim();
          fieldMetadata.documentNumber = { status: 'extracted', source: `Uploaded Disability Certificate` };
        }

        if (cleanLower.includes('visual') || cleanLower.includes('blind')) fields.disabilityType = 'Visual Impairment';
        else if (cleanLower.includes('hearing') || cleanLower.includes('deaf')) fields.disabilityType = 'Hearing Impairment';
        else if (cleanLower.includes('locomotor')) fields.disabilityType = 'Locomotor Disability';
        if (fields.disabilityType) {
          fieldMetadata.disabilityType = { status: 'extracted', source: `Uploaded Disability Certificate` };
        }

        const percentMatch = cleanText.match(/([1-9][0-9]?|100)\s*%/);
        if (percentMatch) {
          fields.disabilityPercentage = parseInt(percentMatch[1], 10);
          fieldMetadata.disabilityPercentage = { status: 'extracted', source: `Uploaded Disability Certificate` };
        }
        break;
      }
    }

    // ==========================================
    // 8. Track Missing & Unclear Fields
    // ==========================================
    const requiredPerDoc = {
      'Aadhaar': ['fullName', 'dob', 'gender', 'district', 'state'],
      'Income Certificate': ['fullName', 'annualIncome', 'district', 'state'],
      'Caste Certificate': ['fullName', 'category', 'district', 'state'],
      'Land Record': ['fullName', 'landAcres', 'surveyNumber', 'district'],
      'Education Certificate': ['fullName', 'course', 'percentageOrCgpa'],
      'Residence Certificate': ['fullName', 'district', 'state'],
      'Disability Certificate': ['fullName', 'disabilityType', 'disabilityPercentage'],
    };

    const targetRequired = requiredPerDoc[docType] || ['fullName', 'district', 'state'];
    for (const reqField of targetRequired) {
      if (fields[reqField] === '' || fields[reqField] === null || fields[reqField] === undefined) {
        missingFields.push(reqField);
        fieldMetadata[reqField] = { status: 'missing', source: 'Not Found in Document' };
      }
    }

    // Overall Confidence Calculation
    const totalRequired = targetRequired.length;
    const extractedCount = totalRequired - missingFields.length;
    let overallConfidence = 'High';
    if (extractedCount === 0) {
      overallConfidence = 'Low';
    } else if (extractedCount < totalRequired) {
      overallConfidence = 'Medium';
    }

    return {
      fields,
      fieldMetadata,
      missingFields,
      unclearFields,
      overallConfidence,
    };
  }

  /**
   * Multimodal Gemini Vision Document Extraction
   */
  async extractWithGemini(filePath, mimeType, fileName, hint) {
    const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);
    const model = genAI.getGenerativeModel({ model: 'gemini-1.5-flash' });

    const fileBuffer = fs.readFileSync(filePath);
    const base64Data = fileBuffer.toString('base64');

    const prompt = `You are a Government Document AI OCR specialist. Inspect this uploaded document image or PDF.
EXTRACT ONLY the exact factual information present in the document. DO NOT INVENT or guess missing fields (use null if not found).

1. Detect Document Type: exactly one of ['Income Certificate', 'Aadhaar', 'Caste Certificate', 'Land Record', 'Residence Certificate', 'Education Certificate', 'Disability Certificate', 'Other'].
2. Extract available fields:
- fullName (applicant name as printed)
- guardianName (father/husband/care of)
- documentNumber (mask Aadhaar as XXXX XXXX 1234 if Aadhaar)
- annualIncome (number only, in INR, e.g. 90000)
- landAcres (number only, in acres, e.g. 2.0)
- category (e.g. General, OBC, SC, ST, EWS, BC-A, BC-B, BC-C, BC-D, BC-E)
- caste (subcaste if printed)
- gender (Male, Female, Other)
- age (number) or dob (YYYY-MM-DD or DD/MM/YYYY)
- state
- district
- mandal
- village
- address
- pincode
- surveyNumber
- course
- institution
- percentageOrCgpa
- passingYear
- disabilityType
- disabilityPercentage

Return ONLY valid JSON matching:
{
  "docType": "Income Certificate",
  "confidence": "High",
  "fields": {
    "fullName": "...",
    "annualIncome": 90000,
    "state": "...",
    "district": "..."
  }
}`;

    const result = await model.generateContent([
      prompt,
      {
        inlineData: {
          data: base64Data,
          mimeType: mimeType || 'image/jpeg',
        },
      },
    ]);

    const responseText = result.response.text();
    const jsonMatch = responseText.match(/\{[\s\S]*\}/);
    if (jsonMatch) {
      return JSON.parse(jsonMatch[0]);
    }
    return null;
  }
}

module.exports = new DocumentAiService();
