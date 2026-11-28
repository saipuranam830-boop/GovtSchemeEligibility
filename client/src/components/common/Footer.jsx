import { Link } from 'react-router-dom';
import { ShieldCheck, PhoneCall, Mail, ExternalLink, Heart } from 'lucide-react';

export const Footer = () => {
  return (
    <footer className="bg-slate-950 text-slate-300 border-t border-slate-800 mt-20 pb-20 md:pb-8">
      {/* Tricolor decorative line */}
      <div className="tricolor-bar" />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-12 pb-8">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
          {/* Col 1: Brand & Research Scope */}
          <div className="md:col-span-1 space-y-4">
            <div>
              <span className="text-lg font-bold text-white tracking-tight">GovtSchemeEligibility</span>
              <p className="text-xs text-amber-400 font-medium">Government Scheme Assistant</p>
            </div>
            <p className="text-xs text-slate-400 leading-relaxed">
              An Agentic AI-based Government Scheme Eligibility Assistant integrating Large Language Models, Retrieval-Augmented Generation (RAG), and autonomous multi-agents to empower Indian citizens.
            </p>
            <div className="flex items-center gap-2 text-xs text-emerald-400 bg-emerald-950/60 border border-emerald-800/80 px-3 py-1.5 rounded-lg">
              <ShieldCheck className="w-4 h-4" />
              <span>Official Knowledge Base Grounded</span>
            </div>
          </div>

          {/* Col 2: Quick Links */}
          <div className="space-y-3">
            <h4 className="text-sm font-bold text-white uppercase tracking-wider">Quick Navigation</h4>
            <ul className="space-y-2 text-xs text-slate-400">
              <li>
                <Link to="/schemes" className="hover:text-amber-400 transition-colors">
                  Explore Welfare Schemes
                </Link>
              </li>
              <li>
                <Link to="/ai-assistant" className="hover:text-amber-400 transition-colors">
                  AI Scheme Assistant (Multilingual)
                </Link>
              </li>
              <li>
                <Link to="/deadlines" className="hover:text-amber-400 transition-colors">
                  Application Deadlines & Countdown
                </Link>
              </li>
              <li>
                <Link to="/help" className="hover:text-amber-400 transition-colors">
                  Frequently Asked Questions (FAQs)
                </Link>
              </li>
            </ul>
          </div>

          {/* Col 3: Government Portals Linked */}
          <div className="space-y-3">
            <h4 className="text-sm font-bold text-white uppercase tracking-wider">Official Portals</h4>
            <ul className="space-y-2 text-xs text-slate-400">
              <li>
                <a
                  href="https://www.myscheme.gov.in"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center gap-1 hover:text-amber-400 transition-colors"
                >
                  myScheme Portal <ExternalLink className="w-3 h-3 text-slate-500" />
                </a>
              </li>
              <li>
                <a
                  href="https://pmkisan.gov.in"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center gap-1 hover:text-amber-400 transition-colors"
                >
                  PM-KISAN Samman Nidhi <ExternalLink className="w-3 h-3 text-slate-500" />
                </a>
              </li>
              <li>
                <a
                  href="https://scholarships.gov.in"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center gap-1 hover:text-amber-400 transition-colors"
                >
                  National Scholarship Portal <ExternalLink className="w-3 h-3 text-slate-500" />
                </a>
              </li>
              <li>
                <a
                  href="https://pmjay.gov.in"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center gap-1 hover:text-amber-400 transition-colors"
                >
                  Ayushman Bharat PM-JAY <ExternalLink className="w-3 h-3 text-slate-500" />
                </a>
              </li>
              <li>
                <a
                  href="https://telangana.gov.in"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center gap-1 hover:text-amber-400 transition-colors"
                >
                  Government of Telangana <ExternalLink className="w-3 h-3 text-slate-500" />
                </a>
              </li>
            </ul>
          </div>

          {/* Col 4: National Helplines */}
          <div className="space-y-3">
            <h4 className="text-sm font-bold text-white uppercase tracking-wider">Toll-Free Helplines</h4>
            <div className="space-y-2 text-xs text-slate-400">
              <div className="flex items-center gap-2">
                <PhoneCall className="w-3.5 h-3.5 text-amber-400" />
                <span>Kisan Call Centre: <strong>1551</strong></span>
              </div>
              <div className="flex items-center gap-2">
                <PhoneCall className="w-3.5 h-3.5 text-emerald-400" />
                <span>Ayushman Bharat: <strong>14555</strong></span>
              </div>
              <div className="flex items-center gap-2">
                <PhoneCall className="w-3.5 h-3.5 text-pink-400" />
                <span>Women Helpline: <strong>181</strong></span>
              </div>
              <div className="flex items-center gap-2">
                <PhoneCall className="w-3.5 h-3.5 text-blue-400" />
                <span>Senior Citizens: <strong>14567</strong></span>
              </div>
              <div className="flex items-center gap-2">
                <Mail className="w-3.5 h-3.5 text-slate-400" />
                <span>support@govtschemeeligibility.gov.in</span>
              </div>
            </div>
          </div>
        </div>

        {/* Disclaimer & Copyright */}
        <div className="mt-10 pt-6 border-t border-slate-800 text-center md:text-left flex flex-col md:flex-row items-center justify-between gap-4 text-xs text-slate-500">
          <p className="max-w-2xl text-[11px] leading-relaxed">
            <strong>Disclaimer:</strong> GovtSchemeEligibility provides algorithmic eligibility estimations based on official public welfare guidelines. Final approval, benefit sanction, and fund disbursements are strictly subject to verification by designated Government departments and authorized officials.
          </p>
          <div className="flex items-center gap-1 text-[11px] shrink-0">
            <span>Built for Citizen Welfare with</span>
            <Heart className="w-3.5 h-3.5 text-red-500 fill-red-500" />
            <span>in India</span>
          </div>
        </div>
      </div>
    </footer>
  );
};
