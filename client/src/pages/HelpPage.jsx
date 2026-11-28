import { useState } from 'react';
import {
  HelpCircle,
  PhoneCall,
  ChevronDown,
  ChevronUp,
  Send,
  CheckCircle2,
  Headphones,
} from 'lucide-react';

export const HelpPage = () => {
  const [openFaq, setOpenFaq] = useState(0);

  // Form State
  const [ticketName, setTicketName] = useState('');
  const [ticketMobile, setTicketMobile] = useState('');
  const [ticketCategory, setTicketCategory] = useState('Eligibility Query');
  const [ticketMessage, setTicketMessage] = useState('');
  const [submitted, setSubmitted] = useState(false);

  const faqs = [
    {
      q: 'How does eligibility checking work in GovtSchemeEligibility?',
      a: 'GovtSchemeEligibility uses deterministic multi-agent evaluation combined with Retrieval-Augmented Generation (RAG). When you input your age, occupation, annual income, land holding, and state, our Eligibility Agent compares these exact variables against the official scheme guidelines to determine if you are Eligible, Potentially Eligible, or Not Eligible without making unsubstantiated claims.',
    },
    {
      q: 'How is my citizen data and document information used?',
      a: 'Your information is strictly processed in-session for algorithmic eligibility matching against government rules. We do not sell, publicize, or share your demographic or certificate details with unauthorized third parties.',
    },
    {
      q: 'Where does the government welfare scheme information come from?',
      a: 'Our knowledge base is grounded directly in official central and state government notifications, operational guidelines, and gazettes from sources such as myScheme, PM-KISAN Portal, National Health Authority (NHA), National Scholarship Portal (NSP), and State Government departments (e.g. Telangana Praja Palana).',
    },
    {
      q: 'How do I apply for a scheme once I find out I am eligible?',
      a: 'GovtSchemeEligibility provides verified direct links to the official government application portals for each scheme, alongside step-by-step guidance on how to fill the form, upload documents, and track sanction status.',
    },
    {
      q: 'How does document verification work in the Document Locker?',
      a: 'Our Document Verification Agent analyzes uploaded documents (Aadhaar, Income Certificate, Land records/Pahani) to extract key parameters (like certified income or land acreage) and checks for any discrepancies with your declared citizen profile.',
    },
    {
      q: 'What if I am from a rural area and cannot type in English?',
      a: 'GovtSchemeEligibility natively supports Telugu (తెలుగు), Hindi (हिन्दी), and English. You can switch your preferred language at any time, ask questions in your mother tongue, and even use the built-in microphone for voice assistance.',
    },
  ];

  const handleTicketSubmit = (e) => {
    e.preventDefault();
    if (!ticketName || !ticketMessage) return;
    setSubmitted(true);
  };

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-10">
      {/* Header */}
      <div className="gov-card p-6 border-l-4 border-l-blue-900 bg-white shadow-sm flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <span className="gov-badge bg-blue-100 text-blue-900 border border-blue-200 mb-1">
            Citizen Support & FAQs
          </span>
          <h1 className="text-2xl font-bold text-slate-900">
            Help Centre & Frequently Asked Questions
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Get answers about welfare scheme eligibility, document verification, and government application procedures.
          </p>
        </div>
      </div>

      {/* Grid: FAQs + Toll-Free Directory & Support Form */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* 2 Cols: FAQs Accordion */}
        <div className="lg:col-span-2 space-y-4">
          <h3 className="text-sm font-bold uppercase tracking-wider text-slate-800 flex items-center gap-2">
            <HelpCircle className="w-4 h-4 text-blue-700" />
            Frequently Asked Questions
          </h3>

          <div className="space-y-3">
            {faqs.map((faq, idx) => (
              <div
                key={idx}
                className="gov-card rounded-xl border border-slate-200 overflow-hidden bg-white shadow-xs"
              >
                <button
                  onClick={() => setOpenFaq(openFaq === idx ? -1 : idx)}
                  className="w-full p-4 text-left flex items-center justify-between gap-3 hover:bg-slate-50 transition-colors"
                >
                  <span className="text-xs sm:text-sm font-bold text-slate-900">
                    {faq.q}
                  </span>
                  {openFaq === idx ? (
                    <ChevronUp className="w-4 h-4 text-blue-700 shrink-0" />
                  ) : (
                    <ChevronDown className="w-4 h-4 text-slate-400 shrink-0" />
                  )}
                </button>

                {openFaq === idx && (
                  <div className="p-4 pt-1 text-xs text-slate-600 leading-relaxed border-t border-slate-100 bg-slate-50/50">
                    {faq.a}
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>

        {/* 1 Col: Helplines & Interactive Support Ticket */}
        <div className="space-y-6">
          {/* Toll-Free Directory */}
          <div className="gov-card p-5 space-y-3 bg-white">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-800 flex items-center gap-1.5 border-b border-slate-100 pb-2">
              <PhoneCall className="w-4 h-4 text-emerald-600" />
              National Government Helplines
            </h3>
            <div className="space-y-2 text-xs">
              <div className="p-2.5 rounded-lg bg-slate-50 border border-slate-200">
                <span className="text-slate-500 text-[10px] block uppercase font-bold">Kisan Call Centre (Farmers)</span>
                <span className="text-base font-extrabold text-emerald-800">1551 (Toll Free)</span>
              </div>
              <div className="p-2.5 rounded-lg bg-slate-50 border border-slate-200">
                <span className="text-slate-500 text-[10px] block uppercase font-bold">Ayushman Bharat (Health)</span>
                <span className="text-base font-extrabold text-blue-900">14555</span>
              </div>
              <div className="p-2.5 rounded-lg bg-slate-50 border border-slate-200">
                <span className="text-slate-500 text-[10px] block uppercase font-bold">Women Helpline (24x7)</span>
                <span className="text-base font-extrabold text-pink-700">181</span>
              </div>
              <div className="p-2.5 rounded-lg bg-slate-50 border border-slate-200">
                <span className="text-slate-500 text-[10px] block uppercase font-bold">Senior Citizen Elder Line</span>
                <span className="text-base font-extrabold text-amber-800">14567</span>
              </div>
            </div>
          </div>

          {/* Support Ticket Form */}
          <div className="gov-card p-5 space-y-3 bg-white">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-800 flex items-center gap-1.5 border-b border-slate-100 pb-2">
              <Headphones className="w-4 h-4 text-blue-700" />
              Need Assistance? Contact Us
            </h3>

            {submitted ? (
              <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 text-center space-y-2">
                <CheckCircle2 className="w-8 h-8 text-emerald-600 mx-auto" />
                <h4 className="text-xs font-bold text-emerald-950">Query Submitted!</h4>
                <p className="text-[11px] text-emerald-800">
                  Ticket Ref #TKT-{Date.now().toString().slice(-6)} generated. A representative will contact you.
                </p>
              </div>
            ) : (
              <form onSubmit={handleTicketSubmit} className="space-y-3">
                <div>
                  <label className="block text-[10px] font-bold text-slate-700 uppercase mb-0.5">
                    Your Name
                  </label>
                  <input
                    type="text"
                    value={ticketName}
                    onChange={(e) => setTicketName(e.target.value)}
                    placeholder="Enter full name"
                    className="w-full px-3 py-1.5 text-xs rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-blue-600"
                    required
                  />
                </div>

                <div>
                  <label className="block text-[10px] font-bold text-slate-700 uppercase mb-0.5">
                    Mobile Number
                  </label>
                  <input
                    type="tel"
                    value={ticketMobile}
                    onChange={(e) => setTicketMobile(e.target.value)}
                    placeholder="10-digit mobile"
                    className="w-full px-3 py-1.5 text-xs rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-blue-600"
                    required
                  />
                </div>

                <div>
                  <label className="block text-[10px] font-bold text-slate-700 uppercase mb-0.5">
                    Query Category
                  </label>
                  <select
                    value={ticketCategory}
                    onChange={(e) => setTicketCategory(e.target.value)}
                    className="w-full px-3 py-1.5 text-xs rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-blue-600 bg-white"
                  >
                    <option value="Eligibility Query">Eligibility Query</option>
                    <option value="Document Upload Help">Document Upload Help</option>
                    <option value="Application Link Issue">Application Link Issue</option>
                    <option value="Other">Other Assistance</option>
                  </select>
                </div>

                <div>
                  <label className="block text-[10px] font-bold text-slate-700 uppercase mb-0.5">
                    Message / Question
                  </label>
                  <textarea
                    rows={3}
                    value={ticketMessage}
                    onChange={(e) => setTicketMessage(e.target.value)}
                    placeholder="Describe your question or issue..."
                    className="w-full px-3 py-1.5 text-xs rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-blue-600"
                    required
                  />
                </div>

                <button
                  type="submit"
                  className="w-full py-2 px-3 rounded-lg bg-blue-900 hover:bg-blue-950 text-white font-bold text-xs shadow-sm transition-colors flex items-center justify-center gap-1.5"
                >
                  <Send className="w-3.5 h-3.5" />
                  <span>Submit Support Request</span>
                </button>
              </form>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
