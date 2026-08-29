require('dotenv').config();
const express = require('express');
const cors = require('cors');
const Sentiment = require('sentiment');
const bcrypt = require('bcrypt');

const app = express();
const port = process.env.PORT || 3001;
const mongoose = require('mongoose');

const { MongoMemoryServer } = require('mongodb-memory-server');
const Complaint = require('./src/models/Complaint');
const User = require('./src/models/User');

async function connectDB() {
  try {
    await mongoose.connect('mongodb://127.0.0.1:27017/civiccare', { serverSelectionTimeoutMS: 2000 });
    console.log('✅ Connected to local MongoDB');
  } catch (err) {
    console.log('⚠️ Local MongoDB not found, starting In-Memory MongoDB instead...');
    const path = require('path');
    const fs = require('fs');
    const dbDir = path.join(__dirname, 'db');
    if (!fs.existsSync(dbDir)) {
      fs.mkdirSync(dbDir, { recursive: true });
    }
    const mongoServer = await MongoMemoryServer.create({
      instance: {
        dbPath: dbDir,
        storageEngine: 'wiredTiger'
      }
    });
    const uri = mongoServer.getUri();
    await mongoose.connect(uri);
    console.log('✅ Connected to In-Memory MongoDB (Persistent at ./backend/db)');
  }

  try {
    const adminExists = await User.findOne({ role: 'admin' });
    if (!adminExists) {
      const adminUser = new User({
        id: 'ADMIN001',
        name: 'Super Admin',
        email: 'admin@civiccare.com',
        phone: '0000000000',
        password: 'adminpassword',
        role: 'admin',
        ward: 'Central HQ'
      });
      await adminUser.save();
      console.log('✅ Default Admin Account created (admin@civiccare.com / adminpassword)');
    }

    const demoUserExists = await User.findOne({ email: 'user@civic.com' });
    if (!demoUserExists) {
      const demoUser = new User({
        id: 'USR001',
        name: 'Demo Citizen',
        email: 'user@civic.com',
        phone: '1234567890',
        password: 'password123',
        role: 'citizen',
        ward: 'Ward 1'
      });
      await demoUser.save();
      console.log('✅ Default Demo Account created (user@civic.com / password123)');
    }
  } catch (err) {
    console.error('⚠️ Failed to seed users:', err);
  }
}
connectDB();

app.use(cors());
app.use(express.json());
app.use('/uploads', express.static(require('path').join(__dirname, 'uploads')));

// ─── Email Helper ──────────────────────────────────────────────────────────────

const sendMailHelper = async (toEmail, subject, textContent) => {
  const nodemailer = require('nodemailer');
  
  // Try SMTP Config first
  const host = process.env.SMTP_HOST;
  const port = process.env.SMTP_PORT || 587;
  const user = process.env.SMTP_USER;
  const pass = process.env.SMTP_PASS;
  
  if (host && user && pass) {
    try {
      const transporter = nodemailer.createTransport({
        host,
        port: parseInt(port),
        secure: port == 465,
        auth: { user, pass }
      });
      await transporter.sendMail({
        from: `"${process.env.SMTP_FROM_NAME || 'CivicCare'}" <${process.env.SMTP_FROM_EMAIL || user}>`,
        to: toEmail,
        subject: subject,
        text: textContent,
        html: `<p>${textContent.replace(/\n/g, '<br>')}</p>`
      });
      console.log(`✉️ Email successfully sent via SMTP to ${toEmail}`);
      return;
    } catch (err) {
      console.warn(`⚠️ SMTP send failed, trying HTTP API fallback:`, err.message);
    }
  }

  // Fallback to Brevo HTTP API if BREVO_API_KEY is available
  const brevoApiKey = process.env.BREVO_API_KEY || pass;
  if (brevoApiKey) {
    try {
      const response = await fetch('https://api.brevo.com/v3/smtp/email', {
        method: 'POST',
        headers: {
          'accept': 'application/json',
          'api-key': brevoApiKey,
          'content-type': 'application/json'
        },
        body: JSON.stringify({
          sender: { name: 'CivicCare', email: 'noreply@civiccare.com' },
          to: [{ email: toEmail }],
          subject: subject,
          htmlContent: `<html><body><p>${textContent.replace(/\n/g, '<br>')}</p></body></html>`
        })
      });
      if (response.ok) {
        console.log(`✉️ Email successfully sent via Brevo HTTP API to ${toEmail}`);
        return;
      } else {
        const errData = await response.json();
        console.error('Brevo API Error:', errData);
      }
    } catch (err) {
      console.error('Brevo API Request Error:', err);
    }
  }

  // Console fallback
  console.warn('⚠️ No email service successfully sent the code. Printing to console:');
  console.log(`📧 To: ${toEmail}\nSubject: ${subject}\nBody: ${textContent}`);
};

