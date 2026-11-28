const Document = require('../models/Document');
const User = require('../models/User');
const documentVerificationAgent = require('../services/agents/documentVerificationAgent');
const memoryStore = require('../config/memoryStore');
const { isMongoConnected } = require('../config/db');

// @desc    Upload citizen supporting document and extract fields via real OCR
// @route   POST /api/documents/upload
// @access  Private
exports.uploadDocument = async (req, res) => {
  try {
    const { docType, docSide } = req.body;
    const file = req.file;

    if (!file) {
      return res.status(400).json({ success: false, message: 'No file was uploaded. Please attach a PDF or image file.' });
    }

    const user = req.user;
    const profile = user.profile || {};

    // Execute Document Verification Agent & OCR
    const verificationResult = await documentVerificationAgent.verifyDocument(
      docType || '',
      {
        filePath: file.path,
        originalFileName: file.originalname,
        mimeType: file.mimetype,
        size: file.size,
      },
      profile,
      user.fullName || '',
      docSide || 'Both'
    );

    const detectedDocType = verificationResult.detectedType || docType || 'Other';
    const detectedDocSide = verificationResult.detectedSide || docSide || 'Both';

    const docPayload = {
      userId: user._id,
      docType: detectedDocType,
      docSide: detectedDocSide,
      originalFileName: file.originalname,
      fileUrl: `/uploads/${file.filename}`,
      fileSize: file.size,
      mimeType: file.mimetype,
      verificationStatus: verificationResult.verificationStatus || 'Information Extracted',
      extractedData: verificationResult.extractedData || {},
      fieldMetadata: verificationResult.fieldMetadata || {},
      missingFields: verificationResult.missingFields || [],
      unclearFields: verificationResult.unclearFields || [],
      mismatchReport: verificationResult.mismatchReport || [],
      uploadedAt: new Date(),
    };

    let savedDoc = null;
    if (isMongoConnected()) {
      savedDoc = await Document.create(docPayload);
    } else {
      savedDoc = {
        _id: memoryStore.generateId(),
        ...docPayload,
      };
      memoryStore.documents.push(savedDoc);
    }

    return res.status(201).json({
      success: true,
      message: verificationResult.summary,
      document: savedDoc,
      verification: verificationResult,
      isTypeMismatch: verificationResult.isTypeMismatch || false,
      isNameMismatch: verificationResult.isNameMismatch || false,
      isTypeConfirmed: verificationResult.isTypeConfirmed !== false,
      expectedType: docType || 'Other',
      detectedType: detectedDocType,
      detectedSide: detectedDocSide,
      registeredName: user.fullName || '',
      extractedName: verificationResult.extractedData?.fullName || '',
      extractedFields: verificationResult.extractedData || {},
      fieldMetadata: verificationResult.fieldMetadata || {},
      missingFields: verificationResult.missingFields || [],
      unclearFields: verificationResult.unclearFields || [],
      mismatches: verificationResult.mismatchReport || [],
    });
  } catch (error) {
    console.error('Upload document error:', error);
    res.status(500).json({ success: false, message: 'Server error during document upload.', error: error.message });
  }
};

