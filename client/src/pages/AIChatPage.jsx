import { useState, useEffect, useRef } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';
import { aiApi } from '../services/api';
import { AgentExecutionTrace } from '../components/ai/AgentExecutionTrace';
import { SchemeCard } from '../components/schemes/SchemeCard';
import { EligibilityResultModal } from '../components/schemes/EligibilityResultModal';
import {
  Bot,
  Send,
  Mic,
  MicOff,
  Volume2,
  VolumeX,
  Sparkles,
  User,
  RotateCcw,
  CheckCircle2,
} from 'lucide-react';

export const AIChatPage = () => {
  const { user } = useAuth();
  const { language } = useLanguage();
  const [searchParams] = useSearchParams();

  const [inputQuery, setInputQuery] = useState('');
  const [isListening, setIsListening] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [loading, setLoading] = useState(false);
  const [messages, setMessages] = useState([
    {
      id: 'welcome',
      sender: 'ai',
      text:
        language === 'te'
          ? 'నమస్కారం! నేను GovtSchemeEligibility AI సహాయకుడిని. మీ వయస్సు, వృత్తి, రాష్ట్రం మరియు ఆదాయం వివరాలు చెబితే, మీకు వర్తించే ప్రభుత్వ సంక్షేమ పథకాలను లెక్కిస్తాను.'
          : language === 'hi'
          ? 'नमस्ते! मैं GovtSchemeEligibility AI सहायक हूँ। अपने व्यवसाय, राज्य, आयु और वार्षिक आय के बारे में बताएं, मैं आपके लिए उपयुक्त सरकारी योजनाओं की पहचान करूँगा।'
          : 'Hello! I am GovtSchemeEligibility AI Assistant. Tell me about your age, occupation, state, annual income, or land holding, and our multi-agent RAG system will find all eligible government welfare schemes for you.',
      timestamp: new Date(),
    },
  ]);

  const [selectedResult, setSelectedResult] = useState(null);
  const [isResultModalOpen, setIsResultModalOpen] = useState(false);

  const messagesEndRef = useRef(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages, loading]);

  // Handle query from URL parameters if arriving from hero
  useEffect(() => {
    const urlQuery = searchParams.get('q');
    if (urlQuery && urlQuery.trim() !== '') {
      handleSend(urlQuery);
    }
  }, [searchParams]);

  // Speech Recognition (Mic Input)
  const toggleSpeechRecognition = () => {
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRecognition) {
      alert('Speech recognition is not supported in this browser. Please type your query.');
      return;
    }

    if (isListening) {
      setIsListening(false);
      return;
    }

    const recognition = new SpeechRecognition();
    recognition.continuous = false;
    recognition.interimResults = false;

    if (language === 'te') recognition.lang = 'te-IN';
    else if (language === 'hi') recognition.lang = 'hi-IN';
    else recognition.lang = 'en-IN';

    recognition.onstart = () => setIsListening(true);
    recognition.onresult = (event) => {
      const transcript = event.results[0][0].transcript;
      setInputQuery(transcript);
      setIsListening(false);
    };
    recognition.onerror = () => setIsListening(false);
    recognition.onend = () => setIsListening(false);

    recognition.start();
  };

  // Text-To-Speech
  const handleSpeakText = (text) => {
    if (!window.speechSynthesis) return;

    if (isSpeaking) {
      window.speechSynthesis.cancel();
      setIsSpeaking(false);
    } else {
      const plainText = text.replace(/[*#_`>]/g, '');
      const utterance = new SpeechSynthesisUtterance(plainText);
      if (language === 'te') utterance.lang = 'te-IN';
      else if (language === 'hi') utterance.lang = 'hi-IN';
      else utterance.lang = 'en-IN';

      utterance.onend = () => setIsSpeaking(false);
      utterance.onerror = () => setIsSpeaking(false);
      window.speechSynthesis.speak(utterance);
      setIsSpeaking(true);
    }
  };

  const handleSend = async (queryToSend = inputQuery) => {
    const text = (queryToSend || '').trim();
    if (!text) return;

    const userMessage = {
      id: Date.now().toString(),
      sender: 'user',
      text: text,
      timestamp: new Date(),
    };

    setMessages((prev) => [...prev, userMessage]);
    setInputQuery('');
    setLoading(true);

    try {
      const res = await aiApi.chat({
        query: text,
        language: language || 'en',
        profile: user?.profile || {},
      });

      if (res.data.success) {
        const aiMessage = {
          id: (Date.now() + 1).toString(),
          sender: 'ai',
          text: res.data.aiExplanation,
          extractedProfile: res.data.extractedProfile,
          recommendations: res.data.recommendations,
          executionTrace: res.data.executionTrace,
          metrics: res.data.metrics,
          deadlineAlerts: res.data.deadlineAlerts,
          disclaimer: res.data.disclaimer,
          timestamp: new Date(),
        };

        setMessages((prev) => [...prev, aiMessage]);
      }
    } catch (err) {
      const errorMessage = {
        id: (Date.now() + 1).toString(),
        sender: 'ai',
        text: 'Sorry, an error occurred while coordinating the agent workflow. Please try rephrasing your prompt or check your network.',
        timestamp: new Date(),
      };
      setMessages((prev) => [...prev, errorMessage]);
    } finally {
      setLoading(false);
    }
  };

  const samplePrompts = [
    'I am a 42-year-old farmer from Telangana. I own 2 acres of land and my annual income is ₹90,000. What schemes am I eligible for?',
    'నేను తెలంగాణకు చెందిన రైతును. 2 ఎకరాల భూమి ఉంది. నాకు ఏ పథకాలు వర్తిస్తాయి?',
    'मैं 20 वर्षीय छात्र हूँ और उच्च शिक्षा छात्रवृत्ति (Scholarship) की जानकारी चाहता हूँ।',
    'I am a female entrepreneur starting a small manufacturing unit looking for Mudra loans.',
  ];

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6">
      {/* Header */}
      <div className="gov-card p-6 border-l-4 border-l-amber-500 bg-white shadow-sm flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <span className="gov-badge bg-amber-100 text-amber-900 border border-amber-300">
              Autonomous Multi-Agent Assistant
            </span>
            <span className="text-xs text-slate-500">
              Active Language: <strong>{language === 'te' ? 'తెలుగు' : language === 'hi' ? 'हिन्दी' : 'English'}</strong>
            </span>
          </div>
          <h1 className="text-2xl font-bold text-slate-900 mt-1">
            AI Scheme Assistant (GovtSchemeEligibility)
          </h1>
          <p className="text-xs text-slate-600 mt-0.5">
            Grounded in official government guidelines using LLM Reasoning + RAG + Multi-Agent deterministic evaluation.
          </p>
        </div>

        <button
          onClick={() =>
            setMessages([
              {
                id: 'welcome_reset',
                sender: 'ai',
                text: 'Chat history cleared. How can I assist you with government welfare schemes today?',
                timestamp: new Date(),
              },
            ])
          }
          className="px-3 py-1.5 rounded-lg border border-slate-300 text-slate-600 hover:bg-slate-100 text-xs font-semibold flex items-center gap-1.5 transition-colors"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          <span>Reset Session</span>
        </button>
      </div>

      {/* Main Chat Container */}
      <div className="gov-card rounded-2xl border border-slate-200 shadow-md flex flex-col h-[70vh] bg-slate-50/50 overflow-hidden">
        {/* Messages Stream */}
        <div className="flex-1 p-4 sm:p-6 overflow-y-auto space-y-6">
          {messages.map((msg) => (
            <div
              key={msg.id}
              className={`flex items-start gap-3 ${
                msg.sender === 'user' ? 'flex-row-reverse' : 'flex-row'
              }`}
            >
              {/* Avatar */}
              <div
                className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 shadow-sm ${
                  msg.sender === 'user'
                    ? 'bg-blue-900 text-white'
                    : 'bg-amber-500 text-slate-950 font-bold'
                }`}
              >
                {msg.sender === 'user' ? <User className="w-4 h-4" /> : <Bot className="w-5 h-5" />}
              </div>

              {/* Message Bubble & Cards */}
              <div className={`space-y-3 max-w-3xl ${msg.sender === 'user' ? 'text-right' : 'text-left'}`}>
                <div
                  className={`p-4 rounded-2xl text-xs sm:text-sm leading-relaxed shadow-sm ${
                    msg.sender === 'user'
                      ? 'bg-blue-900 text-white rounded-tr-none'
                      : 'bg-white text-slate-900 border border-slate-200 rounded-tl-none'
                  }`}
                >
                  {/* Speaker Readout Button for AI messages */}
                  {msg.sender === 'ai' && (
                    <div className="flex items-center justify-between pb-2 mb-2 border-b border-slate-100 text-[11px] text-slate-500">
                      <span className="font-bold flex items-center gap-1 text-blue-900">
                        <Sparkles className="w-3.5 h-3.5 text-amber-500" /> GovtSchemeEligibility Grounded Response
                      </span>
                      <button
                        onClick={() => handleSpeakText(msg.text)}
                        className="flex items-center gap-1 hover:text-blue-700 font-semibold px-2 py-0.5 rounded hover:bg-slate-100"
                        title="Listen to response"
                      >
                        {isSpeaking ? <VolumeX className="w-3.5 h-3.5 text-emerald-600 animate-pulse" /> : <Volume2 className="w-3.5 h-3.5" />}
                        <span>{isSpeaking ? 'Mute' : 'Listen Voice'}</span>
                      </button>
                    </div>
                  )}

                  <div className="whitespace-pre-line prose-sm">{msg.text}</div>
                </div>

                {/* Extracted Profile Variables Badge Bar */}
                {msg.extractedProfile && (
                  <div className="p-3 rounded-xl bg-blue-50/80 border border-blue-200 text-xs flex flex-wrap items-center gap-2 text-left">
                    <span className="font-bold text-blue-950 text-[11px] uppercase tracking-wider">
                      Extracted Citizen Parameters:
                    </span>
                    {msg.extractedProfile.occupation && (
                      <span className="px-2 py-0.5 rounded bg-white font-semibold text-blue-900 border border-blue-200">
                        Occupation: {msg.extractedProfile.occupation}
                      </span>
                    )}
                    {msg.extractedProfile.state && (
                      <span className="px-2 py-0.5 rounded bg-white font-semibold text-blue-900 border border-blue-200">
                        State: {msg.extractedProfile.state}
                      </span>
                    )}
                    {msg.extractedProfile.age && (
                      <span className="px-2 py-0.5 rounded bg-white font-semibold text-blue-900 border border-blue-200">
                        Age: {msg.extractedProfile.age} yrs
                      </span>
                    )}
                    {msg.extractedProfile.annualIncome && (
                      <span className="px-2 py-0.5 rounded bg-white font-semibold text-blue-900 border border-blue-200">
                        Income: ₹{msg.extractedProfile.annualIncome.toLocaleString('en-IN')}
                      </span>
                    )}
                    {msg.extractedProfile.landAcres !== undefined && msg.extractedProfile.landAcres > 0 && (
                      <span className="px-2 py-0.5 rounded bg-white font-semibold text-blue-900 border border-blue-200">
                        Land: {msg.extractedProfile.landAcres} Acres
                      </span>
                    )}
                  </div>
                )}

                {/* Structured Scheme Recommendation Cards */}
                {msg.recommendations && msg.recommendations.length > 0 && (
                  <div className="space-y-3 pt-2 text-left">
                    <h4 className="text-xs font-bold text-slate-700 uppercase tracking-wider flex items-center gap-1.5">
                      <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                      Evaluated Scheme Cards ({msg.recommendations.length}):
                    </h4>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      {msg.recommendations.map((rec, rIdx) => (
                        <SchemeCard
                          key={rIdx}
                          scheme={rec}
                          evaluationStatus={rec.status}
                          confidenceScore={rec.confidenceScore}
                          onCheckEligibility={() => {
                            setSelectedResult({
                              scheme: rec,
                              evaluation: rec,
                            });
                            setIsResultModalOpen(true);
                          }}
                        />
                      ))}
                    </div>
                  </div>
                )}

                {/* Autonomous Multi-Agent Trace */}
                {msg.executionTrace && (
                  <AgentExecutionTrace trace={msg.executionTrace} metrics={msg.metrics} />
                )}
              </div>
            </div>
          ))}

          {/* Loading Animation */}
          {loading && (
            <div className="flex items-start gap-3">
              <div className="w-9 h-9 rounded-xl bg-amber-500 text-slate-950 flex items-center justify-center font-bold animate-pulse">
                <Bot className="w-5 h-5" />
              </div>
              <div className="p-4 rounded-2xl bg-white border border-slate-200 shadow-sm space-y-2">
                <div className="flex items-center gap-2 text-xs font-bold text-blue-900">
                  <span className="w-2 h-2 rounded-full bg-amber-500 animate-ping" />
                  <span>Multi-Agent Pipeline Executing:</span>
                </div>
                <p className="text-xs text-slate-500">
                  Profile Agent extracting variables → Scheme Retrieval querying RAG → Eligibility Agent checking constraints...
                </p>
              </div>
            </div>
          )}

          <div ref={messagesEndRef} />
        </div>

        {/* Input Bar */}
        <div className="p-4 bg-white border-t border-slate-200">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              handleSend();
            }}
            className="flex items-center gap-2"
          >
            <div className="relative flex-1">
              <input
                type="text"
                value={inputQuery}
                onChange={(e) => setInputQuery(e.target.value)}
                placeholder="Ask about schemes, e.g. 'I am a farmer from Telangana with 2 acres land...'"
                className="w-full pl-4 pr-10 py-3 text-xs sm:text-sm rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-blue-600 bg-slate-50 font-medium"
              />

              <button
                type="button"
                onClick={toggleSpeechRecognition}
                className={`absolute right-3 top-3 p-1 rounded-lg transition-colors ${
                  isListening
                    ? 'text-red-600 bg-red-100 animate-pulse'
                    : 'text-slate-400 hover:text-blue-700'
                }`}
                title={isListening ? 'Stop Mic' : 'Voice Input (Telugu / Hindi / English)'}
              >
                {isListening ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
              </button>
            </div>

            <button
              type="submit"
              disabled={loading || !inputQuery.trim()}
              className="p-3.5 rounded-xl bg-blue-900 hover:bg-blue-950 disabled:bg-slate-300 text-white font-bold transition-colors shadow-md flex items-center justify-center shrink-0"
            >
              <Send className="w-4 h-4" />
            </button>
          </form>

          {/* Quick Prompts Bar */}
          <div className="mt-3 flex items-center gap-2 overflow-x-auto pb-1 text-xs">
            <span className="text-[11px] font-bold text-slate-500 shrink-0">Try Prompt:</span>
            {samplePrompts.map((p, idx) => (
              <button
                key={idx}
                onClick={() => handleSend(p)}
                className="px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 font-medium whitespace-nowrap text-[11px] border border-slate-200 transition-colors"
              >
                {p.slice(0, 38)}...
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Eligibility Modal */}
      <EligibilityResultModal
        isOpen={isResultModalOpen}
        onClose={() => setIsResultModalOpen(false)}
        result={selectedResult}
      />
    </div>
  );
};