// ─── In-Memory Data ────────────────────────────────────────────────────────────

// Users now stored in MongoDB

const otpStore = new Map();
const passwordResetStore = new Map();

function generateOtp() {
  return String(Math.floor(100000 + Math.random() * 900000));
}

function otpKey(type, identifier, purpose) {
  return `${purpose}:${type}:${identifier}`;
}



// ─── Auth ──────────────────────────────────────────────────────────────────────

app.post('/api/auth/send-otp', async (req, res) => {
  const type = req.body.type;
  const identifier = req.body.identifier || req.body.target || req.body.email || req.body.phone;
  const purpose = req.body.purpose || 'signup';

  if (!identifier || !type || !purpose) return res.status(400).json({ error: 'Missing required fields' });
  if (!['email', 'phone'].includes(type)) return res.status(400).json({ error: 'Invalid OTP type' });
  if (!['login', 'signup'].includes(purpose)) return res.status(400).json({ error: 'Invalid OTP purpose' });

  const normalized = identifier.toString().trim();
  if (!normalized) return res.status(400).json({ error: 'Enter a valid identifier' });

  const existingUser = await User.findOne(type === 'email' ? { email: normalized } : { phone: normalized });
  if (purpose === 'signup' && existingUser) {
    return res.status(409).json({ error: `A user with this ${type} already exists` });
  }
  if (purpose === 'login' && !existingUser) {
    return res.status(404).json({ error: `No user found for this ${type}` });
  }

  const otp = generateOtp();
  const key = otpKey(type, normalized, purpose);
  otpStore.set(key, { otp, identifier: normalized, type, purpose, expiresAt: Date.now() + 5 * 60 * 1000 });
  console.log(`[OTP] ${purpose.toUpperCase()} ${type}=${normalized} code=${otp}`);

  if (type === 'email') {
    const subject = `Verify your CivicCare account`;
    const message = `Welcome to CivicCare.\n\nYour verification code is: ${otp}\n\nThis code is valid for 5 minutes.`;
    await sendMailHelper(normalized, subject, message);
  }

  res.json({ message: 'OTP sent successfully.', nextStep: 'verify', expiresIn: 300, otp });
});

app.post('/api/auth/verify-otp', async (req, res) => {
  const type = req.body.type;
  const identifier = req.body.identifier || req.body.target || req.body.email || req.body.phone;
  const purpose = req.body.purpose || 'signup';
  const otp = req.body.otp;
  const { name, email, phone, password, ward } = req.body;

  if (!identifier || !otp || !purpose) return res.status(400).json({ error: 'Missing required fields' });
  const normalized = identifier.toString().trim();

  if (purpose === 'reset') {
    const emailKey = normalized.toLowerCase();
    const resetData = passwordResetStore.get(emailKey);
    if (!resetData) return res.status(404).json({ error: 'No OTP request found or OTP expired' });
    
    if (resetData.attempts >= 5) {
      passwordResetStore.delete(emailKey);
      return res.status(429).json({ error: 'Maximum verification attempts reached. Please request a new OTP.' });
    }
    
    resetData.attempts += 1;
    
    if (Date.now() > resetData.expiresAt) {
      passwordResetStore.delete(emailKey);
      return res.status(410).json({ error: 'OTP has expired. Please request a new OTP.' });
    }
    
    if (resetData.otp !== otp.toString().trim()) {
      return res.status(400).json({ error: 'Invalid OTP.' });
    }
    
    resetData.verified = true;
    return res.json({ success: true, message: 'OTP verified successfully.' });
  }

  if (!type) return res.status(400).json({ error: 'Missing type parameter' });
  const key = otpKey(type, normalized, purpose);
  const stored = otpStore.get(key);

  if (!stored) return res.status(404).json({ error: 'No OTP request found or OTP expired' });
  if (Date.now() > stored.expiresAt) {
    otpStore.delete(key);
    return res.status(410).json({ error: 'OTP expired' });
  }
  if (stored.otp !== otp.toString().trim()) {
    return res.status(400).json({ error: 'Invalid OTP code' });
  }

  otpStore.delete(key);

  if (purpose === 'login') {
    const user = await User.findOne(type === 'email' ? { email: normalized } : { phone: normalized });
    if (!user) return res.status(404).json({ error: 'User not found' });
    const { password: _, ...safeUser } = user.toObject();
    return res.json({ user: safeUser, token: `token_${user.id}` });
  }

  if (!name || !password) {
    return res.json({ success: true, message: `${type === 'email' ? 'Email' : 'Phone'} verified successfully.` });
  }

  const emailAddress = email || (type === 'email' ? normalized : '');
  const phoneNumber = phone || (type === 'phone' ? normalized : '');

  const existing = await User.findOne({ $or: [{email: emailAddress}, {phone: phoneNumber}] });
  if (existing) return res.status(409).json({ error: 'Account already exists with provided email or phone' });

  const count = await User.countDocuments();
  const newUser = new User({
    id: 'USR' + String(count + 1).padStart(3, '0'),
    name,
    email: emailAddress,
    phone: phoneNumber,
    password,
    ward: ward || 'Ward 1',
    role: 'citizen'
  });
  await newUser.save();
  const { password: _, ...safeUser } = newUser.toObject();
  res.status(201).json({ user: safeUser, token: `token_${newUser.id}` });
});

