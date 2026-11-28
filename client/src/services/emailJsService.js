import emailjs from '@emailjs/browser';

/**
 * Client-Side EmailJS OTP Sender
 * @param {string} toEmail - Citizen's registered email
 * @param {string} toName - Citizen's name
 * @param {string} otp - 6-digit OTP code
 */
export const sendOtpViaEmailJS = async (toEmail, toName, otp) => {
  const serviceId = import.meta.env.VITE_EMAILJS_SERVICE_ID;
  const templateId = import.meta.env.VITE_EMAILJS_TEMPLATE_ID;
  const publicKey = import.meta.env.VITE_EMAILJS_PUBLIC_KEY;

  if (!serviceId || !templateId || !publicKey) {
    return {
      success: false,
      message: 'EmailJS client keys not configured in client .env',
    };
  }

  try {
    const templateParams = {
      to_name: toName || 'Citizen',
      user_name: toName || 'Citizen',
      name: toName || 'Citizen',
      to_email: toEmail,
      recipient_email: toEmail,
      email: toEmail,
      user_email: toEmail,
      to: toEmail,
      reply_to: toEmail,
      from_name: 'GovtSchemeEligibility Portal',
      sender_name: 'GovtSchemeEligibility Portal',
      from_email: 'noreply@govtschemeeligibility.gov.in',
      company_name: 'GovtSchemeEligibility Portal',
      company_email: 'noreply@govtschemeeligibility.gov.in',
      company_mail: 'noreply@govtschemeeligibility.gov.in',
      support_email: 'helpdesk@govtschemeeligibility.gov.in',
      otp: otp,
      otp_code: otp,
      passcode: otp,
      code: otp,
      validity_time: '10 minutes',
      app_name: 'GovtSchemeEligibility',
      message: `Your GovtSchemeEligibility verification code is ${otp}. Valid for 10 minutes.`,
    };

    const res = await emailjs.send(serviceId, templateId, templateParams, publicKey);
    return {
      success: true,
      status: res.status,
      text: res.text,
    };
  } catch (error) {
    return {
      success: false,
      error: error.text || error.message || 'EmailJS sending failed',
    };
  }
};
