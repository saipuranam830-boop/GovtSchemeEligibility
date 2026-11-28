const nodemailer = require('nodemailer');

// Create transporter function
const createTransporter = () => {
  const user = process.env.EMAIL_USER || process.env.GMAIL_USER;
  const pass = process.env.EMAIL_PASS || process.env.GMAIL_APP_PASSWORD;

  if (user && pass && user.trim() !== '' && pass.trim() !== '' && !user.includes('your_gmail') && !pass.includes('your_16_digit')) {
    // If custom SMTP host is defined
    if (process.env.SMTP_HOST) {
      return nodemailer.createTransport({
        host: process.env.SMTP_HOST,
        port: parseInt(process.env.SMTP_PORT || '587', 10),
        secure: process.env.SMTP_SECURE === 'true',
        auth: {
          user: user.trim(),
          pass: pass.trim().replace(/\s+/g, ''),
        },
      });
    }

    // Default to direct Gmail Service (smtp.gmail.com)
    return nodemailer.createTransport({
      service: 'gmail',
      host: 'smtp.gmail.com',
      port: 465,
      secure: true,
      auth: {
        user: user.trim(),
        pass: pass.trim().replace(/\s+/g, ''),
      },
      tls: {
        rejectUnauthorized: false,
      },
    });
  }

  return null;
};

// Send email via EmailJS API
const sendViaEmailJS = async (toEmail, recipientName, otp) => {
  const serviceId = process.env.EMAILJS_SERVICE_ID;
  const templateId = process.env.EMAILJS_TEMPLATE_ID;
  const publicKey = process.env.EMAILJS_PUBLIC_KEY || process.env.EMAILJS_USER_ID;
  const privateKey = process.env.EMAILJS_PRIVATE_KEY || process.env.EMAILJS_ACCESS_TOKEN;

  if (!serviceId || !templateId || !publicKey) {
    return null; // EmailJS not fully configured
  }

  const payload = {
    service_id: serviceId.trim(),
    template_id: templateId.trim(),
    user_id: publicKey.trim(),
    template_params: {
      to_name: recipientName || 'Citizen',
      user_name: recipientName || 'Citizen',
      name: recipientName || 'Citizen',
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
    },
  };

  if (privateKey) {
    payload.accessToken = privateKey.trim();
  }

  try {
    const response = await fetch('https://api.emailjs.com/api/v1.0/email/send', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(payload),
    });

    if (response.ok) {
      console.log(`[EmailJS Service] OTP sent successfully to ${toEmail} via EmailJS.`);
      return { sent: true, provider: 'EmailJS' };
    } else {
      const errorText = await response.text();
      console.warn(`[EmailJS Service Warning] Response status ${response.status}: ${errorText}`);
      return { sent: false, reason: 'EMAILJS_ERROR', error: errorText };
    }
  } catch (err) {
    console.error(`[EmailJS Service Error] ${err.message}`);
    return { sent: false, reason: 'EMAILJS_FAILED', error: err.message };
  }
};

/**
 * Send Password Reset OTP Email (Supports EmailJS and Gmail SMTP)
 * @param {string} toEmail - Recipient email
 * @param {string} recipientName - Citizen / User's full name
 * @param {string} otp - 6 digit one-time password
 */