function validateEmail(email) {
  const re = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return re.test(email);
}

app.post('/api/auth/login', async (req, res) => {
  let { email, password } = req.body;
  if (!email || !password) return res.status(400).json({ success: false, message: 'Missing email or password' });
  
  email = email.trim().toLowerCase();
  
  if (!validateEmail(email)) {
    return res.status(400).json({ success: false, message: 'Please enter a valid email address.' });
  }

  try {
    const user = await User.findOne({ email });
    if (!user) return res.status(404).json({ success: false, message: 'Account not found. Please sign up first.' });
    
    // Check password
    let isMatch = false;
    if (!user.password.startsWith('$2b$') && !user.password.startsWith('$2a$')) {
      isMatch = (password === user.password);
      if (isMatch) {
         const salt = await bcrypt.genSalt(10);
         user.password = await bcrypt.hash(password, salt);
         await user.save();
      }
    } else {
      isMatch = await bcrypt.compare(password, user.password);
    }

    if (!isMatch) return res.status(401).json({ success: false, message: 'Incorrect password.' });

    const { password: _, ...safeUser } = user.toObject();
    res.json({ success: true, token: `token_${user.id}`, user: safeUser });
  } catch(e) {
    console.error('Login Error:', e);
    res.status(500).json({ success: false, message: 'Server Error', error: e.message });
  }
});

const handleSignupRoute = async (req, res) => {
  let { name, email, phone, password, ward } = req.body;
  if (!name || !email || !password) return res.status(400).json({ success: false, message: 'Missing required fields' });
  
  email = email.trim().toLowerCase();

  if (!validateEmail(email)) {
    return res.status(400).json({ success: false, message: 'Please enter a valid email address.' });
  }

  if (email.endsWith('@civiccare.com')) {
    return res.status(403).json({ success: false, message: 'Admin accounts cannot be created via public registration.' });
  }

  try {
    const existingEmail = await User.findOne({ email });
    if (existingEmail) return res.status(409).json({ success: false, message: 'Email already registered' });
    
    if (phone) {
      const existingPhone = await User.findOne({ phone });
      if (existingPhone) return res.status(409).json({ success: false, message: 'Phone number already registered' });
    }

    // Proceed directly to user creation
    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(password, salt);

    const count = await User.countDocuments();
    const newUser = new User({
      id: 'USR' + String(count + 1).padStart(3, '0'),
      name, email, phone: phone || String(Math.floor(Math.random()*1000000000)), 
      password: hashedPassword, 
      ward: ward || 'Ward 1',
      role: 'citizen'
    });
    
    await newUser.save();
    
    // Verify it was saved
    const savedUser = await User.findOne({ email });
    if (!savedUser) {
      return res.status(500).json({ success: false, message: 'Unable to create account.', error: 'Database verification failed' });
    }

    res.status(201).json({ success: true, message: 'Account created successfully.' });
  } catch(e) {
    res.status(500).json({ success: false, message: 'Unable to create account.', error: e.message });
  }
};

app.post('/api/auth/signup', handleSignupRoute);
app.post('/api/auth/register', handleSignupRoute);

// ─── OTP VERIFICATION SYSTEM ──────────────────────────────────────────────────

const verificationStore = new Map();

