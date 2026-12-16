
const { Resend } = require("resend");

// Initialize Resend
const resend = new Resend(process.env.RESEND_API_KEY);

/**
 * Escape HTML to prevent HTML injection
 */
function escapeHTML(value) {
  return String(value).replace(/[&<>"']/g, (char) => {
    const entities = {
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#39;"
    };

    return entities[char];
  });
}

/**
 * Send 6-Digit Email OTP for Registration Verification
 *
 * @param {string} email - Recipient email
 * @param {string} otp - 6-digit OTP
 * @param {string} name - Recipient name
 * @param {string} role - Account role
 */
async function sendRegistrationOtp(
  email,
  otp,
  name = "Community Member",
  role = "Member"
) {
  try {
    const cleanEmail = (email || "").toLowerCase().trim();

    // Validate input
    if (!cleanEmail || !otp) {
      throw new Error("Email and OTP are required");
    }

    if (!process.env.RESEND_API_KEY) {
      throw new Error("RESEND_API_KEY is missing");
    }

    // Role title
    const roleTitle =
      role === "donor"
        ? "Food & Clothes Donor"
        : role === "volunteer"
        ? "Volunteer Driver"
        : "Recipient Shelter / Community Home";

    const safeName = escapeHTML(name);
    const safeRole = escapeHTML(roleTitle);
    const safeOtp = escapeHTML(otp);

    // Log email dispatch (never log the actual OTP)
    console.log("\n========================================");
    console.log("EMAIL OTP VERIFICATION DISPATCHED");
    console.log("Recipient:", cleanEmail);
    console.log("Role:", roleTitle);
    console.log("Validity: 10 Minutes");
    console.log("========================================\n");

    // Email sender
    const sender =
      process.env.RESEND_FROM ||
      "Care Connect <onboarding@resend.dev>";

    // Email content
    const mailOptions = {
      from: sender,
      to: [cleanEmail],

      subject: "Your Care Connect Verification Code",

      text: `Hello ${name},

Your 6-digit email verification code for Care Connect Kolkata is: ${otp}

This code will expire in 10 minutes.

Please enter this code on the registration page to verify your account.

Thank you,
Care Connect Team`,

      html: `
      <!DOCTYPE html>
      <html>
      <head>
        <meta charset="utf-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">

        <style>
          body {
            font-family: Arial, Helvetica, sans-serif;
            background: #faf8f5;
            margin: 0;
            padding: 24px;
            color: #1c1917;
          }

          .container {
            max-width: 540px;
            margin: 0 auto;
            background: #ffffff;
            border-radius: 18px;
            border: 1px solid #e7e5e4;
            padding: 36px 32px;
          }

          .header {
            text-align: center;
            border-bottom: 2px solid #f5f2eb;
            padding-bottom: 22px;
            margin-bottom: 24px;
          }

          .brand {
            font-size: 24px;
            font-weight: 700;
            color: #15803d;
          }

          .tagline {
            font-size: 13px;
            color: #78716c;
            margin-top: 4px;
          }

          .badge {
            display: inline-block;
            background: #dcfce7;
            color: #166534;
            font-size: 11px;
            font-weight: 700;
            padding: 4px 12px;
            border-radius: 999px;
            margin-bottom: 14px;
          }

          .title {
            font-size: 20px;
            font-weight: 700;
            color: #1c1917;
          }

          .otp-card {
            background: #fdfaf3;
            border: 2px dashed #15803d;
            border-radius: 14px;
            padding: 20px;
            text-align: center;
            margin: 24px 0;
          }

          .otp-code {
            font-size: 34px;
            font-weight: 800;
            letter-spacing: 8px;
            color: #15803d;
            font-family: 'Courier New', monospace;
          }

          .otp-note {
            font-size: 12px;
            color: #78716c;
            margin-top: 8px;
          }

          .footer {
            font-size: 12px;
            color: #a8a29e;
            text-align: center;
            margin-top: 32px;
            border-top: 1px solid #f5f2eb;
            padding-top: 18px;
          }
        </style>
      </head>

      <body>
        <div class="container">

          <div class="header">
            <div class="brand">Care Connect</div>

            <div class="tagline">
              Kolkata Surplus Food & Clothes Donation Platform
            </div>
          </div>

          <div style="text-align:center;">

            <span class="badge">
              Email Verification
            </span>

            <h2 class="title">
              Verify Your Email Address
            </h2>

            <p style="color:#57534e; font-size:14px;">
              Hello <strong>${safeName}</strong>,

              Thank you for joining Care Connect as a
              <strong>${safeRole}</strong>.

              Please enter the verification code below
              to activate your account.
            </p>

          </div>

          <div class="otp-card">

            <div class="otp-code">
              ${safeOtp}
            </div>

            <div class="otp-note">
              This One-Time Password (OTP)
              is valid for 10 minutes.
            </div>

          </div>

          <p style="font-size:13px; color:#78716c; line-height:1.5;">
            If you did not initiate this registration,
            please ignore this email.
          </p>

          <div class="footer">
            Care Connect Kolkata
            <br>
            Connecting Donors, Shelters & Volunteers
            <br>
            Made with care for our community.
          </div>

        </div>
      </body>
      </html>
      `
    };

    // Send email through Resend HTTPS API
    const { data, error } = await resend.emails.send(mailOptions);

    // Handle Resend errors
    if (error) {
      console.error("Resend Email Error:", error);

      return {
        success: false,
        mode: "error",
        error: error.message || "Email sending failed"
      };
    }

    console.log(
      "Verification email accepted by Resend:",
      data.id
    );

    return {
      success: true,
      mode: "resend",
      messageId: data.id
    };

  } catch (err) {
    console.error(
      "Email dispatch failed:",
      err.message
    );

    return {
      success: false,
      mode: "error",
      error: err.message
    };
  }
}

module.exports = {
  sendRegistrationOtp
};

