/**
 * Document Verification Agent
 * Parses uploaded documents with DocumentAiService (OCR / PDF Parser / Multimodal),
 * compares extracted values against citizen profile, detects discrepancies,
 * tracks field confidence, and attributes verified information sources.
 */

const documentAiService = require('../ocr/documentAiService');

class DocumentVerificationAgent {
  /**
   * Verify an uploaded document against citizen profile and registered signup name
   */
  async verifyDocument(docTypeHint, fileInfo, profile = {}, userFullName = '', docSideHint = 'Both') {
    const userContext = {
      fullName: userFullName || profile.fullName || '',
      state: profile.state || '',
      district: profile.district || '',
      gender: profile.gender || '',
      age: profile.age || null,
      annualIncome: profile.annualIncome || null,
      landAcres: profile.landAcres || null,
      category: profile.category || '',
    };

    const ocrResult = await documentAiService.processDocument(
      fileInfo.filePath,
      fileInfo.originalFileName,
      fileInfo.mimeType,
      docTypeHint,
      docSideHint,
      userContext
    );

    const docType = ocrResult.detectedType || docTypeHint || 'Other';
    const extractedData = ocrResult.extractedFields || {};
    const fieldMetadata = ocrResult.fieldMetadata || {};
    const missingFields = ocrResult.missingFields || [];
    const unclearFields = ocrResult.unclearFields || [];
    const mismatchReport = [];

    const isTypeMismatch = Boolean(
      docTypeHint &&
      docTypeHint !== 'Other' &&
      ocrResult.detectedType &&
      ocrResult.detectedType !== 'Other' &&
      ocrResult.detectedType.toLowerCase() !== docTypeHint.toLowerCase()
    );

    // 0. Check Document Type Mismatch
    if (isTypeMismatch) {
      mismatchReport.push({
        field: 'Document Type Mismatch',
        profileValue: `Target Slot: ${docTypeHint}`,
        documentValue: `Detected Document: ${ocrResult.detectedType}`,
        severity: 'Error',
        isCategoryMismatch: true,
        message: `Incorrect Document Uploaded: You selected the "${docTypeHint}" slot, but the uploaded document was identified as "${ocrResult.detectedType}".`,
        expectedType: docTypeHint,
        detectedType: ocrResult.detectedType,
      });
    }

    // 1. Check Full Name Mismatch (Signup Full Name vs Document Full Name)
    let isNameMismatch = false;
    const registeredName = userFullName || profile.fullName || '';
    if (registeredName && extractedData.fullName) {
      const normalize = (name) =>
        name
          .toLowerCase()
          .replace(/^(mr\.|ms\.|mrs\.|sri\.|smt\.|dr\.|shri\.|kumari\.|late\.|mr|ms|mrs|sri|smt|dr|shri|kumari|late)\s+/i, '')
          .replace(/[^a-z0-9\s]/g, '')
          .replace(/\s+/g, ' ')
          .trim();

      const normReg = normalize(registeredName);
      const normDoc = normalize(extractedData.fullName);

      if (normReg && normDoc && normReg !== normDoc) {
        const regTokens = normReg.split(' ').filter((t) => t.length > 1);
        const docTokens = normDoc.split(' ').filter((t) => t.length > 1);
        const hasOverlap = regTokens.some((t) => docTokens.includes(t));

        if (!hasOverlap) {
          isNameMismatch = true;
          mismatchReport.push({
            field: 'Full Name Mismatch',
            profileValue: `Registered Citizen: ${registeredName}`,
            documentValue: `Document Holder: ${extractedData.fullName}`,
            severity: 'Error',
            isNameMismatch: true,
            message: `Full Name Mismatch Error: The name on this document ("${extractedData.fullName}") does not match your registered signup name ("${registeredName}"). Government welfare schemes require identity documents to belong to the applicant.`,
          });
        }
      }
    }

    // Compare Extracted Data with Citizen Profile
    // 2. Income Check
    if (
      docType === 'Income Certificate' &&
      extractedData.annualIncome !== null &&
      extractedData.annualIncome !== undefined &&
      profile.annualIncome !== null &&
      profile.annualIncome !== undefined
    ) {
      const diff = Math.abs(extractedData.annualIncome - profile.annualIncome);
      if (diff > 5000) {
        mismatchReport.push({
          field: 'Annual Income',
          fieldName: 'annualIncome',
          profileValue: `₹${Number(profile.annualIncome).toLocaleString('en-IN')}`,
          documentValue: `₹${Number(extractedData.annualIncome).toLocaleString('en-IN')}`,
          rawProfileValue: profile.annualIncome,
          rawDocumentValue: extractedData.annualIncome,
          severity: 'Warning',
          message: `Current profile income (₹${Number(profile.annualIncome).toLocaleString('en-IN')}) differs from Income Certificate (₹${Number(extractedData.annualIncome).toLocaleString('en-IN')}).`,
          canOverwrite: true,
          suggestedValue: extractedData.annualIncome,
        });
      }
    }

    // 3. Land Record Check
    if (
      docType === 'Land Record' &&
      extractedData.landAcres !== null &&
      extractedData.landAcres !== undefined &&
      profile.landAcres !== null &&
      profile.landAcres !== undefined
    ) {
      if (Math.abs(extractedData.landAcres - profile.landAcres) > 0.1) {
        mismatchReport.push({
          field: 'Land Ownership (Acres)',
          fieldName: 'landAcres',
          profileValue: `${profile.landAcres} acres`,
          documentValue: `${extractedData.landAcres} acres`,
          rawProfileValue: profile.landAcres,
          rawDocumentValue: extractedData.landAcres,
          severity: 'Warning',
          message: `Current profile land (${profile.landAcres} acres) differs from Land Record (${extractedData.landAcres} acres).`,
          canOverwrite: true,
          suggestedValue: extractedData.landAcres,
        });
      }
    }

    // 4. Social Category Check
    if (docType === 'Caste Certificate' && extractedData.category && profile.category) {
      if (extractedData.category.toLowerCase() !== profile.category.toLowerCase()) {
        mismatchReport.push({
          field: 'Social Category',
          fieldName: 'category',
          profileValue: profile.category,
          documentValue: extractedData.category,
          rawProfileValue: profile.category,
          rawDocumentValue: extractedData.category,
          severity: 'Warning',
          message: `Current profile category (${profile.category}) differs from Caste Certificate (${extractedData.category}).`,
          canOverwrite: true,
          suggestedValue: extractedData.category,
        });
      }
    }

    // 5. State / District Check
    if (extractedData.district && profile.district && extractedData.district.toLowerCase() !== profile.district.toLowerCase()) {
      mismatchReport.push({
        field: 'District',
        fieldName: 'district',
        profileValue: profile.district,
        documentValue: extractedData.district,
        rawProfileValue: profile.district,
        rawDocumentValue: extractedData.district,
        severity: 'Warning',
        message: `Current profile district (${profile.district}) differs from document location (${extractedData.district}).`,
        canOverwrite: true,
        suggestedValue: extractedData.district,
      });
    }

    let verificationStatus = 'Information Extracted';
    if (isTypeMismatch || isNameMismatch || ocrResult.confidence === 'Low') {
      verificationStatus = 'Needs Review';
    }

    let summary = `✓ ${docType} successfully read.`;
    if (isTypeMismatch) {
      summary = `❌ Document Type Mismatch: Uploaded file is an ${ocrResult.detectedType}, but you selected ${docTypeHint}.`;
    } else if (isNameMismatch) {
      summary = `❌ Full Name Mismatch Error: Document name ("${extractedData.fullName}") does not match registered name ("${registeredName}").`;
    } else if (mismatchReport.length > 0) {
      summary = `⚠️ ${docType} read with ${mismatchReport.length} profile difference(s) detected.`;
    }

    return {
      success: true,
      docType,
      detectedType: ocrResult.detectedType,
      isTypeConfirmed: ocrResult.isTypeConfirmed,
      detectedSide: ocrResult.detectedSide,
      confidence: ocrResult.confidence,
      verificationStatus,
      isTypeMismatch,
      isNameMismatch,
      extractedData,
      fieldMetadata,
      missingFields,
      unclearFields,
      mismatchReport,
      summary,
      registeredName,
      extractedName: extractedData.fullName || '',
    };
  }
}

module.exports = new DocumentVerificationAgent();
