/**
 * Mail Controller
 * 
 * Handles email sending functionality using nodemailer.
 * 
 * Required Environment Variables:
 * - SMTP_HOST: SMTP server host (default: smtp.gmail.com)
 * - SMTP_PORT: SMTP server port (default: 587)
 * - SMTP_USER or EMAIL_USER: Email address for authentication
 * - SMTP_PASS or EMAIL_PASSWORD or EMAIL_APP_PASSWORD: Email password or app password
 * - APP_URL: Base URL of your application (for logo in emails)
 * - EMAIL_FROM_NAME: Name to display in "From" field (optional, default: "MotoParts")
 * - EMAIL_SUBJECT: Subject line for welcome emails (optional)
 * 
 * Example .env configuration:
 * SMTP_HOST=smtp.gmail.com
 * SMTP_PORT=587
 * SMTP_USER=your-email@gmail.com
 * SMTP_PASS=your-app-password
 * APP_URL=http://localhost:3000
 * EMAIL_FROM_NAME=MotoParts
 */
const nodemailer = require('nodemailer');
const path = require('path');
const fs = require('fs');
const ejs = require('ejs');

// Create reusable transporter object using SMTP transport
const createTransporter = () => {
  // Support both Laravel-style (MAIL_*) and custom (SMTP_*) environment variables
  const host = process.env.MAIL_HOST || process.env.SMTP_HOST || 'smtp.gmail.com';
  const port = parseInt(process.env.MAIL_PORT || process.env.SMTP_PORT || '587', 10);
  const username = process.env.MAIL_USERNAME || process.env.SMTP_USER || process.env.EMAIL_USER;
  const password =
    process.env.MAIL_PASSWORD ||
    process.env.SMTP_PASS ||
    process.env.EMAIL_PASSWORD ||
    process.env.EMAIL_APP_PASSWORD;

  if (!username || !password) {
    console.warn('SMTP credentials are missing. Please check your environment variables.');
  }

  // Determine secure setting based on encryption or port
  const encryption = (process.env.MAIL_ENCRYPTION || process.env.SMTP_SECURE || '').toLowerCase();
  let secure = false;
  if (encryption === 'ssl' || encryption === 'true' || port === 465) {
    secure = true;
  } else if (encryption === 'tls' || port === 587) {
    secure = false; // use STARTTLS via requireTLS option
  }

  return nodemailer.createTransport({
    host,
    port,
    secure,
    requireTLS: !secure && (encryption === 'tls' || port === 587),
    auth: username && password ? { user: username, pass: password } : undefined
  });
};

/**
 * Send welcome email with user credentials
 */
const sendWelcomeEmail = async (userData) => {
  try {
    const { name, email, username, password } = userData;

    // Validate email
    if (!email) {
      console.warn('No email provided for user, skipping email send');
      return { success: false, message: 'No email provided' };
    }

    // Create transporter
    const transporter = createTransporter();

    // Construct logo URL (use absolute URL for email)
    let logoUrl = '/Mailimage.png';
    if (process.env.APP_URL) {
      logoUrl = `${process.env.APP_URL.replace(/\/$/, '')}/Mailimage.png`;
    } else if (process.env.PORT) {
      // Fallback: construct from PORT if APP_URL not set
      const protocol = process.env.NODE_ENV === 'production' ? 'https' : 'http';
      logoUrl = `${protocol}://localhost:${process.env.PORT}/Mailimage.png`;
    }

    // Inline logo attachment if file exists
    const logoCid = 'motoparts-logo';
    const logoImagePath = path.join(__dirname, '../public/Mailimage.png');
    const attachments = [];
    let logoSrc = logoUrl;

    if (fs.existsSync(logoImagePath)) {
      attachments.push({
        filename: 'Mailimage.png',
        path: logoImagePath,
        cid: logoCid
      });
      logoSrc = `cid:${logoCid}`;
    }

    // Render email template
    const emailHtml = await ejs.renderFile(
      path.join(__dirname, '../views/Layout/Email.ejs'),
      {
        name: name,
        username: username,
        password: password,
        logoSrc: logoSrc
      }
    );

    // Determine "from" header (supports both MAIL_* and SMTP_* vars)
    const fromAddress =
      process.env.MAIL_FROM_ADDRESS ||
      process.env.SMTP_USER ||
      process.env.EMAIL_USER ||
      process.env.MAIL_USERNAME;
    const fromName = process.env.MAIL_FROM_NAME || process.env.EMAIL_FROM_NAME || 'MotoParts';

    // Email options
    const mailOptions = {
      from: fromAddress ? `"${fromName}" <${fromAddress}>` : undefined,
      to: email,
      subject: process.env.EMAIL_SUBJECT || 'Welcome to MotoParts - Your Account Credentials',
      html: emailHtml,
      attachments: attachments.length ? attachments : undefined
    };

    if (!mailOptions.from) {
      console.warn('MAIL_FROM_ADDRESS/SMTP_USER is missing; email may be rejected by SMTP server.');
    }

    // Send email
    const info = await transporter.sendMail(mailOptions);
    console.log('Welcome email sent:', info.messageId);
    
    return {
      success: true,
      messageId: info.messageId
    };
  } catch (error) {
    console.error('Error sending welcome email:', error);
    return {
      success: false,
      error: error.message
    };
  }
};

module.exports = {
  sendWelcomeEmail,
  createTransporter
};