const sendPasswordResetOtpEmail = async (toEmail, recipientName, otp) => {
  let lastEmailJsError = null;

  // 1. Try EmailJS first if configured
  if (process.env.EMAILJS_SERVICE_ID && process.env.EMAILJS_TEMPLATE_ID && (process.env.EMAILJS_PUBLIC_KEY || process.env.EMAILJS_USER_ID)) {
    const emailJsResult = await sendViaEmailJS(toEmail, recipientName, otp);
    if (emailJsResult && emailJsResult.sent) {
      return emailJsResult;
    }
    lastEmailJsError = emailJsResult?.error || 'EmailJS sending failed';
  }

  // 2. Try Gmail / SMTP Transporter
  const transporter = createTransporter();

  if (!transporter) {
    console.warn('[Email Service] Neither active EmailJS nor Gmail credentials configured in server/.env.');
    return {
      sent: false,
      reason: lastEmailJsError ? 'EMAILJS_FAILED' : 'MISSING_CREDENTIALS',
      error: lastEmailJsError || 'Email credentials not configured in server/.env',
      message: lastEmailJsError ? `EmailJS error: ${lastEmailJsError}` : 'Email credentials not configured in server/.env',
    };
  }

  const senderEmail = process.env.EMAIL_FROM || process.env.EMAIL_USER || process.env.GMAIL_USER;

  const htmlContent = `
    <!DOCTYPE html>
    <html>
    <head>
      <meta charset="utf-8">
      <style>
        body { font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; background-color: #f8fafc; margin: 0; padding: 20px; color: #1e293b; }
        .container { max-width: 580px; margin: 0 auto; background: #ffffff; border-radius: 12px; overflow: hidden; box-shadow: 0 4px 16px rgba(0,0,0,0.06); border: 1px solid #e2e8f0; }
        .header { background: linear-gradient(135deg, #0f172a 0%, #1e3a8a 100%); padding: 32px 24px; text-align: center; color: #ffffff; }
        .badge { display: inline-block; background: rgba(255,255,255,0.15); border: 1px solid rgba(255,255,255,0.25); border-radius: 20px; padding: 4px 14px; font-size: 12px; letter-spacing: 0.5px; text-transform: uppercase; margin-bottom: 12px; color: #93c5fd; }
        .title { margin: 0; font-size: 24px; font-weight: 700; }
        .subtitle { margin: 6px 0 0 0; font-size: 13px; color: #cbd5e1; }
        .content { padding: 32px 28px; }
        .greeting { font-size: 16px; font-weight: 600; margin-bottom: 12px; color: #0f172a; }
        .message { font-size: 14px; line-height: 1.6; color: #475569; margin-bottom: 24px; }
        .otp-box { background: #f0fdf4; border: 2px dashed #16a34a; border-radius: 10px; padding: 20px; text-align: center; margin: 24px 0; }
        .otp-label { font-size: 12px; font-weight: 600; text-transform: uppercase; letter-spacing: 1px; color: #15803d; margin-bottom: 8px; }
        .otp-code { font-size: 36px; font-weight: 800; letter-spacing: 8px; color: #166534; font-family: monospace; }
        .validity { font-size: 12px; color: #64748b; margin-top: 8px; }
        .warning-box { background: #fffbeb; border-left: 4px solid #f59e0b; padding: 12px 16px; border-radius: 4px; margin: 24px 0; font-size: 13px; color: #92400e; }
        .footer { background: #f1f5f9; padding: 20px 24px; text-align: center; font-size: 12px; color: #64748b; border-top: 1px solid #e2e8f0; }
        .footer-note { margin: 4px 0; }
      </style>
    </head>
    <body>
      <div class="container">
        <div class="header">
          <div class="badge">🇮🇳 GovtSchemeEligibility Official Portal</div>
          <h1 class="title">Password Reset OTP</h1>
          <p class="subtitle">Citizen Welfare & Scheme Eligibility Portal</p>
        </div>
        <div class="content">
          <div class="greeting">Namaste, ${recipientName || 'Citizen'}</div>
          <p class="message">
            We received a request to reset the password for your GovtSchemeEligibility citizen account. Use the one-time verification code below to verify your identity and set a new password.
          </p>
          
          <div class="otp-box">
            <div class="otp-label">Your One-Time Password (OTP)</div>
            <div class="otp-code">${otp}</div>
            <div class="validity">⏱️ This code is valid for <strong>10 minutes</strong> only.</div>
          </div>

          <div class="warning-box">
            ⚠️ <strong>Security Notice:</strong> Do not share this OTP with anyone, including GovtSchemeEligibility agents or government officials. Our team will never ask for your OTP.
          </div>

          <p class="message" style="margin-bottom: 0; font-size: 13px;">
            If you did not request a password reset, you can safely ignore this email. Your account password remains unchanged.
          </p>
        </div>
        <div class="footer">
          <div class="footer-note">GovtSchemeEligibility - Government Welfare Scheme Eligibility Assistant</div>
          <div class="footer-note">Digital Public Infrastructure for Indian Citizens</div>
        </div>
      </div>
    </body>
    </html>
  `;

  try {
    const info = await transporter.sendMail({
      from: `"GovtSchemeEligibility Portal" <${senderEmail}>`,
      to: toEmail,
      subject: `[GovtSchemeEligibility] Your Password Reset OTP: ${otp}`,
      text: `Namaste ${recipientName || 'Citizen'},\n\nYour GovtSchemeEligibility password reset OTP is: ${otp}\n\nThis OTP is valid for 10 minutes. Do not share it with anyone.\n\nGovtSchemeEligibility AI Portal`,
      html: htmlContent,
    });

    console.log(`[Email Service] Password reset OTP sent to ${toEmail} | Message ID: ${info.messageId}`);
    return {
      sent: true,
      messageId: info.messageId,
    };
  } catch (error) {
    console.error(`[Email Service Error] Failed to send email to ${toEmail}:`, error.message);
    return {
      sent: false,
      reason: 'SEND_FAILED',
      error: error.message,
    };
  }
};

module.exports = {
  sendPasswordResetOtpEmail,
};