// @desc    Confirm extracted fields and auto-fill user profile
// @route   POST /api/documents/confirm-autofill
// @access  Private
exports.confirmAutofill = async (req, res) => {
  try {
    const { documentId, confirmedFields, docType, userEditedFields = [] } = req.body;
    const user = req.user;

    if (!confirmedFields) {
      return res.status(400).json({ success: false, message: 'No confirmed fields provided.' });
    }

    let targetUser = user;
    if (isMongoConnected()) {
      targetUser = await User.findById(user._id);
    } else {
      targetUser = memoryStore.users.find((u) => u._id.toString() === user._id.toString()) || user;
    }

    if (!targetUser.profile) {
      targetUser.profile = {};
    }
    if (!targetUser.profile.verifiedSources) {
      targetUser.profile.verifiedSources = {};
    }
    if (!targetUser.profile.certificateNumbers) {
      targetUser.profile.certificateNumbers = {};
    }

    const typeName = `Uploaded ${docType || 'Document'}`;
    const getSource = (fieldName) => {
      if (Array.isArray(userEditedFields) && userEditedFields.includes(fieldName)) {
        return 'User Confirmed';
      }
      return typeName;
    };

    // Auto-fill confirmed fields and attribute sources
    if (confirmedFields.fullName && confirmedFields.fullName.trim()) {
      targetUser.fullName = confirmedFields.fullName.trim();
      targetUser.profile.verifiedSources.fullName = getSource('fullName');
    }

    if (confirmedFields.annualIncome !== undefined && confirmedFields.annualIncome !== null && confirmedFields.annualIncome !== '') {
      targetUser.profile.annualIncome = parseInt(confirmedFields.annualIncome, 10);
      targetUser.profile.verifiedSources.annualIncome = getSource('annualIncome');
      if (confirmedFields.documentNumber) {
        targetUser.profile.certificateNumbers.incomeCertNo = confirmedFields.documentNumber;
      }
    }

    if (confirmedFields.landAcres !== undefined && confirmedFields.landAcres !== null && confirmedFields.landAcres !== '') {
      targetUser.profile.landAcres = parseFloat(confirmedFields.landAcres);
      targetUser.profile.verifiedSources.landAcres = getSource('landAcres');
      if (confirmedFields.documentNumber) {
        targetUser.profile.certificateNumbers.landPassbookNo = confirmedFields.documentNumber;
      }
    }

    if (confirmedFields.category && confirmedFields.category.trim()) {
      targetUser.profile.category = confirmedFields.category.trim();
      targetUser.profile.verifiedSources.category = getSource('category');
      if (confirmedFields.documentNumber) {
        targetUser.profile.certificateNumbers.casteCertNo = confirmedFields.documentNumber;
      }
    }

    if (confirmedFields.state && confirmedFields.state.trim()) {
      targetUser.profile.state = confirmedFields.state.trim();
      targetUser.profile.verifiedSources.state = getSource('state');
    }

    if (confirmedFields.district && confirmedFields.district.trim()) {
      targetUser.profile.district = confirmedFields.district.trim();
      targetUser.profile.verifiedSources.district = getSource('district');
    }

    if (confirmedFields.mandal && confirmedFields.mandal.trim()) {
      targetUser.profile.mandal = confirmedFields.mandal.trim();
      targetUser.profile.verifiedSources.mandal = getSource('mandal');
    }

    if (confirmedFields.village && confirmedFields.village.trim()) {
      targetUser.profile.village = confirmedFields.village.trim();
      targetUser.profile.verifiedSources.village = getSource('village');
    }

    if (confirmedFields.gender && confirmedFields.gender.trim()) {
      targetUser.profile.gender = confirmedFields.gender.trim();
      targetUser.profile.verifiedSources.gender = getSource('gender');
    }

    if (confirmedFields.age !== undefined && confirmedFields.age !== null && confirmedFields.age !== '') {
      targetUser.profile.age = parseInt(confirmedFields.age, 10);
      targetUser.profile.verifiedSources.age = getSource('age');
      if (targetUser.profile.age >= 60) {
        targetUser.profile.isSeniorCitizen = true;
      }
    }

    if (confirmedFields.occupation && confirmedFields.occupation.trim()) {
      targetUser.profile.occupation = confirmedFields.occupation.trim();
      targetUser.profile.verifiedSources.occupation = getSource('occupation');
    }

    if (confirmedFields.course && confirmedFields.course.trim()) {
      targetUser.profile.occupation = 'Student';
      targetUser.profile.isStudent = true;
      targetUser.profile.verifiedSources.course = getSource('course');
      targetUser.profile.verifiedSources.occupation = getSource('occupation');
      if (confirmedFields.documentNumber) {
        targetUser.profile.certificateNumbers.educationCertNo = confirmedFields.documentNumber;
      }
    }

    if (confirmedFields.disabilityPercentage) {
      targetUser.profile.isDifferentlyAbled = true;
      targetUser.profile.verifiedSources.disability = getSource('disability');
    }

    if (docType === 'Aadhaar') {
      const fullNum = confirmedFields.fullAadhaarNumber || confirmedFields.documentNumber || '';
      const cleanDigits = fullNum.replace(/\D/g, '');
      targetUser.profile.certificateNumbers.aadhaarFull = fullNum;
      targetUser.profile.certificateNumbers.aadhaarMasked = cleanDigits.length >= 4 
        ? `XXXX XXXX ${cleanDigits.slice(-4)}` 
        : (confirmedFields.maskedAadhaar || 'XXXX XXXX 1234');
      targetUser.profile.verifiedSources.aadhaar = 'Uploaded Aadhaar';
    }

    // Recalculate completion percentage
    let completion = 20;
    if (targetUser.fullName) completion += 10;
    if (targetUser.profile.age) completion += 10;
    if (targetUser.profile.gender) completion += 10;
    if (targetUser.profile.state) completion += 10;
    if (targetUser.profile.district) completion += 10;
    if (targetUser.profile.occupation) completion += 10;
    if (targetUser.profile.annualIncome !== null && targetUser.profile.annualIncome !== undefined) completion += 10;
    if (targetUser.profile.category) completion += 10;
    targetUser.profile.completionPercentage = Math.min(100, completion);

    if (isMongoConnected()) {
      await targetUser.save();
    }

    // Update document record status to Verified for Eligibility
    if (documentId) {
      if (isMongoConnected()) {
        await Document.findByIdAndUpdate(documentId, {
          verificationStatus: 'Verified for Eligibility',
          mismatchReport: [],
        });
      } else {
        const d = memoryStore.documents.find((doc) => doc._id.toString() === documentId.toString());
        if (d) {
          d.verificationStatus = 'Verified for Eligibility';
          d.mismatchReport = [];
        }
      }
    }

    return res.json({
      success: true,
      message: 'Your profile has been successfully updated with verified document details.',
      user: {
        id: targetUser._id,
        fullName: targetUser.fullName,
        email: targetUser.email,
        mobile: targetUser.mobile,
        role: targetUser.role,
        language: targetUser.language,
        profile: targetUser.profile,
      },
    });
  } catch (error) {
    console.error('Confirm autofill error:', error);
    res.status(500).json({ success: false, message: 'Error updating profile with document details.', error: error.message });
  }
};

