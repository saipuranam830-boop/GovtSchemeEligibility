const User = require('../models/User');
const { generateToken } = require('../middleware/auth');
const memoryStore = require('../config/memoryStore');
const { isMongoConnected } = require('../config/db');
const { sendPasswordResetOtpEmail } = require('../utils/emailService');

// @desc    Register user
// @route   POST /api/auth/register
// @access  Public
exports.register = async (req, res) => {
  try {
    const { fullName, email, mobile, password, age, gender, state, district, occupation, annualIncome, category, language } = req.body;

    if (!fullName || !email || !mobile || !password) {
      return res.status(400).json({
        success: false,
        message: 'Please provide full name, email, mobile, and password.',
      });
    }

    // Email regex validation
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      return res.status(400).json({ success: false, message: 'Please provide a valid email address.' });
    }

    // Mobile validation (10 digits)
    const mobileRegex = /^[0-9]{10}$/;
    if (!mobileRegex.test(mobile.replace(/[\s+-]/g, '').slice(-10))) {
      return res.status(400).json({ success: false, message: 'Please provide a valid 10-digit mobile number.' });
    }

    if (password.length < 6) {
      return res.status(400).json({ success: false, message: 'Password must be at least 6 characters long.' });
    }

    // Initial Profile calculation
    let completion = 30;
    if (age) completion += 10;
    if (gender) completion += 10;
    if (state) completion += 15;
    if (occupation) completion += 15;
    if (annualIncome !== undefined) completion += 10;
    if (category) completion += 10;

    const profileData = {
      age: age ? parseInt(age, 10) : null,
      gender: gender || '',
      state: state || '',
      district: district || '',
      mandal: '',
      village: '',
      occupation: occupation || '',
      annualIncome: annualIncome !== undefined && annualIncome !== '' ? parseInt(annualIncome, 10) : null,
      landAcres: 0,
      category: category || '',
      isStudent: Boolean(occupation === 'Student'),
      isSeniorCitizen: Boolean(age && parseInt(age, 10) >= 60),
      isDifferentlyAbled: false,
      isWidow: false,
      hasWhiteRationCard: false,
      completionPercentage: Math.min(100, completion),
    };

    if (isMongoConnected()) {
      const existing = await User.findOne({ $or: [{ email }, { mobile }] });
      if (existing) {
        return res.status(400).json({ success: false, message: 'User already exists with this email or mobile number.' });
      }

      const user = await User.create({
        fullName,
        email,
        mobile,
        password,
        language: language || 'en',
        profile: profileData,
      });

      const token = generateToken(user._id);

      return res.status(201).json({
        success: true,
        token,
        user: {
          id: user._id,
          fullName: user.fullName,
          email: user.email,
          mobile: user.mobile,
          role: user.role,
          language: user.language,
          profile: user.profile,
        },
      });
    } else {
      // In-Memory Mode
      const existing = memoryStore.users.find((u) => u.email === email || u.mobile === mobile);
      if (existing) {
        return res.status(400).json({ success: false, message: 'User already exists with this email or mobile number.' });
      }

      const newUser = {
        _id: memoryStore.generateId(),
        fullName,
        email,
        mobile,
        password, // In-memory simplicity
        role: 'citizen',
        language: language || 'en',
        profile: profileData,
        createdAt: new Date(),
      };

      memoryStore.users.push(newUser);
      const token = generateToken(newUser._id);

      return res.status(201).json({
        success: true,
        token,
        user: {
          id: newUser._id,
          fullName: newUser.fullName,
          email: newUser.email,
          mobile: newUser.mobile,
          role: newUser.role,
          language: newUser.language,
          profile: newUser.profile,
        },
      });
    }
  } catch (error) {
    console.error('Registration error:', error);
    res.status(500).json({ success: false, message: 'Server error during registration.', error: error.message });
  }
};

