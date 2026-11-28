/**
 * LLM Layer - Google Gemini Integration with Grounded RAG & Multi-Agent Synthesis
 * Supports Multilingual Generation (English, Telugu, Hindi) and deterministic grounded fallback
 */

const { GoogleGenerativeAI } = require('@google/generative-ai');

class LLMService {
  constructor() {
    this.apiKey = process.env.GEMINI_API_KEY || '';
    if (this.apiKey) {
      try {
        this.genAI = new GoogleGenerativeAI(this.apiKey);
      } catch (err) {
        console.warn('[Gemini LLM] Initialization error, using built-in reasoning engine:', err.message);
      }
    }
  }

  /**
   * Generate multilingual structured agentic response grounded in RAG & deterministic evaluations
   */
  async generateAgentResponse({ userQuery, profile, ragContext, recommendations, language = 'en', agentSteps = [] }) {
    const langNames = {
      en: 'English',
      te: 'Telugu (తెలుగు)',
      hi: 'Hindi (हिन्दी)',
    };

    const targetLang = langNames[language] || 'English';

    const systemPrompt = `You are "GovtSchemeEligibility", an official Government Welfare Scheme Eligibility Assistant for Indian citizens.
Your job is to explain welfare scheme eligibility clearly, accurately, and compassionately to rural citizens, farmers, students, women, and senior citizens.

CRITICAL RULES:
1. Ground your response strictly in the provided Official Knowledge Base and Agent Eligibility Analysis.
2. NEVER claim that a citizen is officially approved or guaranteed a scheme. Always use cautious, responsible language like: "Based on the available eligibility criteria, you appear potentially eligible...".
3. State the official source, required documents, and next steps clearly.
4. Respond completely in the requested language: ${targetLang}.
   - Keep official scheme names recognizable (e.g. PM-KISAN, Rythu Bharosa, Ayushman Bharat).
   - If in Telugu, use natural, clear Telugu script.
   - If in Hindi, use natural, clear Devanagari script.
5. If certain information is missing or cannot be verified, state: "Information could not be verified from the latest available official source."`;

    const userPrompt = `
Citizen Query: "${userQuery}"

Extracted Citizen Profile:
- Occupation: ${profile.occupation || 'Not specified'}
- Age: ${profile.age || 'Not specified'}
- State: ${profile.state || 'All India'}
- Annual Income: ${profile.annualIncome ? '₹' + profile.annualIncome.toLocaleString('en-IN') : 'Not specified'}
- Land Holding: ${profile.landAcres || 0} acres
- Category: ${profile.category || 'General'}

Official RAG Knowledge Context:
${ragContext || 'No additional text chunks found.'}

Evaluated Schemes & Eligibility Status:
${JSON.stringify(recommendations.topSchemes, null, 2)}

Please write a helpful, structured, and encouraging response for the citizen in ${targetLang}. Include:
1. Warm acknowledgment of their profile.
2. Summary of schemes they are eligible / potentially eligible for with benefits.
3. Why they qualify (matched criteria).
4. Missing requirements or documents to prepare.
5. Clear next steps and official application link.
6. Standard government disclaimer.`;

    if (this.apiKey && this.genAI) {
      try {
        const model = this.genAI.getGenerativeModel({ model: 'gemini-1.5-flash' });
        const result = await model.generateContent(`${systemPrompt}\n\n${userPrompt}`);
        const response = await result.response;
        const text = response.text();
        if (text) return text;
      } catch (error) {
        console.warn('[Gemini LLM API Warning]', error.message, '- Falling back to built-in Multilingual Reasoning Generator.');
      }
    }

    // Built-in Grounded Multilingual Reasoning Generator (Fallback)
    return this.generateGroundedResponseFallback({ profile, recommendations, language, userQuery });
  }