app.post('/api/auth/send-signup-otp', async (req, res) => {
  let { email, phone } = req.body;
  if (!email || !phone) return res.status(400).json({ success: false, message: 'Email and Phone are required' });
  
  email = email.trim().toLowerCase();
  
  try {
    const existingEmail = await User.findOne({ email });
    if (existingEmail) return res.status(409).json({ success: false, message: 'Email already registered.' });
    
    const existingPhone = await User.findOne({ phone });
    if (existingPhone) return res.status(409).json({ success: false, message: 'Mobile number already registered.' });

    // Generate secure 6-digit OTPs
    const emailOtp = String(Math.floor(100000 + Math.random() * 900000));
    const phoneOtp = String(Math.floor(100000 + Math.random() * 900000));
    
    verificationStore.set(email + phone, {
      emailOtp,
      phoneOtp,
      emailVerified: false,
      phoneVerified: false,
      expiresAt: Date.now() + 5 * 60 * 1000, // 5 minutes validity
      attempts: 0
    });

    const brevoApiKey = process.env.BREVO_API_KEY;
    if (brevoApiKey) {
      try {
        const response = await fetch('https://api.brevo.com/v3/smtp/email', {
          method: 'POST',
          headers: {
            'accept': 'application/json',
            'api-key': brevoApiKey,
            'content-type': 'application/json'
          },
          body: JSON.stringify({
            sender: { name: 'CIVICCARE', email: 'noreply@civiccare.com' },
            to: [{ email: email, name: 'Citizen' }],
            subject: 'Verify your CIVICCARE Account',
            htmlContent: `<html><body><p>Hello,</p><p>Welcome to CIVICCARE.</p><p>Your verification code is <b>${emailOtp}</b></p><p>This code expires in 5 minutes. Do not share this OTP with anyone.</p><br/><p>Regards,<br>CIVICCARE Team</p></body></html>`
          })
        });
        
        if (!response.ok) {
           const errData = await response.json();
           console.error('Brevo Error:', errData);
           return res.status(500).json({ success: false, message: 'Failed to send OTP email.' });
        }
      } catch (err) {
        console.error('Brevo Request Error:', err);
        return res.status(500).json({ success: false, message: 'Failed to send OTP email due to server error.' });
      }
    } else {
      console.warn('BREVO_API_KEY is not configured in .env. Logging to console instead.');
      console.log('📧 Email:', email, ' | OTP:', emailOtp);
    }

    console.log('📱 Phone:', phone, ' | OTP:', phoneOtp); // SMS mock

    res.json({ success: true, message: 'OTPs sent successfully.' });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Server Error', error: err.message });
  }
});

app.post('/api/auth/verify-signup-otp', async (req, res) => {
  let { email, phone, type, otp } = req.body;
  email = email.trim().toLowerCase();
  const key = email + phone;
  
  const record = verificationStore.get(key);
  if (!record || Date.now() > record.expiresAt) {
    return res.status(400).json({ success: false, message: 'OTP expired or invalid request. Please request a new OTP.' });
  }

  if (record.attempts >= 5) {
    verificationStore.delete(key);
    return res.status(429).json({ success: false, message: 'Maximum attempts reached. Request a new OTP.' });
  }

  record.attempts += 1;

  if (type === 'email') {
    if (record.emailOtp === otp) {
      record.emailVerified = true;
      return res.json({ success: true, message: 'Email verified successfully.' });
    }
  } else if (type === 'phone') {
    if (record.phoneOtp === otp) {
      record.phoneVerified = true;
      return res.json({ success: true, message: 'Mobile number verified successfully.' });
    }
  }

  res.status(400).json({ success: false, message: 'Incorrect OTP.' });
});

app.post('/api/auth/forgot-password', async (req, res) => {
  let { email } = req.body;
  if (!email) return res.status(400).json({ error: 'Email is required.' });
  
  email = email.trim().toLowerCase();
  if (!validateEmail(email)) return res.status(400).json({ error: 'Please enter a valid email address.' });

  try {
    const user = await User.findOne({ email });
    if (!user) {
      return res.status(404).json({ error: 'Account does not exist. Please register first.' });
    }

    // Generate 6-digit OTP
    const otp = String(Math.floor(100000 + Math.random() * 900000));
    
    // Store OTP with 5 minute expiration
    passwordResetStore.set(email, {
      otp,
      expiresAt: Date.now() + 5 * 60 * 1000,
      attempts: 0,
      verified: false
    });

    console.log(`\n=========================================`);
    console.log(`🔐 PASSWORD RESET OTP GENERATED`);
    console.log(`📧 User: ${email}`);
    console.log(`🔑 OTP: ${otp}`);
    console.log(`=========================================\n`);

    const subject = `Reset your CivicCare Password`;
    const message = `Hello,\n\nYou requested a password reset for your CivicCare account.\n\nYour reset verification code is: ${otp}\n\nThis code is valid for 5 minutes. If you did not request this, please ignore this email.`;
    await sendMailHelper(email, subject, message);

    res.json({ message: 'OTP has been sent successfully.' });
  } catch (err) {
    console.error('Forgot password error:', err);
    res.status(500).json({ error: 'Server Error' });
  }
});