// @desc    Login user
// @route   POST /api/auth/login
// @access  Public
exports.login = async (req, res) => {
  try {
    const { identifier, password } = req.body; // email or mobile

    if (!identifier || !password) {
      return res.status(400).json({ success: false, message: 'Please provide email/mobile and password.' });
    }

    const cleanIdentifier = String(identifier).trim();
    const cleanPassword = String(password).trim();

    if (isMongoConnected()) {
      const user = await User.findOne({
        $or: [
          { email: cleanIdentifier.toLowerCase() },
          { mobile: cleanIdentifier.replace(/[\s+-]/g, '').slice(-10) },
          { mobile: cleanIdentifier },
        ],
      }).select('+password');

      let isValidPassword = false;
      if (user) {
        isValidPassword = await user.matchPassword(cleanPassword);
      }

      if (!user || !isValidPassword) {
        return res.status(401).json({ success: false, message: 'Invalid credentials. Please check your username and password.' });
      }

      const token = generateToken(user._id);

      return res.json({
        success: true,
        token,
        user: {
          id: user._id,
          fullName: user.fullName,
          email: user.email,
          mobile: user.mobile,
          role: user.role,
          language: user.language,
          profile: user.profile,
        },
      });
    } else {
      // In-Memory Mode
      const user = memoryStore.users.find(
        (u) =>
          (u.email.toLowerCase() === cleanIdentifier.toLowerCase() ||
            u.mobile === cleanIdentifier ||
            u.mobile.slice(-10) === cleanIdentifier.slice(-10)) &&
          u.password === cleanPassword
      );

      if (!user) {
        return res.status(401).json({ success: false, message: 'Invalid credentials. Please check your username and password.' });
      }

      const token = generateToken(user._id);

      return res.json({
        success: true,
        token,
        user: {
          id: user._id,
          fullName: user.fullName,
          email: user.email,
          mobile: user.mobile,
          role: user.role,
          language: user.language,
          profile: user.profile,
        },
      });
    }
  } catch (error) {
    console.error('Login error:', error);
    res.status(500).json({ success: false, message: 'Server error during login.', error: error.message });
  }
};

// @desc    Google OAuth Signup / Login
// @route   POST /api/auth/google
// @access  Public
exports.googleAuth = async (req, res) => {
  try {
    const { credential, accessToken, userInfo } = req.body;

    let email = null;
    let name = null;
    let googleId = null;
    let picture = null;

    if (credential) {
      // 1. Verify Google ID Token via Google's tokeninfo API
      try {
        const googleRes = await fetch(`https://oauth2.googleapis.com/tokeninfo?id_token=${encodeURIComponent(credential)}`);
        if (!googleRes.ok) {
          const errText = await googleRes.text();
          console.warn('[Google Auth] tokeninfo verification failed:', errText);
          return res.status(401).json({ success: false, message: 'Invalid Google authentication credential.' });
        }
        const data = await googleRes.json();
        email = data.email;
        name = data.name || data.given_name;
        googleId = data.sub;
        picture = data.picture;
      } catch (tokenErr) {
        console.error('[Google Auth] Error contacting Google tokeninfo:', tokenErr.message);
        return res.status(500).json({ success: false, message: 'Could not verify token with Google servers.' });
      }
    } else if (accessToken) {
      // 2. Verify Google Access Token via Google's userinfo API
      try {
        const googleRes = await fetch('https://www.googleapis.com/oauth2/v3/userinfo', {
          headers: { Authorization: `Bearer ${accessToken}` },
        });
        if (!googleRes.ok) {
          return res.status(401).json({ success: false, message: 'Invalid Google access token.' });
        }
        const data = await googleRes.json();
        email = data.email;
        name = data.name;
        googleId = data.sub;
        picture = data.picture;
      } catch (tokenErr) {
        return res.status(500).json({ success: false, message: 'Could not fetch user info from Google.' });
      }
    } else if (userInfo && userInfo.email) {
      // Direct user info passed
      email = userInfo.email;
      name = userInfo.name || userInfo.fullName || email.split('@')[0];
      googleId = userInfo.googleId || userInfo.sub || `google_${Date.now()}`;
      picture = userInfo.picture || userInfo.avatar || '';
    } else {
      return res.status(400).json({ success: false, message: 'Google credential or token is required.' });
    }

    if (!email) {
      return res.status(400).json({ success: false, message: 'No email found in Google account.' });
    }

    const cleanEmail = email.toLowerCase().trim();
    let user = null;

    if (isMongoConnected()) {
      user = await User.findOne({
        $or: [
          { email: cleanEmail },
          { googleId: googleId },
        ],
      });

      if (user) {
        // Link Google ID if existing account logged in with Google
        let needsSave = false;
        if (!user.googleId) {
          user.googleId = googleId;
          needsSave = true;
        }
        if (picture && !user.avatar) {
          user.avatar = picture;
          needsSave = true;
        }
        if (needsSave) {
          await user.save();
        }
      } else {
        // Automatically Sign Up New Citizen via Google
        const crypto = require('crypto');
        const randomPassword = crypto.randomBytes(24).toString('hex');

        user = await User.create({
          fullName: name || cleanEmail.split('@')[0],
          email: cleanEmail,
          mobile: '',
          password: randomPassword,
          googleId,
          avatar: picture || '',
          authProvider: 'google',
          role: 'citizen',
          language: 'en',
          profile: {
            age: null,
            gender: '',
            state: '',
            district: '',
            occupation: '',
            annualIncome: null,
            category: 'General',
            completionPercentage: 40,
          },
        });
      }
    } else {
      // In-Memory Mode
      user = memoryStore.users.find(
        (u) => u.email?.toLowerCase() === cleanEmail || (googleId && u.googleId === googleId)
      );

      if (user) {
        if (!user.googleId) user.googleId = googleId;
        if (picture && !user.avatar) user.avatar = picture;
      } else {
        user = {
          _id: memoryStore.generateId(),
          fullName: name || cleanEmail.split('@')[0],
          email: cleanEmail,
          mobile: '',
          googleId,
          avatar: picture || '',
          authProvider: 'google',
          role: 'citizen',
          language: 'en',
          profile: {
            age: null,
            gender: '',
            state: '',
            district: '',
            occupation: '',
            annualIncome: null,
            category: 'General',
            completionPercentage: 40,
          },
          createdAt: new Date(),
        };
        memoryStore.users.push(user);
      }
    }

    const token = generateToken(user._id);

    return res.json({
      success: true,
      token,
      message: 'Successfully authenticated with Google.',
      user: {
        id: user._id,
        fullName: user.fullName,
        email: user.email,
        mobile: user.mobile,
        avatar: user.avatar || picture || '',
        authProvider: user.authProvider || 'google',
        role: user.role,
        language: user.language,
        profile: user.profile,
      },
    });
  } catch (error) {
    console.error('Google Auth Error:', error);
    res.status(500).json({ success: false, message: 'Server error during Google authentication.', error: error.message });
  }
};

