import { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  FileCheck,
  Globe,
  UserPlus,
  Edit3,
  UploadCloud,
  Send,
  BookmarkCheck,
  CheckCircle2,
} from 'lucide-react';

export const ApplicationGuidancePage = () => {
  const [activeStep, setActiveStep] = useState(1);

  const steps = [
    {
      num: 1,
      title: 'Step 1: Prepare Required Documents',
      icon: <FileCheck className="w-5 h-5 text-blue-700" />,
      desc: 'Organize digital scans or photocopies of your core credentials before starting the application.',
      tips: [
        'Aadhaar Card (Ensure mobile number is linked for OTP verification).',
        'Annual Income Certificate issued by competent Revenue Authority (Tahsildar / MRO).',
        'Land ownership records (Pattadar Passbook / Dharani / RoR) for agricultural schemes.',
        'Community / Caste Certificate for SC, ST, or OBC targeted schemes.',
        'Active Bank Account Passbook with Aadhaar seeding and Direct Benefit Transfer (DBT) enabled.',
      ],
      actionText: 'Go to Document Locker',
      actionLink: '/documents',
    },
    {
      num: 2,
      title: 'Step 2: Open Official Application Portal',
      icon: <Globe className="w-5 h-5 text-emerald-700" />,
      desc: 'Always verify you are accessing genuine government domains ending in .gov.in or .nic.in.',
      tips: [
        'Central Schemes: National Portal (myscheme.gov.in) or Scheme-specific portals (pmkisan.gov.in, scholarships.gov.in).',
        'State Schemes: Telangana Official Portal (telangana.gov.in) or Meeseva centres.',
        'Never pay unauthorized fees to middlemen or unverified private portals.',
      ],
      actionText: 'Explore Schemes Catalog',
      actionLink: '/schemes',
    },
    {
      num: 3,
      title: 'Step 3: Citizen Registration & e-KYC Login',
      icon: <UserPlus className="w-5 h-5 text-amber-700" />,
      desc: 'Create an official citizen account using your Aadhaar or Mobile Number.',
      tips: [
        'Authenticate using Aadhaar OTP or biometric authentication at Common Service Centres (CSC).',
        'Keep your generated Citizen Registration Number and password written down securely.',
      ],
    },
    {
      num: 4,
      title: 'Step 4: Fill Online Application Form',
      icon: <Edit3 className="w-5 h-5 text-purple-700" />,
      desc: 'Accurately enter your personal, location, and bank account information matching your official documents.',
      tips: [
        'Double-check bank IFSC code and Account Number to ensure seamless DBT credits.',
        'Ensure name spelling matches your Aadhaar card exactly to prevent rejection.',
      ],
    },
    {
      num: 5,
      title: 'Step 5: Upload Scanned Supporting Documents',
      icon: <UploadCloud className="w-5 h-5 text-indigo-700" />,
      desc: 'Upload clear, readable PDF or JPEG copies within prescribed size limits (usually ≤ 200KB - 2MB).',
      tips: [
        'Use our Document Locker OCR tool to check for discrepancies before uploading.',
        'Ensure seals and signatures of certifying officers are clearly visible.',
      ],
      actionText: 'Check Documents in Locker',
      actionLink: '/documents',
    },
    {
      num: 6,
      title: 'Step 6: Final Review & Submission',
      icon: <Send className="w-5 h-5 text-rose-700" />,
      desc: 'Carefully review all previewed fields and submit your completed application.',
      tips: [
        'Take a final screenshot or printout of the application summary form before pressing Submit.',
        'Authorize electronic consent declarations for DBT transfer.',
      ],
    },
    {
      num: 7,
      title: 'Step 7: Save Acknowledgement & Track Status',
      icon: <BookmarkCheck className="w-5 h-5 text-teal-700" />,
      desc: 'Keep the Application Reference / Ack Number safe to track progress until disbursement.',
      tips: [
        'Save the Acknowledgement PDF file.',
        'Add the reference number to your GovtSchemeEligibility Saved Schemes tracker.',
        'Track periodic status updates via portal or SMS notifications.',
      ],
      actionText: 'View Saved Schemes Tracker',
      actionLink: '/saved',
    },
  ];

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      {/* Header */}
      <div className="gov-card p-6 border-l-4 border-l-emerald-600 bg-white shadow-sm flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <span className="gov-badge bg-emerald-100 text-emerald-900 border border-emerald-200 mb-1">
            Official Citizen Handbook
          </span>
          <h1 className="text-2xl font-bold text-slate-900">
            Application Process & Guidance
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            A standard 7-phase walkthrough guiding rural and urban citizens from document preparation to sanction tracking.
          </p>
        </div>
      </div>

      {/* Interactive Step Navigator */}
      <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-2">
        {steps.map((s) => (
          <button
            key={s.num}
            onClick={() => setActiveStep(s.num)}
            className={`p-3 rounded-xl border text-center transition-all ${
              activeStep === s.num
                ? 'bg-blue-900 text-white font-bold border-blue-900 shadow-md'
                : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
            }`}
          >
            <span className="text-xs block font-extrabold">Step {s.num}</span>
            <span className="text-[10px] block truncate mt-0.5 opacity-90">
              {s.title.split(':')[1]?.trim() || s.title}
            </span>
          </button>
        ))}
      </div>

      {/* Active Step Detailed Card */}
      {(() => {
        const current = steps.find((s) => s.num === activeStep) || steps[0];
        return (
          <div className="gov-card p-6 sm:p-8 bg-white border border-slate-200 shadow-sm space-y-6">
            <div className="flex items-start gap-4">
              <div className="p-3 rounded-2xl bg-slate-100 border border-slate-200 shrink-0">
                {current.icon}
              </div>
              <div>
                <h3 className="text-xl font-bold text-slate-900">{current.title}</h3>
                <p className="text-xs sm:text-sm text-slate-600 mt-1 leading-relaxed">{current.desc}</p>
              </div>
            </div>

            {/* Practical Checklist */}
            <div className="p-5 rounded-xl bg-slate-50 border border-slate-200 space-y-3">
              <h4 className="text-xs font-bold uppercase tracking-wider text-slate-700 flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                Key Requirements & Best Practices:
              </h4>
              <ul className="space-y-2 text-xs text-slate-700">
                {current.tips.map((tip, idx) => (
                  <li key={idx} className="flex items-start gap-2 font-medium">
                    <span className="w-1.5 h-1.5 rounded-full bg-blue-700 mt-1.5 shrink-0" />
                    <span>{tip}</span>
                  </li>
                ))}
              </ul>
            </div>

            {/* Quick Links & Navigator Controls */}
            <div className="flex items-center justify-between pt-2 flex-wrap gap-3">
              <button
                disabled={activeStep === 1}
                onClick={() => setActiveStep((prev) => Math.max(1, prev - 1))}
                className="px-4 py-2 rounded-lg border border-slate-300 disabled:opacity-40 text-xs font-semibold hover:bg-slate-50 transition-colors"
              >
                ← Previous Step
              </button>

              {current.actionLink && (
                <Link
                  to={current.actionLink}
                  className="px-5 py-2 rounded-lg bg-blue-900 text-white text-xs font-bold hover:bg-blue-950 transition-colors shadow-sm"
                >
                  {current.actionText} →
                </Link>
              )}

              <button
                disabled={activeStep === steps.length}
                onClick={() => setActiveStep((prev) => Math.min(steps.length, prev + 1))}
                className="px-4 py-2 rounded-lg bg-slate-800 text-white disabled:opacity-40 text-xs font-semibold hover:bg-slate-900 transition-colors"
              >
                Next Step →
              </button>
            </div>
          </div>
        );
      })()}
    </div>
  );
};