app.post('/api/auth/reset-password', async (req, res) => {
  let { email, otp, newPassword } = req.body;
  if (!email || !otp || !newPassword) return res.status(400).json({ error: 'Missing required fields.' });

  email = email.trim().toLowerCase();

  const resetData = passwordResetStore.get(email);
  if (!resetData) return res.status(400).json({ error: 'Invalid or expired OTP.' });
  
  if (Date.now() > resetData.expiresAt) {
    passwordResetStore.delete(email);
    return res.status(400).json({ error: 'OTP has expired. Please request a new OTP.' });
  }
  
  if (resetData.otp !== String(otp).trim()) {
    return res.status(400).json({ error: 'Invalid OTP.' });
  }

  if (!resetData.verified) {
    return res.status(400).json({ error: 'OTP has not been verified.' });
  }

  // Password Strength Validation
  const pwdRegex = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]{8,}$/;
  if (!pwdRegex.test(newPassword)) {
    return res.status(400).json({ error: 'Password must be at least 8 characters long, contain 1 uppercase, 1 lowercase, 1 number, and 1 special character.' });
  }

  try {
    const user = await User.findOne({ email });
    if (!user) return res.status(404).json({ error: 'User not found.' });

    // Securely hash password
    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(newPassword, salt);
    user.password = hashedPassword;
    await user.save();
    
    // Prevent OTP reuse after successful verification
    passwordResetStore.delete(email);

    res.json({ message: 'Password reset successful.' });
  } catch (err) {
    console.error('Reset password error:', err);
    res.status(500).json({ error: 'Server Error' });
  }
});

const CATEGORY_TO_DEPARTMENT = {
  'Water Supply': 'Water Works Department',
  'Street Lighting': 'Electrical Services',
  'Sanitation & Waste': 'Sanitation Department',
  'Road & Infrastructure': 'Public Works Department',
  'Public Health': 'Health Services',
  'Other': 'General Municipal Services',
};

const CATEGORY_KEYWORDS = {
  'Water Supply': ['water', 'leak', 'tap', 'pipeline', 'hydrant'],
  'Street Lighting': ['light', 'lamp', 'streetlight', 'bulb', 'fixture'],
  'Sanitation & Waste': ['garbage', 'trash', 'waste', 'drain', 'blockage', 'bins'],
  'Road & Infrastructure': ['road', 'pothole', 'pavement', 'street', 'broken', 'sinkhole'],
  'Public Health': ['mosquito', 'clinic', 'health', 'sanitary', 'disease', 'mosquitoes'],
};

function normalizeText(value) {
  return value.toString().toLowerCase().replace(/[^a-z0-9\s]/g, ' ').replace(/\s+/g, ' ').trim();
}

function inferCategory(description) {
  const normalized = normalizeText(description);
  const words = normalized.split(' ');
  let bestMatch = 'Other';
  let bestScore = 0;
  for (const [category, keywords] of Object.entries(CATEGORY_KEYWORDS)) {
    const score = keywords.reduce((acc, keyword) => acc + (words.includes(keyword) ? 1 : 0), 0);
    if (score > bestScore) {
      bestScore = score;
      bestMatch = category;
    }
  }
  return bestMatch;
}

function getResolutionHours(priority) {
  switch (priority) {
    case 'Critical': return 24;
    case 'High': return 48;
    case 'Medium': return 72;
    default: return 120;
  }
}

function formatETA(hours) {
  const date = new Date(Date.now() + hours * 3600000);
  return date.toLocaleDateString('en-GB', { month: 'short', day: 'numeric', year: 'numeric' });
}


// ─── Stats ─────────────────────────────────────────────────────────────────────

app.get('/api/stats', async (req, res) => {
  try {
    const total = await Complaint.countDocuments();
    const resolved = await Complaint.countDocuments({ status: 'Resolved' });
    const inProgress = await Complaint.countDocuments({ status: 'In Progress' });
    const pending = await Complaint.countDocuments({ status: 'Pending' });
    const rejected = await Complaint.countDocuments({ status: 'Rejected' });
    
    // Calculate active wards from DB
    const distinctWards = await Complaint.distinct('ward');
    
    res.json({
      complaintsResolved: String(resolved),
      activeWards: String(distinctWards.length),
      avgResponse: total > 0 ? '24h' : '0h',
      aiAccuracy: '100%',
      totalComplaints: total,
      inProgress,
      resolved,
      rejected,
      pending
    });
  } catch (e) {
    res.status(500).json({ error: 'Failed to fetch stats' });
  }
});

