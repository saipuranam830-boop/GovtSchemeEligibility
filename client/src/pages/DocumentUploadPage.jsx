import { useState, useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { documentApi } from '../services/api';
import { DigiLockerCard } from '../components/digilocker/DigiLockerCard';
import {
  UploadCloud,
  CheckCircle2,
  AlertTriangle,
  XCircle,
  Trash2,
  Info,
  RefreshCw,
  Eye,
  EyeOff,
  Edit3,
  Check,
  Sparkles,
  ArrowRight,
  FileWarning,
} from 'lucide-react';

export const DocumentUploadPage = () => {
  const { user, updateUser } = useAuth();
  const fileInputRef = useRef(null);

  const [documents, setDocuments] = useState([]);
  const [uploading, setUploading] = useState(false);
  const [readingStep, setReadingStep] = useState(0); // 0: idle, 1: uploaded, 2: reading, 3: extracted

  // Target document type for upload/replace
  const [selectedDocType, setSelectedDocType] = useState('Income Certificate');
  const [selectedDocSide, setSelectedDocSide] = useState('Both');

  // Extraction Modal State
  const [extractionModalOpen, setExtractionModalOpen] = useState(false);
  const [missingFields, setMissingFields] = useState([]);
  const [detectedDocType, setDetectedDocType] = useState('');
  const [isTypeConfirmed, setIsTypeConfirmed] = useState(true);
  const [detectedDocSide, setDetectedDocSide] = useState('Both');
  const [currentUploadedDoc, setCurrentUploadedDoc] = useState(null);
  const [isEditingExtracted, setIsEditingExtracted] = useState(false);
  const [editableFields, setEditableFields] = useState({});
  const [userEditedFields, setUserEditedFields] = useState([]);
  const [mismatches, setMismatches] = useState([]);
  const [mismatchSelections, setMismatchSelections] = useState({});
  const [typeMismatchInfo, setTypeMismatchInfo] = useState(null);
  const [nameMismatchInfo, setNameMismatchInfo] = useState(null);

  // Aadhaar Display Open/Close Toggles
  const [showFullAadhaarExtraction, setShowFullAadhaarExtraction] = useState(false);
  const [showFullAadhaarDetails, setShowFullAadhaarDetails] = useState(false);

  // View Details Modal State
  const [viewDetailsDoc, setViewDetailsDoc] = useState(null);

  // Alert Notifications
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  // Defined Core Government Document Slots
  const documentSlots = [
    {
      type: 'Aadhaar',
      title: 'Aadhaar Card (Front & Back)',
      desc: 'National identity & age proof for e-KYC (Front) and address / domicile verification (Back).',
      iconText: '🪪',
      extractableFields: ['Full Name', 'Age / DOB', 'Gender', 'Address (Back)', 'Masked Aadhaar (XXXX XXXX 1234)'],
    },
    {
      type: 'Income Certificate',
      title: 'Income Certificate',
      desc: 'Revenue authority certified annual family income for economic welfare thresholds.',
      iconText: '💰',
      extractableFields: ['Applicant Name', 'Annual Family Income (₹)', 'District', 'State', 'Certificate No.'],
    },
    {
      type: 'Caste Certificate',
      title: 'Caste / Community Certificate',
      desc: 'Certified social category proof for reservation & designated community welfare schemes.',
      iconText: '📜',
      extractableFields: ['Applicant Name', 'Social Category (SC/ST/OBC/BC-C/EWS)', 'District', 'Issue Date'],
    },
    {
      type: 'Land Record',
      title: 'Land Record / Passbook',
      desc: 'Pattadar Passbook / Dharani / RoR Pahani extract for agricultural & crop input schemes.',
      iconText: '🌾',
      extractableFields: ['Land Owner Name', 'Cultivable Acreage', 'Survey / Khata No.', 'Village', 'District'],
    },
    {
      type: 'Residence Certificate',
      title: 'Residence / Domicile Certificate',
      desc: 'State residency proof for state-exclusive welfare grants and regional benefits.',
      iconText: '🏠',
      extractableFields: ['Resident Name', 'State', 'District', 'Mandal / Village'],
    },
    {
      type: 'Education Certificate',
      title: 'Education Certificate / Marksheet',
      desc: 'Degree / B.Tech / Intermediate mark sheet for scholarship and youth education grants.',
      iconText: '🎓',
      extractableFields: ['Student Name', 'Course / Degree', 'Institution', 'CGPA / Percentage', 'Year'],
    },
    {
      type: 'Disability Certificate',
      title: 'Disability Certificate (PwD)',
      desc: 'Medical board certified disability document for specialized accessibility assistance.',
      iconText: '♿',
      extractableFields: ['Beneficiary Name', 'Disability Type', 'Disability Percentage (%)'],
    },
  ];

  const fetchDocs = async () => {
    try {
      const res = await documentApi.getDocuments();
      if (res.data.success) {
        setDocuments(res.data.data || []);
      }
    } catch (err) {
      console.error('Error fetching documents:', err);
    }
  };

  useEffect(() => {
    fetchDocs();
  }, []);

  // Trigger File Picker for a specific document slot and side (Front / Back / Both)
  const handleSlotUploadClick = (slotType, replaceDocId = null, side = 'Both') => {
    setSelectedDocType(slotType);
    setSelectedDocSide(side);
    setTypeMismatchInfo(null);
    setNameMismatchInfo(null);
    setUserEditedFields([]);
    setMessage('');
    setError('');
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
      fileInputRef.current.click();
    }
  };

  // Handle File Selection and execute automatic OCR pipeline
  const handleFileSelected = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setMessage('');
    setError('');
    setTypeMismatchInfo(null);
    setNameMismatchInfo(null);
    setUserEditedFields([]);
    setUploading(true);
    setReadingStep(1); // Uploaded

    try {
      const formData = new FormData();
      formData.append('docType', selectedDocType);
      formData.append('docSide', selectedDocSide || 'Both');
      formData.append('document', file);

      setTimeout(() => setReadingStep(2), 500);

      const res = await documentApi.upload(formData);

      if (res.data.success) {
        const doc = res.data.document;
        const detected = res.data.detectedType || doc.docType || selectedDocType;
        const confirmedType = res.data.isTypeConfirmed !== false;
        const side = res.data.detectedSide || doc.docSide || selectedDocSide || 'Both';
        const extracted = res.data.extractedFields || doc.extractedData || {};
        const missing = res.data.missingFields || doc.missingFields || [];
        const mismatchesList = res.data.mismatches || [];

        const isMismatch = res.data.isTypeMismatch || (
          selectedDocType &&
          selectedDocType !== 'Other' &&
          detected &&
          detected !== 'Other' &&
          detected.toLowerCase() !== selectedDocType.toLowerCase()
        );
        const isNameMismatch = res.data.isNameMismatch || false;

        setCurrentUploadedDoc(doc);
        setDetectedDocType(detected);
        setIsTypeConfirmed(confirmedType);
        setDetectedDocSide(side);
        setMissingFields(missing);
        setMismatches(mismatchesList);

        if (isMismatch) {
          setTypeMismatchInfo({
            expectedType: selectedDocType,
            detectedType: detected,
          });
          setError(`Document Type Mismatch Error: You uploaded an ${detected} into the ${selectedDocType} slot.`);
        } else {
          setTypeMismatchInfo(null);
        }

        if (isNameMismatch) {
          setNameMismatchInfo({
            registeredName: res.data.registeredName || user?.fullName || 'Citizen User',
            extractedName: res.data.extractedName || extracted.fullName || 'Unknown Document Holder',
          });
          setError(`Full Name Mismatch Error: The name on this document ("${res.data.extractedName || extracted.fullName}") does not match your registered signup name ("${res.data.registeredName || user?.fullName}").`);
        } else {
          setNameMismatchInfo(null);
        }

        // Initialize editable fields with extracted or empty values
        setEditableFields({
          fullName: extracted.fullName || '',
          guardianName: extracted.guardianName || '',
          address: extracted.address || '',
          annualIncome: extracted.annualIncome !== null && extracted.annualIncome !== undefined ? extracted.annualIncome : '',
          landAcres: extracted.landAcres !== null && extracted.landAcres !== undefined ? extracted.landAcres : '',
          category: extracted.category || '',
          state: extracted.state || '',
          district: extracted.district || '',
          mandal: extracted.mandal || '',
          village: extracted.village || '',
          age: extracted.age || '',
          gender: extracted.gender || '',
          occupation: extracted.occupation || '',
          course: extracted.course || '',
          documentNumber: extracted.documentNumber || '',
          disabilityPercentage: extracted.disabilityPercentage || '',
        });

        // Initialize mismatch choices to document values by default
        const initChoices = {};
        mismatchesList.forEach((m) => {
          if (m.fieldName) {
            initChoices[m.fieldName] = 'document';
          }
        });
        setMismatchSelections(initChoices);

        setReadingStep(3);
        setExtractionModalOpen(true);
        setIsEditingExtracted(false);
        fetchDocs();
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Error processing document through OCR engine.');
    } finally {
      setUploading(false);
      setReadingStep(0);
    }
  };

  // Handle Mismatch Radio Choice Selection
  const handleMismatchChoice = (fieldName, choice, documentVal, profileVal) => {
    setMismatchSelections({ ...mismatchSelections, [fieldName]: choice });
    const chosenVal = choice === 'document' ? documentVal : profileVal;
    setEditableFields({ ...editableFields, [fieldName]: chosenVal });
  };

  // Track field edits by user
  const handleFieldChange = (fieldName, value) => {
    setEditableFields({ ...editableFields, [fieldName]: value });
    if (!userEditedFields.includes(fieldName)) {
      setUserEditedFields([...userEditedFields, fieldName]);
    }
  };

  // Confirm extracted data & auto-fill profile
  const handleConfirmAutofill = async (customFields = null) => {
    const fieldsToSubmit = customFields || editableFields;
    try {
      const res = await documentApi.confirmAutofill({
        documentId: currentUploadedDoc?._id || currentUploadedDoc?.id,
        confirmedFields: fieldsToSubmit,
        docType: detectedDocType || selectedDocType,
        userEditedFields,
      });

      if (res.data.success) {
        updateUser(res.data.user);
        setMessage('Your citizen profile has been successfully updated with verified document details.');
        setExtractionModalOpen(false);
        fetchDocs();
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Error auto-filling profile.');
    }
  };

  // Delete Document
  const handleDelete = async (id) => {
    if (!window.confirm('Are you sure you want to remove this document from your locker?')) return;
    try {
      await documentApi.deleteDocument(id);
      fetchDocs();
      setMessage('Document removed from locker.');
    } catch (err) {
      setError('Error deleting document.');
    }
  };

  // Check which documents are uploaded
  const getSlotDoc = (slotType) => {
    return documents.find(
      (d) =>
        d.docType?.toLowerCase() === slotType.toLowerCase() ||
        (slotType === 'Land Record' && d.docType?.toLowerCase().includes('land')) ||
        (slotType === 'Aadhaar' && d.docType?.toLowerCase().includes('aadhaar'))
    );
  };

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8 animate-fade-in">
      {/* Hidden File Input supporting JPG, JPEG, PNG, PDF */}
      <input
        type="file"
        ref={fileInputRef}
        onChange={handleFileSelected}
        accept=".pdf,.jpg,.jpeg,.png,.webp"
        className="hidden"
      />

      {/* Header Banner */}
      <div className="gov-card p-6 border-l-4 border-l-blue-900 bg-white shadow-sm flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900">
            Document Locker & Auto-Extraction
          </h1>
          <p className="text-xs text-slate-500 mt-1 max-w-2xl">
            Upload your official government certificates (JPG, PNG, PDF). Our Document AI & OCR reads the physical file, extracts certified values, verifies consistency, auto-fills your profile, and powers deterministic eligibility checks.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Link
            to="/schemes"
            className="px-4 py-2.5 rounded-xl bg-blue-900 hover:bg-blue-950 text-white text-xs font-bold transition-all shadow-md flex items-center gap-2"
          >
            <Sparkles className="w-4 h-4 text-amber-400" />
            <span>Check My Eligibility</span>
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>
      </div>

      {/* Notifications */}
      {message && (
        <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-300 text-xs text-emerald-900 font-semibold flex items-center gap-2 animate-fade-in">
          <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
          <span>{message}</span>
        </div>
      )}

      {error && (
        <div className="p-4 rounded-xl bg-red-50 border border-red-300 text-xs text-red-900 font-semibold flex items-center gap-2 animate-fade-in">
          <AlertTriangle className="w-4 h-4 text-red-600 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Upload Processing Indicator */}
      {uploading && (
        <div className="p-6 rounded-2xl bg-blue-900 text-white shadow-xl space-y-4 animate-pulse">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <RefreshCw className="w-6 h-6 animate-spin text-amber-400" />
              <div>
                <h4 className="text-sm font-bold">
                  {readingStep === 1 && 'Document uploaded successfully.'}
                  {readingStep === 2 && 'Reading document text via Tesseract OCR & Document AI...'}
                  {readingStep === 3 && 'Extracting certified fields & detecting document type...'}
                </h4>
                <p className="text-xs text-slate-300 mt-0.5">
                  Parsing certificate seals, issuer authorities, numbers, and demographic fields.
                </p>
              </div>
            </div>
            <span className="px-3 py-1 rounded-full bg-white/20 text-xs font-bold">
              {selectedDocType}
            </span>
          </div>
          <div className="w-full bg-white/20 h-2 rounded-full overflow-hidden">
            <div
              className={`bg-amber-400 h-full transition-all duration-500 ${
                readingStep === 1 ? 'w-1/3' : readingStep === 2 ? 'w-2/3' : 'w-full'
              }`}
            />
          </div>
        </div>
      )}

      {/* OFFICIAL DIGILOCKER VERIFICATION CARD */}
      <DigiLockerCard onEligibilityUpdate={fetchDocs} className="mb-8" />

      {/* DOCUMENT SLOTS GRID */}
      <div>
        <div className="flex items-center justify-between mb-4">
          <div>
            <h2 className="text-lg font-extrabold text-slate-900">
              Upload Official Supporting Documents
            </h2>
            <p className="text-xs text-slate-500">
              Click "Upload Document" under any category to read and auto-fill your profile.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {documentSlots.map((slot) => {
            const uploadedDoc = getSlotDoc(slot.type);
            const isUploaded = Boolean(uploadedDoc);

            return (
              <div
                key={slot.type}
                className={`rounded-2xl border transition-all flex flex-col justify-between overflow-hidden ${
                  isUploaded
                    ? 'bg-emerald-50/40 border-emerald-300 shadow-sm'
                    : 'bg-white border-slate-200 hover:border-slate-300 hover:shadow-md'
                }`}
              >
                {/* Slot Header */}
                <div className="p-5 space-y-3">
                  <div className="flex items-start justify-between">
                    <div className="flex items-center gap-2.5">
                      <span className="text-2xl p-2 rounded-xl bg-slate-100 border border-slate-200 shrink-0">
                        {slot.iconText}
                      </span>
                      <div>
                        <h3 className="text-sm font-bold text-slate-900">{slot.title}</h3>
                        <span className="text-[10px] text-slate-400 font-mono">PDF / JPG / PNG</span>
                      </div>
                    </div>
                    {isUploaded ? (
                      <span className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-700 bg-emerald-100 px-2 py-0.5 rounded-full border border-emerald-300">
                        <Check className="w-3 h-3" />
                        Verified
                      </span>
                    ) : (
                      <span className="text-[11px] font-bold text-slate-400 bg-slate-100 px-2 py-0.5 rounded-full">
                        Pending
                      </span>
                    )}
                  </div>

                  <p className="text-xs text-slate-600 leading-relaxed">{slot.desc}</p>

                  {/* Extractable Fields Tags */}
                  <div className="space-y-1.5 pt-1">
                    <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">
                      Reads & Auto-Fills:
                    </span>
                    <div className="flex flex-wrap gap-1">
                      {slot.extractableFields.map((f, i) => (
                        <span
                          key={i}
                          className="px-2 py-0.5 rounded text-[10px] bg-white border border-slate-200 text-slate-600 font-medium"
                        >
                          {f}
                        </span>
                      ))}
                    </div>
                  </div>
                </div>

                {/* Slot Footer / Action Buttons */}
                <div className="p-4 bg-slate-50 border-t border-slate-100 flex items-center justify-between gap-2">
                  {isUploaded ? (
                    <>
                      <button
                        type="button"
                        onClick={() => setViewDetailsDoc(uploadedDoc)}
                        className="px-3 py-1.5 rounded-lg bg-white hover:bg-slate-100 border border-slate-300 text-xs font-bold text-slate-700 flex items-center gap-1.5 shadow-2xs transition-colors"
                      >
                        <Eye className="w-3.5 h-3.5 text-blue-700" />
                        <span>View</span>
                      </button>

                      <div className="flex items-center gap-1.5">
                        {slot.type === 'Aadhaar' ? (
                          <>
                            <button
                              type="button"
                              onClick={() => handleSlotUploadClick('Aadhaar', uploadedDoc._id, 'Front')}
                              className="px-2 py-1 rounded-lg bg-blue-50 hover:bg-blue-100 border border-blue-200 text-[11px] font-bold text-blue-900 transition-colors"
                              title="Update Front Side"
                            >
                              Front
                            </button>
                            <button
                              type="button"
                              onClick={() => handleSlotUploadClick('Aadhaar', uploadedDoc._id, 'Back')}
                              className="px-2 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 border border-slate-300 text-[11px] font-bold text-slate-800 transition-colors"
                              title="Update Back Side"
                            >
                              Back
                            </button>
                          </>
                        ) : (
                          <button
                            type="button"
                            onClick={() => handleSlotUploadClick(slot.type, uploadedDoc._id)}
                            className="px-2.5 py-1.5 rounded-lg bg-blue-50 hover:bg-blue-100 border border-blue-200 text-xs font-bold text-blue-900 flex items-center gap-1 transition-colors"
                            title="Upload updated document"
                          >
                            <RefreshCw className="w-3 h-3" />
                            <span>Replace</span>
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => handleDelete(uploadedDoc._id)}
                          className="p-1.5 rounded-lg text-red-500 hover:text-red-700 hover:bg-red-50 transition-colors"
                          title="Delete document"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </>
                  ) : (
                    slot.type === 'Aadhaar' ? (
                      <div className="w-full space-y-2">
                        <div className="grid grid-cols-2 gap-2">
                          <button
                            type="button"
                            disabled={uploading}
                            onClick={() => handleSlotUploadClick('Aadhaar', null, 'Front')}
                            className="py-2 px-2 rounded-xl bg-blue-900 hover:bg-blue-950 text-white text-[11px] font-bold shadow-xs transition-all flex items-center justify-center gap-1 cursor-pointer"
                          >
                            <UploadCloud className="w-3.5 h-3.5" />
                            <span>Upload Front</span>
                          </button>
                          <button
                            type="button"
                            disabled={uploading}
                            onClick={() => handleSlotUploadClick('Aadhaar', null, 'Back')}
                            className="py-2 px-2 rounded-xl bg-slate-800 hover:bg-slate-900 text-white text-[11px] font-bold shadow-xs transition-all flex items-center justify-center gap-1 cursor-pointer"
                          >
                            <UploadCloud className="w-3.5 h-3.5" />
                            <span>Upload Back</span>
                          </button>
                        </div>
                        <button
                          type="button"
                          disabled={uploading}
                          onClick={() => handleSlotUploadClick('Aadhaar', null, 'Both')}
                          className="w-full py-1 text-center text-[10px] text-slate-600 hover:text-blue-900 font-bold border border-dashed border-slate-300 rounded-lg hover:bg-white transition-colors cursor-pointer"
                        >
                          Or upload combined Front & Back file
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        disabled={uploading}
                        onClick={() => handleSlotUploadClick(slot.type)}
                        className="w-full py-2 px-3 rounded-xl bg-blue-900 hover:bg-blue-950 text-white text-xs font-bold shadow-xs transition-all flex items-center justify-center gap-2 cursor-pointer"
                      >
                        <UploadCloud className="w-4 h-4" />
                        <span>Upload {slot.title}</span>
                      </button>
                    )
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* ========================================================================= */}
      {/* REVIEW EXTRACTED DETAILS MODAL */}
      {/* ========================================================================= */}
      {extractionModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/70 backdrop-blur-sm overflow-y-auto animate-fade-in">
          <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 max-w-xl w-full my-8 overflow-hidden">
            <div className="tricolor-bar" />
            
            {/* Modal Header */}
            <div className="p-6 border-b border-slate-200 bg-slate-50 flex items-start justify-between">
              <div>
                {typeMismatchInfo || nameMismatchInfo ? (
                  <span className="gov-badge bg-red-100 text-red-900 border border-red-300 mb-1.5 flex items-center gap-1">
                    <AlertTriangle className="w-3.5 h-3.5 text-red-600" />
                    {typeMismatchInfo ? 'Document Type Mismatch' : 'Full Name Mismatch Error'}
                  </span>
                ) : isTypeConfirmed ? (
                  <span className="gov-badge bg-emerald-100 text-emerald-900 border border-emerald-200 mb-1.5 flex items-center gap-1">
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                    Document detected: {detectedDocType} {detectedDocType === 'Aadhaar' && detectedDocSide !== 'Both' ? `(${detectedDocSide})` : ''}
                  </span>
                ) : (
                  <span className="gov-badge bg-amber-100 text-amber-900 border border-amber-300 mb-1.5 flex items-center gap-1">
                    <FileWarning className="w-3.5 h-3.5 text-amber-600" />
                    Document type could not be confirmed. Please select the document type.
                  </span>
                )}

                <h3 className="text-xl font-bold text-slate-900">
                  Review Extracted Details
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Values extracted from your uploaded file. Confirm to auto-fill your profile for eligibility.
                </p>
              </div>

              <button
                type="button"
                onClick={() => setExtractionModalOpen(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-200 transition-colors"
              >
                <XCircle className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 space-y-5 max-h-[70vh] overflow-y-auto">
              {/* Document Type Selector if Unconfirmed */}
              {!isTypeConfirmed && (
                <div className="p-4 rounded-xl bg-amber-50 border border-amber-300 space-y-2">
                  <label className="block text-xs font-bold text-amber-900">
                    Select Document Type:
                  </label>
                  <select
                    value={detectedDocType}
                    onChange={(e) => setDetectedDocType(e.target.value)}
                    className="w-full p-2.5 border border-amber-300 rounded-lg text-xs font-bold bg-white text-slate-800"
                  >
                    <option value="Income Certificate">Income Certificate</option>
                    <option value="Aadhaar">Aadhaar Card</option>
                    <option value="Caste Certificate">Caste Certificate</option>
                    <option value="Land Record">Land Record / Passbook</option>
                    <option value="Residence Certificate">Residence Certificate</option>
                    <option value="Education Certificate">Education Certificate</option>
                    <option value="Disability Certificate">Disability Certificate</option>
                    <option value="Other">Other Document</option>
                  </select>
                </div>
              )}

              {/* Full Name Mismatch Error */}
              {nameMismatchInfo && (
                <div className="p-4 rounded-xl bg-red-50 border-2 border-red-300 space-y-2">
                  <div className="flex items-start gap-2.5 text-red-950">
                    <AlertTriangle className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
                    <div>
                      <h4 className="text-xs font-bold">Full Name Mismatch Error</h4>
                      <p className="text-xs text-red-900 mt-0.5">
                        The name on this document (<strong>"{nameMismatchInfo.extractedName}"</strong>) does not match your registered signup name (<strong>"{nameMismatchInfo.registeredName}"</strong>).
                      </p>
                    </div>
                  </div>
                </div>
              )}

              {/* Type Mismatch Error */}
              {typeMismatchInfo && (
                <div className="p-4 rounded-xl bg-red-50 border-2 border-red-300 space-y-2">
                  <div className="flex items-start gap-2.5 text-red-950">
                    <AlertTriangle className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
                    <div>
                      <h4 className="text-xs font-bold">Document Type Mismatch Error</h4>
                      <p className="text-xs text-red-900 mt-0.5">
                        You selected <strong>"{typeMismatchInfo.expectedType}"</strong>, but the uploaded document was detected as <strong>"{typeMismatchInfo.detectedType}"</strong>.
                      </p>
                    </div>
                  </div>
                </div>
              )}

              {/* Profile vs Document Discrepancy Mismatch Options */}
              {mismatches && mismatches.length > 0 && (
                <div className="p-4 rounded-xl bg-amber-50 border border-amber-300 space-y-3">
                  <div className="flex items-center gap-2 text-xs font-bold text-amber-900">
                    <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" />
                    <span>Information mismatch detected. Which value should be used?</span>
                  </div>
                  <div className="space-y-3">
                    {mismatches.map((m, idx) => {
                      const fName = m.fieldName || 'field';
                      const currentChoice = mismatchSelections[fName] || 'document';
                      return (
                        <div key={idx} className="p-3 rounded-lg bg-white border border-amber-200 text-xs space-y-2">
                          <span className="font-bold text-slate-900 block">{m.field}</span>
                          <div className="space-y-1.5 pl-1">
                            <label className="flex items-center gap-2 cursor-pointer">
                              <input
                                type="radio"
                                name={`mismatch_${fName}`}
                                checked={currentChoice === 'document'}
                                onChange={() => handleMismatchChoice(fName, 'document', m.rawDocumentValue, m.rawProfileValue)}
                                className="text-blue-900 focus:ring-blue-600"
                              />
                              <span className="text-slate-800">
                                <strong>Uploaded document:</strong> {m.documentValue}
                              </span>
                            </label>
                            <label className="flex items-center gap-2 cursor-pointer">
                              <input
                                type="radio"
                                name={`mismatch_${fName}`}
                                checked={currentChoice === 'profile'}
                                onChange={() => handleMismatchChoice(fName, 'profile', m.rawDocumentValue, m.rawProfileValue)}
                                className="text-blue-900 focus:ring-blue-600"
                              />
                              <span className="text-slate-800">
                                <strong>Existing profile:</strong> {m.profileValue}
                              </span>
                            </label>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Missing Information Prompt */}
              {missingFields && missingFields.length > 0 && (
                <div className="p-4 rounded-xl bg-blue-50 border border-blue-200 text-blue-950 space-y-2">
                  <div className="flex items-center gap-2 text-xs font-bold text-blue-900">
                    <Info className="w-4 h-4 text-blue-600 shrink-0" />
                    <span>We could not find the following fields in the uploaded document:</span>
                  </div>
                  <ul className="list-disc list-inside text-xs text-blue-800 font-medium pl-1">
                    {missingFields.map((f, i) => (
                      <li key={i} className="capitalize">
                        {f.replace(/([A-Z])/g, ' $1')}
                      </li>
                    ))}
                  </ul>
                  <p className="text-[11px] text-blue-700">
                    Please enter the missing information manually below before confirming.
                  </p>
                </div>
              )}

              {/* EXTRACTED FIELDS LIST WITH SOURCE ATTRIBUTION */}
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-slate-700 uppercase tracking-wider">
                    Extracted Values & Sources
                  </span>
                  <button
                    type="button"
                    onClick={() => setIsEditingExtracted(!isEditingExtracted)}
                    className="text-xs font-bold text-blue-900 hover:text-blue-950 flex items-center gap-1 cursor-pointer"
                  >
                    <Edit3 className="w-3.5 h-3.5" />
                    <span>{isEditingExtracted ? 'View Summary' : 'Edit Details'}</span>
                  </button>
                </div>

                <div className="rounded-xl border border-slate-200 overflow-hidden divide-y divide-slate-100 bg-white">
                  {/* Full Name */}
                  <div className="p-3 text-xs flex flex-col sm:flex-row sm:items-center justify-between gap-1">
                    <div>
                      <span className="text-slate-500 font-medium block">Name</span>
                      <span className="text-[10px] text-slate-400">
                        Source: {userEditedFields.includes('fullName') ? 'User Confirmed' : `Uploaded ${detectedDocType}`}
                      </span>
                    </div>
                    {isEditingExtracted ? (
                      <input
                        type="text"
                        value={editableFields.fullName}
                        onChange={(e) => handleFieldChange('fullName', e.target.value)}
                        placeholder="Enter full name"
                        className="p-1.5 border border-slate-300 rounded text-xs font-bold bg-white text-slate-900 w-full sm:w-60"
                      />
                    ) : (
                      <strong className="text-slate-900 font-bold">
                        {editableFields.fullName || <span className="text-amber-600 font-normal">⚠ Missing / Not Found</span>}
                      </strong>
                    )}
                  </div>

                  {/* Annual Income */}
                  {(detectedDocType === 'Income Certificate' || editableFields.annualIncome !== '') && (
                    <div className="p-3 text-xs flex flex-col sm:flex-row sm:items-center justify-between gap-1 bg-slate-50">
                      <div>
                        <span className="text-slate-500 font-medium block">Annual Income</span>
                        <span className="text-[10px] text-slate-400">
                          Source: {userEditedFields.includes('annualIncome') ? 'User Confirmed' : `Uploaded ${detectedDocType}`}
                        </span>
                      </div>
                      {isEditingExtracted ? (
                        <input
                          type="number"
                          value={editableFields.annualIncome}
                          onChange={(e) => handleFieldChange('annualIncome', e.target.value)}
                          placeholder="e.g. 90000"
                          className="p-1.5 border border-slate-300 rounded text-xs font-bold bg-white text-slate-900 w-full sm:w-60"
                        />
                      ) : (
                        <strong className="text-emerald-800 font-extrabold">
                          {editableFields.annualIncome !== '' ? (
                            `₹${Number(editableFields.annualIncome).toLocaleString('en-IN')}`
                          ) : (
                            <span className="text-amber-600 font-normal">⚠ Missing from document</span>
                          )}
                        </strong>
                      )}
                    </div>
                  )}

                  {/* Land Holding */}
                  {(detectedDocType === 'Land Record' || editableFields.landAcres !== '') && (
                    <div className="p-3 text-xs flex flex-col sm:flex-row sm:items-center justify-between gap-1">
                      <div>
                        <span className="text-slate-500 font-medium block">Land Holding</span>
                        <span className="text-[10px] text-slate-400">
                          Source: {userEditedFields.includes('landAcres') ? 'User Confirmed' : `Uploaded ${detectedDocType}`}
                        </span>
                      </div>
                      {isEditingExtracted ? (
                        <input
                          type="number"
                          step="0.1"
                          value={editableFields.landAcres}
                          onChange={(e) => handleFieldChange('landAcres', e.target.value)}
                          placeholder="e.g. 2.0"
                          className="p-1.5 border border-slate-300 rounded text-xs font-bold bg-white text-slate-900 w-full sm:w-60"
                        />
                      ) : (
                        <strong className="text-slate-900 font-bold">
                          {editableFields.landAcres !== '' ? (
                            `${editableFields.landAcres} Acres`
                          ) : (
                            <span className="text-amber-600 font-normal">⚠ Missing from document</span>
                          )}
                        </strong>
                      )}
                    </div>
                  )}

                  {/* Social Category */}
                  {(detectedDocType === 'Caste Certificate' || editableFields.category) && (
                    <div className="p-3 text-xs flex flex-col sm:flex-row sm:items-center justify-between gap-1 bg-slate-50">
                      <div>
                        <span className="text-slate-500 font-medium block">Social Category</span>
                        <span className="text-[10px] text-slate-400">
                          Source: {userEditedFields.includes('category') ? 'User Confirmed' : `Uploaded ${detectedDocType}`}
                        </span>
                      </div>
                      {isEditingExtracted ? (
                        <select
                          value={editableFields.category}
                          onChange={(e) => handleFieldChange('category', e.target.value)}
                          className="p-1.5 border border-slate-300 rounded text-xs font-bold bg-white text-slate-900 w-full sm:w-60"
                        >
                          <option value="">Select Category</option>
                          <option value="General">General / OC</option>
                          <option value="OBC">OBC</option>
                          <option value="BC-A">BC-A</option>
                          <option value="BC-B">BC-B</option>
                          <option value="BC-C">BC-C</option>
                          <option value="BC-D">BC-D</option>
                          <option value="BC-E">BC-E</option>
                          <option value="SC">SC</option>
                          <option value="ST">ST</option>
                          <option value="EWS">EWS</option>
                        </select>
                      ) : (
                        <strong className="text-slate-900 font-bold">
                          {editableFields.category || <span className="text-amber-600 font-normal">⚠ Missing from document</span>}
                        </strong>
                      )}
                    </div>
                  )}

                  {/* State */}
                  <div className="p-3 text-xs flex flex-col sm:flex-row sm:items-center justify-between gap-1">
                    <div>
                      <span className="text-slate-500 font-medium block">State / Domicile</span>
                      <span className="text-[10px] text-slate-400">
                        Source: {userEditedFields.includes('state') ? 'User Confirmed' : `Uploaded ${detectedDocType}`}
                      </span>
                    </div>
                    {isEditingExtracted ? (
                      <input
                        type="text"
                        value={editableFields.state}
                        onChange={(e) => handleFieldChange('state', e.target.value)}
                        placeholder="e.g. Telangana"
                        className="p-1.5 border border-slate-300 rounded text-xs font-bold bg-white text-slate-900 w-full sm:w-60"
                      />
                    ) : (
                      <strong className="text-slate-900 font-bold">
                        {editableFields.state || <span className="text-amber-600 font-normal">⚠ Missing from document</span>}
                      </strong>
                    )}
                  </div>

                  {/* District */}
                  <div className="p-3 text-xs flex flex-col sm:flex-row sm:items-center justify-between gap-1 bg-slate-50">
                    <div>
                      <span className="text-slate-500 font-medium block">District</span>
                      <span className="text-[10px] text-slate-400">
                        Source: {userEditedFields.includes('district') ? 'User Confirmed' : `Uploaded ${detectedDocType}`}
                      </span>
                    </div>
                    {isEditingExtracted ? (
                      <input
                        type="text"
                        value={editableFields.district}
                        onChange={(e) => handleFieldChange('district', e.target.value)}
                        placeholder="e.g. Hyderabad"
                        className="p-1.5 border border-slate-300 rounded text-xs font-bold bg-white text-slate-900 w-full sm:w-60"
                      />
                    ) : (
                      <strong className="text-slate-900 font-bold">
                        {editableFields.district || <span className="text-amber-600 font-normal">⚠ Missing from document</span>}
                      </strong>
                    )}
                  </div>

                  {/* Certificate / Aadhaar Number */}
                  {editableFields.documentNumber && (
                    <div className="p-3 text-xs flex flex-col sm:flex-row sm:items-center justify-between gap-1">
                      <div>
                        <span className="text-slate-500 font-medium block">
                          {detectedDocType === 'Aadhaar' ? 'Aadhaar Number' : 'Certificate Number'}
                        </span>
                        <span className="text-[10px] text-slate-400">
                          Source: Uploaded {detectedDocType}
                        </span>
                      </div>
                      <div className="flex items-center gap-2">
                        <code className="text-blue-950 font-mono text-xs font-bold px-2 py-1 bg-white border border-blue-200 rounded-md shadow-2xs">
                          {detectedDocType === 'Aadhaar'
                            ? (showFullAadhaarExtraction
                                ? editableFields.documentNumber
                                : (editableFields.maskedAadhaar || `XXXX XXXX ${editableFields.documentNumber.slice(-4)}`))
                            : editableFields.documentNumber}
                        </code>
                        {detectedDocType === 'Aadhaar' && (
                          <button
                            type="button"
                            onClick={() => setShowFullAadhaarExtraction(!showFullAadhaarExtraction)}
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-[11px] font-bold bg-white hover:bg-slate-100 border border-slate-300 text-slate-700 transition-colors shadow-xs cursor-pointer"
                            title={showFullAadhaarExtraction ? "Close / Mask Aadhaar" : "Open / View Full Aadhaar"}
                          >
                            {showFullAadhaarExtraction ? (
                              <>
                                <EyeOff className="w-3.5 h-3.5 text-slate-600" />
                                <span>Close</span>
                              </>
                            ) : (
                              <>
                                <Eye className="w-3.5 h-3.5 text-blue-700" />
                                <span>Open</span>
                              </>
                            )}
                          </button>
                        )}
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* Modal Actions */}
            <div className="p-6 bg-slate-50 border-t border-slate-200 flex flex-col sm:flex-row items-center justify-between gap-3">
              <button
                type="button"
                onClick={() => setIsEditingExtracted(!isEditingExtracted)}
                className="w-full sm:w-auto px-4 py-2.5 rounded-xl border border-slate-300 text-slate-700 hover:bg-slate-100 text-xs font-bold transition-colors flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Edit3 className="w-3.5 h-3.5" />
                <span>{isEditingExtracted ? 'Cancel Editing' : 'Edit Details'}</span>
              </button>

              <button
                type="button"
                onClick={() => handleConfirmAutofill()}
                className="w-full sm:w-auto px-6 py-2.5 rounded-xl bg-blue-900 hover:bg-blue-950 text-white text-xs font-bold transition-all shadow-md flex items-center justify-center gap-2 cursor-pointer"
              >
                <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                <span>Confirm & Fill Profile</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* 14. DOCUMENT HISTORY TABLE */}
      {/* ========================================================================= */}
      <div className="gov-card p-6 bg-white border border-slate-200 shadow-sm space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-base font-bold text-slate-900">
              My Documents
            </h3>
            <p className="text-xs text-slate-500">
              Verified records in your secure citizen document locker.
            </p>
          </div>
        </div>

        {documents.length === 0 ? (
          <div className="p-8 text-center text-slate-400 text-xs bg-slate-50 rounded-xl border border-dashed border-slate-200">
            No documents uploaded yet. Upload an Aadhaar, Income, Caste, or Land Record above to auto-fill your profile.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border border-slate-200 rounded-xl overflow-hidden">
              <thead className="bg-slate-100 text-slate-700 font-bold border-b border-slate-200">
                <tr>
                  <th className="p-3">Document Name</th>
                  <th className="p-3">Type</th>
                  <th className="p-3">Upload Date</th>
                  <th className="p-3">Verification Status</th>
                  <th className="p-3">Extracted Details</th>
                  <th className="p-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {documents.map((doc) => (
                  <tr key={doc._id || doc.id} className="hover:bg-slate-50/80 transition-colors">
                    <td className="p-3 font-medium text-slate-900 max-w-xs truncate">
                      {doc.originalFileName}
                    </td>
                    <td className="p-3 font-semibold text-slate-700">
                      {doc.docType}
                    </td>
                    <td className="p-3 text-slate-500">
                      {new Date(doc.uploadedAt).toLocaleDateString('en-IN', {
                        day: 'numeric',
                        month: 'short',
                        year: 'numeric',
                      })}
                    </td>
                    <td className="p-3">
                      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-800 border border-emerald-300">
                        <CheckCircle2 className="w-3 h-3" />
                        {doc.verificationStatus || 'Verified for Eligibility'}
                      </span>
                    </td>
                    <td className="p-3 text-slate-600 max-w-xs truncate">
                      {doc.extractedData?.fullName && `Name: ${doc.extractedData.fullName}`}
                      {doc.extractedData?.annualIncome && ` | Income: ₹${Number(doc.extractedData.annualIncome).toLocaleString('en-IN')}`}
                      {doc.extractedData?.category && ` | Category: ${doc.extractedData.category}`}
                      {doc.extractedData?.landAcres && ` | Land: ${doc.extractedData.landAcres} Ac`}
                    </td>
                    <td className="p-3 text-right space-x-2">
                      <button
                        type="button"
                        onClick={() => setViewDetailsDoc(doc)}
                        className="text-blue-900 hover:text-blue-950 font-bold text-xs cursor-pointer"
                      >
                        View
                      </button>
                      <button
                        type="button"
                        onClick={() => handleSlotUploadClick(doc.docType, doc._id)}
                        className="text-slate-600 hover:text-slate-900 font-bold text-xs cursor-pointer"
                      >
                        Replace
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDelete(doc._id || doc.id)}
                        className="text-red-600 hover:text-red-800 font-bold text-xs cursor-pointer"
                      >
                        Delete
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* ========================================================================= */}
      {/* VIEW DETAILS MODAL */}
      {/* ========================================================================= */}
      {viewDetailsDoc && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/70 backdrop-blur-sm overflow-y-auto animate-fade-in">
          <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 max-w-lg w-full my-8 overflow-hidden">
            <div className="tricolor-bar" />
            <div className="p-6 border-b border-slate-200 bg-slate-50 flex items-start justify-between">
              <div>
                <span className="gov-badge bg-emerald-100 text-emerald-900 border border-emerald-200 mb-1">
                  ✓ Verified Document Record
                </span>
                <h3 className="text-lg font-bold text-slate-900">{viewDetailsDoc.docType}</h3>
                <p className="text-xs text-slate-500 font-mono">{viewDetailsDoc.originalFileName}</p>
              </div>
              <button
                type="button"
                onClick={() => setViewDetailsDoc(null)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-200 transition-colors"
              >
                <XCircle className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 space-y-4 max-h-[60vh] overflow-y-auto text-xs">
              <div className="rounded-xl border border-slate-200 overflow-hidden divide-y divide-slate-100">
                {viewDetailsDoc.extractedData?.fullName && (
                  <div className="p-3 flex justify-between bg-white">
                    <span className="text-slate-500">Name:</span>
                    <strong className="text-slate-900">{viewDetailsDoc.extractedData.fullName}</strong>
                  </div>
                )}
                {viewDetailsDoc.extractedData?.annualIncome !== null && viewDetailsDoc.extractedData?.annualIncome !== undefined && (
                  <div className="p-3 flex justify-between bg-slate-50">
                    <span className="text-slate-500">Annual Income:</span>
                    <strong className="text-emerald-800">
                      ₹{Number(viewDetailsDoc.extractedData.annualIncome).toLocaleString('en-IN')}
                    </strong>
                  </div>
                )}
                {viewDetailsDoc.extractedData?.category && (
                  <div className="p-3 flex justify-between bg-white">
                    <span className="text-slate-500">Category:</span>
                    <strong className="text-slate-900">{viewDetailsDoc.extractedData.category}</strong>
                  </div>
                )}
                {viewDetailsDoc.extractedData?.landAcres !== null && viewDetailsDoc.extractedData?.landAcres !== undefined && (
                  <div className="p-3 flex justify-between bg-slate-50">
                    <span className="text-slate-500">Land Holding:</span>
                    <strong className="text-slate-900">{viewDetailsDoc.extractedData.landAcres} Acres</strong>
                  </div>
                )}
                {viewDetailsDoc.extractedData?.state && (
                  <div className="p-3 flex justify-between bg-white">
                    <span className="text-slate-500">State:</span>
                    <strong className="text-slate-900">{viewDetailsDoc.extractedData.state}</strong>
                  </div>
                )}
                {viewDetailsDoc.extractedData?.district && (
                  <div className="p-3 flex justify-between bg-slate-50">
                    <span className="text-slate-500">District:</span>
                    <strong className="text-slate-900">{viewDetailsDoc.extractedData.district}</strong>
                  </div>
                )}
                {viewDetailsDoc.extractedData?.documentNumber && (
                  <div className="p-3 flex justify-between items-center bg-white">
                    <span className="text-slate-500">
                      {viewDetailsDoc.docType?.toLowerCase().includes('aadhaar') ? 'Aadhaar Number:' : 'Certificate Number:'}
                    </span>
                    <div className="flex items-center gap-2">
                      <code className="text-blue-950 font-mono text-xs font-bold px-2 py-1 bg-slate-50 border border-slate-200 rounded">
                        {viewDetailsDoc.docType?.toLowerCase().includes('aadhaar')
                          ? (showFullAadhaarDetails
                              ? (viewDetailsDoc.extractedData.fullAadhaarNumber || viewDetailsDoc.extractedData.documentNumber)
                              : (viewDetailsDoc.extractedData.maskedAadhaar || `XXXX XXXX ${(viewDetailsDoc.extractedData.documentNumber || '1234').slice(-4)}`))
                          : viewDetailsDoc.extractedData.documentNumber}
                      </code>
                      {viewDetailsDoc.docType?.toLowerCase().includes('aadhaar') && (
                        <button
                          type="button"
                          onClick={() => setShowFullAadhaarDetails(!showFullAadhaarDetails)}
                          className="inline-flex items-center gap-1 px-2 py-1 rounded text-[11px] font-bold bg-white hover:bg-slate-100 border border-slate-300 text-slate-700 transition-colors shadow-xs cursor-pointer"
                        >
                          {showFullAadhaarDetails ? (
                            <>
                              <EyeOff className="w-3.5 h-3.5 text-slate-600" />
                              <span>Close</span>
                            </>
                          ) : (
                            <>
                              <Eye className="w-3.5 h-3.5 text-blue-700" />
                              <span>Open</span>
                            </>
                          )}
                        </button>
                      )}
                    </div>
                  </div>
                )}
                <div className="p-3 flex justify-between bg-slate-50">
                  <span className="text-slate-500">Uploaded On:</span>
                  <span className="text-slate-700">
                    {new Date(viewDetailsDoc.uploadedAt).toLocaleDateString('en-IN', {
                      day: 'numeric',
                      month: 'short',
                      year: 'numeric',
                    })}
                  </span>
                </div>
              </div>
            </div>

            <div className="p-4 bg-slate-50 border-t border-slate-200 text-right">
              <button
                type="button"
                onClick={() => setViewDetailsDoc(null)}
                className="px-5 py-2 rounded-xl bg-slate-800 hover:bg-slate-900 text-white text-xs font-bold cursor-pointer"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