  generateGroundedResponseFallback({ profile, recommendations, language, userQuery }) {
    const top = recommendations.topSchemes || [];

    if (language === 'te') {
      // Telugu Response
      if (top.length === 0) {
        return `నమస్కారం. మీ ప్రశ్న ఆధారంగా మీ అర్హతలను పరిశీలించాము. మీ ప్రొఫైల్ వివరాలు (${profile.occupation || 'పౌరుడు'}, ${profile.state || 'భారతదేశం'}) ప్రకారం ప్రస్తుతం సరిగ్గా సరిపోయే పథకాలను నిర్ధారించడానికి మరింత సమాచారం అవసరం.\n\nదయచేసి మీ వయస్సు, వార్షిక ఆదాయం మరియు భూమి వివరాలను తెలియజేయండి.`;
      }

      let teText = `నమస్కారం! మీ వివరాలు (వృత్తి: ${profile.occupation || 'రైతు/పౌరుడు'}, రాష్ట్రం: ${profile.state || 'తెలంగాణ'}, వార్షిక ఆదాయం: ₹${(profile.annualIncome || 90000).toLocaleString('en-IN')}) ఆధారంగా, మా AI ఏజెంట్ క్రింది ప్రభుత్వ సంక్షేమ పథకాలను గుర్తించింది:\n\n`;

      top.forEach((s, idx) => {
        teText += `📌 ${idx + 1}. **${s.schemeName}**\n`;
        teText += `• **అర్హత స్థితి:** ${s.status === 'Eligible' ? 'అర్హులు (Eligible) ✓' : 'అర్హత పొందే అవకాశం ఉంది (Potentially Eligible) ⏳'}\n`;
        teText += `• **ప్రయోజనాలు:** ${s.benefits}\n`;
        teText += `• **ఎందుకు వర్తిస్తుంది:** ${s.whyRecommended}\n`;
        teText += `• **అవసరమైన పత్రాలు:** ${s.documentsRequired.slice(0, 3).join(', ')}\n`;
        teText += `• **దరఖాస్తు విధానం:** అధికారిక పోర్టల్ (${s.sourceName}) ద్వారా దరఖాస్తు చేసుకోవచ్చు: ${s.applicationUrl}\n\n`;
      });

      teText += `ℹ️ **గమనిక:** ఇది అధికారిక సమాచారం ఆధారంగా రూపొందించిన సూచన మాత్రమే. తుది ఆమోదం సంబంధిత ప్రభుత్వ శాఖ నిర్ణయంపై ఆధారపడి ఉంటుంది.`;
      return teText;
    }

    if (language === 'hi') {
      // Hindi Response
      if (top.length === 0) {
        return `नमस्ते। आपके द्वारा दी गई जानकारी के आधार पर, योजनाओं की पात्रता की पुष्टि करने के लिए कुछ और जानकारी की आवश्यकता है। कृपया अपनी आयु, वार्षिक आय और राज्य का विवरण अपडेट करें।`;
      }

      let hiText = `नमस्ते! आपके विवरण (व्यवसाय: ${profile.occupation || 'नागरिक'}, राज्य: ${profile.state || 'भारत'}, आय: ₹${(profile.annualIncome || 90000).toLocaleString('en-IN')}) के आधार पर, हमारे AI एजेंट ने आपके लिए निम्नलिखित कल्याणकारी योजनाओं की पहचान की है:\n\n`;

      top.forEach((s, idx) => {
        hiText += `📌 ${idx + 1}. **${s.schemeName}**\n`;
        hiText += `• **पात्रता स्थिति:** ${s.status === 'Eligible' ? 'पात्र (Eligible) ✓' : 'संभावित रूप से पात्र (Potentially Eligible) ⏳'}\n`;
        hiText += `• **लाभ:** ${s.benefits}\n`;
        hiText += `• **पात्रता का कारण:** ${s.whyRecommended}\n`;
        hiText += `• **आवश्यक दस्तावेज:** ${s.documentsRequired.slice(0, 3).join(', ')}\n`;
        hiText += `• **आवेदन लिंक:** आधिकारिक पोर्टल (${s.sourceName}): ${s.applicationUrl}\n\n`;
      });

      hiText += `ℹ️ **सूचना:** उपलब्ध पात्रता मानदंडों के आधार पर आप संभावित रूप से पात्र प्रतीत होते हैं। अंतिम स्वीकृति संबंधित सरकारी विभाग द्वारा सत्यापन के अधीन है।`;
      return hiText;
    }

    // Default English Response
    if (top.length === 0) {
      return `Hello! Based on the information provided, we could not find an exact scheme match. More details about your age, annual income, or specific state may be required to confirm eligibility.`;
    }

    let enText = `Hello! Based on your profile information (Occupation: ${profile.occupation || 'Citizen'}, State: ${profile.state || 'All India'}, Annual Income: ₹${(profile.annualIncome || 90000).toLocaleString('en-IN')}${profile.landAcres ? `, Land: ${profile.landAcres} acres` : ''}), our Agentic AI system has evaluated the following government welfare schemes:\n\n`;

    top.forEach((s, idx) => {
      enText += `### ${idx + 1}. ${s.schemeName}\n`;
      enText += `* **Eligibility Status:** **${s.status}** (${s.confidenceScore}% match score)\n`;
      enText += `* **Primary Benefit:** ${s.benefits}\n`;
      enText += `* **Why You Qualify:** ${s.whyRecommended}\n`;
      enText += `* **Key Documents Needed:** ${s.documentsRequired.join(', ')}\n`;
      enText += `* **Official Portal:** [${s.sourceName}](${s.applicationUrl}) (Last verified: ${s.lastUpdated})\n\n`;
    });

    enText += `> **Important Disclaimer:** Based on available official criteria, you appear potentially eligible. Final approval and fund disbursement are strictly subject to verification by the respective Government department.`;
    return enText;
  }
}

module.exports = new LLMService();