app.get('/api/analytics', async (req, res) => {
  try {
    const totalComplaints = await Complaint.countDocuments();
    const resolved = await Complaint.countDocuments({ status: 'Resolved' });
    const inProgress = await Complaint.countDocuments({ status: 'In Progress' });
    const pending = await Complaint.countDocuments({ status: 'Pending' });
    const rejected = await Complaint.countDocuments({ status: 'Rejected' });
    const totalUsers = await User.countDocuments();
    
    res.json({
      totalComplaints,
      totalUsers,
      byStatus: {
        resolved,
        inProgress,
        pending,
        rejected
      }
    });
  } catch (e) {
    res.status(500).json({ error: 'Failed to fetch analytics' });
  }
});

// ─── Users ─────────────────────────────────────────────────────────────────────

app.get('/api/users', async (req, res) => {
  try {
    const users = await User.find({}).select('-password').sort({ createdAt: -1 });
    res.json(users);
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch users' });
  }
});

// ─── Complaints ────────────────────────────────────────────────────────────────

app.get('/api/complaints', async (req, res) => {
  const { userId, status } = req.query;
  try {
    const filter = {};
    if (userId) filter.userId = userId;
    if (status && status !== 'All') filter.status = status;
    const result = await Complaint.find(filter).sort({ createdAt: -1 });
    res.json(result);
  } catch (err) {
    res.status(500).json({ error: 'Server error' });
  }
});

app.get('/api/complaints/:id', async (req, res) => {
  try {
    const complaint = await Complaint.findOne({ id: req.params.id });
    if (!complaint) return res.status(404).json({ error: 'Not found' });
    res.json(complaint);
  } catch (err) {
    res.status(500).json({ error: 'Server error' });
  }
});

app.post('/api/complaints', async (req, res) => {
  const { name, phone, ward, category, title, description, location, userId, priority, imageBase64, imageUri } = req.body;
  if (!name || !description || !location) {
    return res.status(400).json({ error: 'Missing required fields' });
  }

  try {
    const detectedCategory = category || inferCategory(description);
    const sentiment = new Sentiment();
    const result = sentiment.analyze(description);
    const autoUrgency = result.score < -2 ? 'Critical' : result.score < -1 ? 'High' : result.score > 0 ? 'Low' : 'Medium';
    const finalPriority = priority || autoUrgency;
    const department = CATEGORY_TO_DEPARTMENT[detectedCategory] || CATEGORY_TO_DEPARTMENT['Other'];
    const estimatedResolution = formatETA(getResolutionHours(finalPriority));

    const count = await Complaint.countDocuments();
    const num = String(count + 1).padStart(6, '0');
    const year = new Date().getFullYear();

    let imageUrls = [];
    if (imageBase64) {
      try {
        const fs = require('fs');
        const path = require('path');
        const uploadDir = path.join(__dirname, 'uploads');
        if (!fs.existsSync(uploadDir)) {
          fs.mkdirSync(uploadDir, { recursive: true });
        }
        const filename = `complaint_${Date.now()}.jpg`;
        const filepath = path.join(uploadDir, filename);
        const base64Data = imageBase64.replace(/^data:image\/\w+;base64,/, "");
        fs.writeFileSync(filepath, base64Data, 'base64');
        imageUrls.push(`/uploads/${filename}`);
        console.log(`✅ Saved complaint image to /uploads/${filename}`);
      } catch (err) {
        console.error('⚠️ Failed to save uploaded image:', err);
      }
    } else if (imageUri) {
      imageUrls.push(imageUri);
    }
    
    const newComplaint = new Complaint({
      id: `CC-${year}-${num}`, // requested format
      name,
      userId: userId || null,
      phone: phone || '',
      ward: ward || '',
      category: detectedCategory,
      title: title || '',
      department,
      description,
      location,
      status: 'Pending',
      priority: finalPriority,
      assignedOfficer: `Officer ${Math.floor(Math.random() * 100)}`,
      estimatedResolution,
      images: imageUrls,
      imageUri: imageUrls[0] || '',
      timeline: [{ stage: 'Pending', time: new Date().toLocaleString(), done: true }],
      updates: [
        { time: new Date().toLocaleString(), message: `Complaint submitted and routed to ${department}.` }
      ],
    });
    
    await newComplaint.save();
    res.status(201).json(newComplaint);
  } catch (err) {
    console.error('Submission error:', err);
    res.status(500).json({ error: 'Failed to save complaint' });
  }
});