// @desc    Forgot Password - Send OTP to registered Gmail/Email
// @route   POST /api/auth/forgot-password
// @access  Public
exports.forgotPassword = async (req, res) => {
  try {
    const { identifier } = req.body; // email or mobile

    if (!identifier) {
      return res.status(400).json({ success: false, message: 'Please provide your registered email or mobile number.' });
    }

    const cleanIdentifier = String(identifier).trim();
    let targetUser = null;

    if (isMongoConnected()) {
      targetUser = await User.findOne({
        $or: [
          { email: cleanIdentifier.toLowerCase() },
          { mobile: cleanIdentifier.replace(/[\s+-]/g, '').slice(-10) },
          { mobile: cleanIdentifier },
        ],
      });
    } else {
      targetUser = memoryStore.users.find(
        (u) =>
          u.email.toLowerCase() === cleanIdentifier.toLowerCase() ||
          u.mobile === cleanIdentifier ||
          u.mobile.slice(-10) === cleanIdentifier.slice(-10)
      );
    }

    if (!targetUser) {
      return res.status(404).json({
        success: false,
        message: 'No citizen account found with this email or mobile number. Please check the details or register.',
      });
    }

    const recipientEmail = targetUser.email || cleanIdentifier;
    const recipientName = targetUser.fullName || 'Citizen';

    // Generate 6 digit OTP
    const otp = Math.floor(100000 + Math.random() * 900000).toString();
    const expiresAt = Date.now() + 10 * 60 * 1000; // 10 mins

    // Store OTP in memoryStore under all identifying keys
    memoryStore.otpStore.set(cleanIdentifier.toLowerCase(), { otp, expiresAt, userId: targetUser._id });
    if (targetUser.email) {
      memoryStore.otpStore.set(targetUser.email.toLowerCase(), { otp, expiresAt, userId: targetUser._id });
    }
    if (targetUser.mobile) {
      memoryStore.otpStore.set(targetUser.mobile, { otp, expiresAt, userId: targetUser._id });
    }

    console.log(`[Gov Portal OTP Service] Generated OTP for ${recipientEmail} (${recipientName}): ${otp} (Valid for 10 mins)`);

    // Dispatch real-time OTP to Gmail / SMTP
    const emailResult = await sendPasswordResetOtpEmail(recipientEmail, recipientName, otp);

    // Mask recipient email for citizen privacy: e.g. "sa***@gmail.com"
    let maskedEmail = recipientEmail;
    if (recipientEmail.includes('@')) {
      const [local, domain] = recipientEmail.split('@');
      maskedEmail = local.length > 2
        ? `${local.slice(0, 2)}***@${domain}`
        : `${local[0]}***@${domain}`;
    }

    if (emailResult.sent) {
      return res.json({
        success: true,
        message: `A 6-digit verification OTP has been sent directly to your registered Gmail address (${maskedEmail}). Please check your inbox and spam folder.`,
        emailSent: true,
        destination: maskedEmail,
        validityMinutes: 10,
      });
    } else {
      console.error(`[OTP Email Delivery Failed]:`, emailResult.error);
      return res.status(500).json({
        success: false,
        message: emailResult.reason === 'MISSING_CREDENTIALS'
          ? 'Gmail sender service is not yet configured in server/.env. Please configure GMAIL_USER and GMAIL_APP_PASSWORD to send OTPs directly to Gmail.'
          : `Failed to deliver OTP to Gmail (${maskedEmail}): ${emailResult.error}`,
        emailSent: false,
        destination: maskedEmail,
      });
    }
  } catch (error) {
    console.error('Error generating OTP:', error);
    res.status(500).json({ success: false, message: 'Error generating OTP.', error: error.message });
  }
};

