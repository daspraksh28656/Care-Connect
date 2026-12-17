const nodemailer = require('nodemailer');

// Initialize Transporter
let transporter = null;

function getTransporter() {
  if (transporter) return transporter;

  const emailUser = process.env.EMAIL_USER || process.env.GMAIL_USER;
  const emailPass = process.env.EMAIL_PASS || process.env.GMAIL_PASS;

  // 1. Prioritize Direct Gmail Service (Zero-Config SMTP for Gmail)
  if (emailUser && emailPass) {
    try {
      transporter = nodemailer.createTransport({
        service: 'gmail',
        auth: {
          user: emailUser.trim(),
          pass: emailPass.replace(/\s+/g, '') // auto-strip spaces from Google App Password
        }
      });
      console.log('✓ Configured direct Gmail SMTP transporter for:', emailUser.trim());
      return transporter;
    } catch (err) {
      console.warn('⚠️ Could not initialize Gmail transporter:', err.message);
      transporter = null;
    }
  }

  // 2. Custom SMTP fallback
  const host = process.env.SMTP_HOST;
  const user = process.env.SMTP_USER;
  const pass = process.env.SMTP_PASS;
  const port = parseInt(process.env.SMTP_PORT || '587', 10);

  if (host && user && pass) {
    try {
      transporter = nodemailer.createTransport({
        host,
        port,
        secure: port === 465,
        auth: { user, pass }
      });
      console.log('✓ Configured live custom SMTP mail transporter:', host);
      return transporter;
    } catch (err) {
      console.warn('⚠️ Could not initialize custom SMTP transporter:', err.message);
      transporter = null;
    }
  }

  return null;
}

/**
 * Send 6-Digit Email OTP for Registration Verification
 * @param {string} email - Recipient email
 * @param {string} otp - 6-digit OTP code
 * @param {string} name - Recipient full name
 * @param {string} role - Account role (donor, user/shelter, volunteer)
 */
async function sendRegistrationOtp(email, otp, name = 'Community Member', role = 'Member') {
  const cleanEmail = (email || '').toLowerCase().trim();
  const roleTitle = role === 'donor' ? 'Food & Clothes Donor' : role === 'volunteer' ? 'Volunteer Driver' : 'Recipient Shelter / Community Home';

  // Always log prominently to Node.js terminal
  console.log('\n======================================================');
  console.log('📩 [EMAIL OTP VERIFICATION DISPATCHED]');
  console.log(`   Recipient: ${cleanEmail} (${name})`);
  console.log(`   Role:      ${roleTitle}`);
  console.log(`   🔐 OTP:    ${otp}`);
  console.log('   Validity:  10 Minutes');
  console.log('======================================================\n');

  const senderUser = process.env.EMAIL_USER || process.env.GMAIL_USER || process.env.SMTP_USER || 'no-reply@careconnect.org';

  const mailOptions = {
    from: process.env.SMTP_FROM || `"Care Connect Kolkata" <${senderUser}>`,
    to: cleanEmail,
    subject: `Your Care Connect Verification Code: ${otp}`,
    text: `Hello ${name},\n\nYour 6-digit email verification code for Care Connect Kolkata is: ${otp}\n\nThis code will expire in 10 minutes. Please enter it on the registration page to verify your account.\n\nThank you,\nCare Connect Team`,
    html: `
      <!DOCTYPE html>
      <html>
      <head>
        <meta charset="utf-8">
        <style>
          body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; background: #faf8f5; margin: 0; padding: 24px; color: #1c1917; }
          .container { max-width: 540px; margin: 0 auto; background: #ffffff; border-radius: 18px; border: 1px solid #e7e5e4; padding: 36px 32px; box-shadow: 0 4px 20px rgba(0,0,0,0.06); }
          .header { text-align: center; border-bottom: 2px solid #f5f2eb; padding-bottom: 22px; margin-bottom: 24px; }
          .brand { font-size: 24px; font-weight: 700; color: #15803d; letter-spacing: -0.5px; }
          .tagline { font-size: 13px; color: #78716c; margin-top: 4px; }
          .badge { display: inline-block; background: #dcfce7; color: #166534; font-size: 11px; font-weight: 700; padding: 4px 12px; border-radius: 999px; text-transform: uppercase; margin-bottom: 14px; }
          .title { font-size: 20px; font-weight: 700; margin: 0 0 10px; color: #1c1917; }
          .otp-card { background: #fdfaf3; border: 2px dashed #15803d; border-radius: 14px; padding: 20px; text-align: center; margin: 24px 0; }
          .otp-code { font-size: 34px; font-weight: 800; letter-spacing: 8px; color: #15803d; font-family: 'Courier New', monospace; }
          .otp-note { font-size: 12px; color: #78716c; margin-top: 8px; }
          .footer { font-size: 12px; color: #a8a29e; text-align: center; margin-top: 32px; border-top: 1px solid #f5f2eb; padding-top: 18px; }
        </style>
      </head>
      <body>
        <div class="container">
          <div class="header">
            <div class="brand">Care Connect</div>
            <div class="tagline">Kolkata Surplus Food & Clothes Donation Platform</div>
          </div>
          <div style="text-align:center;">
            <span class="badge">Email Verification</span>
            <h2 class="title">Verify Your Email Address</h2>
            <p style="color:#57534e; font-size:14px; margin:0 0 20px;">Hello <strong>${name}</strong>, thank you for joining Care Connect as a <strong>${roleTitle}</strong>. Please enter the verification code below to activate your account:</p>
          </div>
          <div class="otp-card">
            <div class="otp-code">${otp}</div>
            <div class="otp-note">⏱ This One-Time Password (OTP) is valid for 10 minutes.</div>
          </div>
          <p style="font-size:13px; color:#78716c; line-height:1.5;">If you did not initiate this registration, please ignore this email. No account will be created without this verification code.</p>
          <div class="footer">
            Care Connect Kolkata • Connecting Donors, Shelters & Volunteers<br>
            Made with care for our community.
          </div>
        </div>
      </body>
      </html>
    `
  };

  const activeTransporter = getTransporter();
  if (activeTransporter) {
    try {
      const info = await activeTransporter.sendMail(mailOptions);
      console.log('✓ Direct email delivered to inbox via SMTP! Message ID:', info.messageId);
      return { success: true, mode: 'direct_email', messageId: info.messageId };
    } catch (smtpErr) {
      console.error('❌ Direct email dispatch error:', smtpErr.message);
      return { success: false, mode: 'error', error: smtpErr.message, fallbackOtp: otp };
    }
  }

  // Fallback when no credentials configured in .env yet
  console.warn('ℹ️ Notice: Direct email requires EMAIL_USER and EMAIL_PASS in .env. Falling back to simulated preview.');
  return { success: true, mode: 'simulated', warning: 'Set EMAIL_USER and EMAIL_PASS in .env for direct email delivery.' };
}

module.exports = {
  sendRegistrationOtp,
  getTransporter
};