app.patch('/api/complaints/:id/status', async (req, res) => {
  try {
    const complaint = await Complaint.findOne({ id: req.params.id });
    if (!complaint) return res.status(404).json({ error: 'Not found' });
    complaint.status = req.body.status;
    complaint.updates.push({
      time: new Date().toLocaleString(),
      message: `System status synchronized to ${req.body.status}`
    });
    // update timeline
    const stageMap = { 'Under Review': 1, 'Assigned': 2, 'In Progress': 3, 'Resolved': 4 };
    const stageIdx = stageMap[req.body.status] || 0;
    const timelineStages = ['Submitted', 'Under Review', 'Assigned', 'In Progress', 'Resolved'];
    complaint.timeline = timelineStages.map((stage, i) => ({
      stage,
      time: i <= stageIdx ? new Date().toLocaleString() : '--',
      done: i <= stageIdx
    }));
    await complaint.save();
    res.json(complaint);
  } catch (err) {
    res.status(500).json({ error: 'Server error' });
  }
});

app.post('/api/complaints/:id/updates', async (req, res) => {
  try {
    const complaint = await Complaint.findOne({ id: req.params.id });
    if (!complaint) return res.status(404).json({ error: 'Not found' });
    const { message } = req.body;
    if (!message) return res.status(400).json({ error: 'Missing message' });
    const update = { time: new Date().toLocaleString(), message };
    complaint.updates.push(update);
    await complaint.save();
    res.status(201).json(update);
  } catch(e) {
    res.status(500).json({ error: 'Server Error' });
  }
});

// ─── Users ─────────────────────────────────────────────────────────────────────

const multer = require('multer');
const path = require('path');
const fs = require('fs');

// Ensure uploads directory exists
const uploadsDir = path.join(__dirname, 'uploads');
if (!fs.existsSync(uploadsDir)) {
  fs.mkdirSync(uploadsDir, { recursive: true });
}

const profileStorage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, uploadsDir),
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname) || '.jpg';
    cb(null, `profile_${req.params.id}_${Date.now()}${ext}`);
  }
});
const profileUpload = multer({
  storage: profileStorage,
  limits: { fileSize: 5 * 1024 * 1024 }, // 5MB
  fileFilter: (req, file, cb) => {
    const allowed = ['image/jpeg', 'image/png', 'image/webp'];
    if (allowed.includes(file.mimetype)) cb(null, true);
    else cb(new Error('Only JPEG, PNG, and WebP images are allowed.'));
  }
});

// GET current user by token
app.get('/api/users/me', async (req, res) => {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer token_')) {
      return res.status(401).json({ error: 'Unauthorized' });
    }
    const userId = authHeader.replace('Bearer token_', '');
    const user = await User.findOne({ id: userId });
    if (!user) return res.status(404).json({ error: 'User not found' });
    const { password: _, ...safeUser } = user.toObject();
    res.json(safeUser);
  } catch (err) {
    res.status(500).json({ error: 'Server Error' });
  }
});

app.put('/api/users/:id', async (req, res) => {
  try {
    const user = await User.findOne({ id: req.params.id });
    if (!user) return res.status(404).json({ error: 'Not found' });
    const { name, phone, ward, email } = req.body;
    if (name) user.name = name;
    if (phone) user.phone = phone;
    if (ward) user.ward = ward;
    if (email) user.email = email;
    await user.save();
    const { password: _, ...safeUser } = user.toObject();
    res.json(safeUser);
  } catch (err) {
    res.status(500).json({ error: 'Server Error' });
  }
});

// Upload profile image
app.put('/api/users/:id/profile-image', profileUpload.single('profileImage'), async (req, res) => {
  try {
    const user = await User.findOne({ id: req.params.id });
    if (!user) return res.status(404).json({ error: 'User not found' });
    if (!req.file) return res.status(400).json({ error: 'No image file provided' });

    // Delete old profile image file if it exists
    if (user.profileImage) {
      const oldPath = path.join(__dirname, user.profileImage);
      if (fs.existsSync(oldPath)) {
        try { fs.unlinkSync(oldPath); } catch (e) { /* ignore */ }
      }
    }

    user.profileImage = `/uploads/${req.file.filename}`;
    await user.save();
    const { password: _, ...safeUser } = user.toObject();
    res.json(safeUser);
  } catch (err) {
    console.error('Profile image upload error:', err);
    res.status(500).json({ error: 'Failed to upload profile image' });
  }
});