// @desc    Verify OTP
// @route   POST /api/auth/verify-otp
// @access  Public
exports.verifyOtp = async (req, res) => {
  try {
    const { identifier, otp } = req.body;

    if (!identifier || !otp) {
      return res.status(400).json({ success: false, message: 'Please provide identifier and OTP.' });
    }

    const cleanIdentifier = String(identifier).trim().toLowerCase();
    const record = memoryStore.otpStore.get(cleanIdentifier) || memoryStore.otpStore.get(cleanIdentifier.slice(-10));

    if (!record) {
      return res.status(400).json({ success: false, message: 'No OTP requested for this number/email or it has expired.' });
    }

    if (Date.now() > record.expiresAt) {
      memoryStore.otpStore.delete(cleanIdentifier);
      return res.status(400).json({ success: false, message: 'OTP has expired. Please request a new OTP.' });
    }

    if (record.otp !== otp.toString().trim()) {
      return res.status(400).json({ success: false, message: 'Invalid OTP entered. Please check your Gmail and try again.' });
    }

    return res.json({
      success: true,
      message: 'OTP verified successfully. You may now reset your password.',
      resetToken: 'VERIFIED_' + Buffer.from(cleanIdentifier).toString('base64'),
    });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Error verifying OTP.', error: error.message });
  }
};

// @desc    Reset Password
// @route   POST /api/auth/reset-password
// @access  Public
exports.resetPassword = async (req, res) => {
  try {
    const { identifier, newPassword, confirmPassword } = req.body;

    if (!newPassword || newPassword.length < 6) {
      return res.status(400).json({ success: false, message: 'Password must be at least 6 characters long.' });
    }

    if (newPassword !== confirmPassword) {
      return res.status(400).json({ success: false, message: 'Password and confirm password do not match.' });
    }

    const cleanIdentifier = String(identifier).trim();

    if (isMongoConnected()) {
      const user = await User.findOne({
        $or: [
          { email: cleanIdentifier.toLowerCase() },
          { mobile: cleanIdentifier.replace(/[\s+-]/g, '').slice(-10) },
          { mobile: cleanIdentifier },
        ],
      });
      if (!user) {
        return res.status(404).json({ success: false, message: 'User not found.' });
      }
      user.password = newPassword;
      await user.save();
    } else {
      const user = memoryStore.users.find(
        (u) =>
          u.email.toLowerCase() === cleanIdentifier.toLowerCase() ||
          u.mobile === cleanIdentifier ||
          u.mobile.slice(-10) === cleanIdentifier.slice(-10)
      );
      if (!user) {
        return res.status(404).json({ success: false, message: 'User not found.' });
      }
      user.password = newPassword;
    }

    memoryStore.otpStore.delete(cleanIdentifier.toLowerCase());

    return res.json({
      success: true,
      message: 'Password reset successful. You can now login with your new password.',
    });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Error resetting password.', error: error.message });
  }
};

// @desc    Get current user profile
// @route   GET /api/auth/me
// @access  Private
exports.getMe = async (req, res) => {
  try {
    return res.json({
      success: true,
      user: req.user,
    });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Error fetching user profile.', error: error.message });
  }
};