// @desc    Get all documents for logged-in citizen
// @route   GET /api/documents
// @access  Private
exports.getDocuments = async (req, res) => {
  try {
    const user = req.user;
    let documents = [];

    if (isMongoConnected()) {
      documents = await Document.find({ userId: user._id }).sort({ uploadedAt: -1 }).lean();
    } else {
      documents = memoryStore.documents.filter((d) => d.userId?.toString() === user._id.toString());
    }

    return res.json({
      success: true,
      count: documents.length,
      data: documents,
    });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Error retrieving documents.', error: error.message });
  }
};

// @desc    Re-verify a document against updated profile
// @route   POST /api/documents/verify
// @access  Private
exports.verifyDocument = async (req, res) => {
  try {
    const { documentId } = req.body;
    const user = req.user;

    let doc = null;
    if (isMongoConnected()) {
      doc = await Document.findOne({ _id: documentId, userId: user._id });
    } else {
      doc = memoryStore.documents.find((d) => d._id?.toString() === documentId && d.userId?.toString() === user._id.toString());
    }

    if (!doc) {
      return res.status(404).json({ success: false, message: 'Document not found.' });
    }

    const verificationResult = await documentVerificationAgent.verifyDocument(
      doc.docType,
      { originalFileName: doc.originalFileName },
      user.profile || {},
      user.fullName || '',
      doc.docSide || 'Both'
    );

    doc.verificationStatus = verificationResult.verificationStatus;
    doc.extractedData = verificationResult.extractedData;
    doc.mismatchReport = verificationResult.mismatchReport;

    if (isMongoConnected()) {
      await doc.save();
    }

    return res.json({
      success: true,
      message: verificationResult.summary,
      document: doc,
      verification: verificationResult,
    });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Error verifying document.', error: error.message });
  }
};

// @desc    Delete document
// @route   DELETE /api/documents/:id
// @access  Private
exports.deleteDocument = async (req, res) => {
  try {
    const { id } = req.params;
    const user = req.user;

    if (isMongoConnected()) {
      const doc = await Document.findOneAndDelete({ _id: id, userId: user._id });
      if (!doc) {
        return res.status(404).json({ success: false, message: 'Document not found.' });
      }
    } else {
      const idx = memoryStore.documents.findIndex((d) => d._id.toString() === id.toString() && d.userId?.toString() === user._id.toString());
      if (idx === -1) {
        return res.status(404).json({ success: false, message: 'Document not found.' });
      }
      memoryStore.documents.splice(idx, 1);
    }

    return res.json({ success: true, message: 'Document removed from citizen locker.' });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Error deleting document.', error: error.message });
  }
};