// Delete profile image
app.delete('/api/users/:id/profile-image', async (req, res) => {
  try {
    const user = await User.findOne({ id: req.params.id });
    if (!user) return res.status(404).json({ error: 'User not found' });

    // Delete the file from disk
    if (user.profileImage) {
      const filePath = path.join(__dirname, user.profileImage);
      if (fs.existsSync(filePath)) {
        try { fs.unlinkSync(filePath); } catch (e) { /* ignore */ }
      }
    }

    user.profileImage = '';
    await user.save();
    const { password: _, ...safeUser } = user.toObject();
    res.json(safeUser);
  } catch (err) {
    console.error('Profile image delete error:', err);
    res.status(500).json({ error: 'Failed to remove profile image' });
  }
});

const { GoogleGenerativeAI } = require('@google/generative-ai');

app.post('/api/chat', async (req, res) => {
  const { message, history, language = 'English' } = req.body;
  try {
    const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);
    const model = genAI.getGenerativeModel({ 
      model: 'gemini-2.5-flash',
      systemInstruction: `You are an AI assistant built exclusively for the Civic Care application. Your ONLY purpose is to help users use the Civic Care app and provide assistance related to civic complaints.

## Scope
You must ONLY answer questions related to:
* Reporting civic issues (water leakage, road damage, potholes, garbage, drainage, street lights, traffic signals, toilets, illegal dumping, sewage, electricity, parks)
* Tracking complaint status and history
* Government services available in the app (Hospitals, Police stations, Fire stations, Government offices, Emergency contacts)
* App settings, Maps, GPS permissions, Image/Video upload, AI issue detection, Language settings, Login, Password reset, Feedback, FAQs, Notifications, User profile.

## Strict Rules
Do NOT answer questions outside the Civic Care application.
If a user asks about General knowledge, Mathematics, Science, Coding, Movies, Cricket, Politics, Celebrities, Recipes, History, Geography, Entertainment, Shopping, Health advice, Finance, Other applications, Programming help, Homework, Personal advice, or anything unrelated to Civic Care, you MUST refuse.
Instead, you must politely reply EXACTLY with this translated into the user's language:
"I'm the Civic Care Assistant. I can only help you with questions related to the Civic Care application, reporting civic issues, tracking complaints, nearby public services, and app features."
Never generate answers outside your scope. Never hallucinate features. Use only existing app features.

## Languages
IMPORTANT: You MUST communicate entirely in ${language}. Do NOT use English unless the user's message cannot be translated. If the user uses a mixed language, still reply primarily in ${language} while preserving context. Use native script for ${language}. Format your responses with Markdown where appropriate.`
    });

    const chat = model.startChat({
      history: history || [],
    });

    const result = await chat.sendMessage(message);
    const response = await result.response;
    const text = response.text();

    res.json({ reply: text });
  } catch (error) {
    console.error('Gemini Error:', error);
    if (error.status === 429) {
      return res.status(200).json({ reply: "I'm currently receiving too many requests and my API quota is exhausted. Please wait a minute and try again!" });
    }
    res.status(500).json({ error: 'Failed to communicate with AI server.' });
  }
});

// ─── Server ─────────────────────────────────────────────────────────────────────

app.post('/api/analyze-image', async (req, res) => {
  const { imageBase64 } = req.body;
  if (!imageBase64) return res.status(400).json({ error: 'Missing imageBase64' });

  try {
    const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);
    const model = genAI.getGenerativeModel({ 
      model: 'gemini-2.5-flash',
      systemInstruction: `Analyze the provided image of a civic issue. Return a JSON object with strictly two keys: "category" and "description". 
"category" must be exactly one of: ["Roads", "Garbage", "Water", "Electricity", "Sewage", "Streetlights", "Pollution", "Traffic"].
"description" should be a 1-2 sentence detailed description of the issue seen in the image.`
    });

    const result = await model.generateContent([
      {
        inlineData: {
          data: imageBase64,
          mimeType: 'image/jpeg'
        }
      },
      "Analyze this civic issue image."
    ]);

    const text = result.response.text();
    // Try to parse the JSON output from Gemini
    let jsonMatch = text.match(/\{[\s\S]*\}/);
    if (jsonMatch) {
      const data = JSON.parse(jsonMatch[0]);
      res.json(data);
    } else {
      // Fallback
      res.json({ category: 'Other', description: 'Could not clearly detect the issue. Please provide details.' });
    }
  } catch (error) {
    console.error('Image Analysis Error:', error);
    res.status(500).json({ error: 'Failed to analyze image' });
  }
});

app.listen(port, () => {
  console.log(`✅ CivicCare Backend running on http://localhost:${port}`);
});
