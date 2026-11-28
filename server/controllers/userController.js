const User = require('../models/User');
const memoryStore = require('../config/memoryStore');
const { isMongoConnected } = require('../config/db');

// Calculate profile completion percentage
const calculateCompletion = (profile) => {
  let score = 0;
  if (profile.fullName || profile.name) score += 10;
  if (profile.age) score += 10;
  if (profile.gender) score += 10;
  if (profile.state) score += 15;
  if (profile.district) score += 5;
  if (profile.mandal) score += 5;
  if (profile.village) score += 5;
  if (profile.occupation) score += 15;
  if (profile.annualIncome !== null && profile.annualIncome !== undefined) score += 10;
  if (profile.category) score += 10;
  if (profile.landAcres !== undefined && profile.landAcres !== null) score += 5;

  return Math.min(100, Math.max(20, score));
};

// @desc    Get user profile
// @route   GET /api/users/profile
// @access  Private
exports.getProfile = async (req, res) => {
  try {
    const user = req.user;
    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found.' });
    }
    return res.json({
      success: true,
      data: {
        id: user._id,
        fullName: user.fullName,
        email: user.email,
        mobile: user.mobile,
        role: user.role,
        language: user.language || 'en',
        profile: user.profile,
      },
    });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Server error retrieving profile.', error: error.message });
  }
};

// @desc    Update citizen profile
// @route   PUT /api/users/profile
// @access  Private
exports.updateProfile = async (req, res) => {
  try {
    const user = req.user;
    const {
      fullName,
      language,
      age,
      gender,
      state,
      district,
      mandal,
      village,
      occupation,
      annualIncome,
      landAcres,
      category,
      isStudent,
      isDifferentlyAbled,
      isSeniorCitizen,
      isWidow,
      hasWhiteRationCard,
    } = req.body;

    const updatedProfile = {
      age: age !== undefined && age !== '' ? parseInt(age, 10) : user.profile?.age || null,
      gender: gender !== undefined ? gender : user.profile?.gender || '',
      state: state !== undefined ? state : user.profile?.state || '',
      district: district !== undefined ? district : user.profile?.district || '',
      mandal: mandal !== undefined ? mandal : user.profile?.mandal || '',
      village: village !== undefined ? village : user.profile?.village || '',
      occupation: occupation !== undefined ? occupation : user.profile?.occupation || '',
      annualIncome: annualIncome !== undefined && annualIncome !== '' ? parseInt(annualIncome, 10) : user.profile?.annualIncome || null,
      landAcres: landAcres !== undefined && landAcres !== '' ? parseFloat(landAcres) : user.profile?.landAcres || 0,
      category: category !== undefined ? category : user.profile?.category || '',
      isStudent: isStudent !== undefined ? Boolean(isStudent) : user.profile?.isStudent || false,
      isDifferentlyAbled: isDifferentlyAbled !== undefined ? Boolean(isDifferentlyAbled) : user.profile?.isDifferentlyAbled || false,
      isSeniorCitizen: isSeniorCitizen !== undefined ? Boolean(isSeniorCitizen) : Boolean(age && parseInt(age, 10) >= 60),
      isWidow: isWidow !== undefined ? Boolean(isWidow) : user.profile?.isWidow || false,
      hasWhiteRationCard: hasWhiteRationCard !== undefined ? Boolean(hasWhiteRationCard) : user.profile?.hasWhiteRationCard || false,
    };

    updatedProfile.completionPercentage = calculateCompletion({
      ...updatedProfile,
      fullName: fullName || user.fullName,
    });

    if (isMongoConnected()) {
      const dbUser = await User.findById(user._id);
      if (!dbUser) {
        return res.status(404).json({ success: false, message: 'User not found.' });
      }

      if (fullName) dbUser.fullName = fullName;
      if (language) dbUser.language = language;

      const existingProfile = dbUser.profile ? (dbUser.profile.toObject ? dbUser.profile.toObject() : dbUser.profile) : {};
      dbUser.profile = {
        ...existingProfile,
        ...updatedProfile,
        verifiedSources: existingProfile.verifiedSources || {},
        certificateNumbers: existingProfile.certificateNumbers || {},
      };

      await dbUser.save();

      return res.json({
        success: true,
        message: 'Profile updated successfully.',
        data: {
          id: dbUser._id,
          fullName: dbUser.fullName,
          email: dbUser.email,
          mobile: dbUser.mobile,
          role: dbUser.role,
          language: dbUser.language,
          profile: dbUser.profile,
        },
      });
    } else {
      const memoryUser = memoryStore.users.find((u) => u._id.toString() === user._id.toString());
      if (!memoryUser) {
        return res.status(404).json({ success: false, message: 'User not found.' });
      }

      if (fullName) memoryUser.fullName = fullName;
      if (language) memoryUser.language = language;
      memoryUser.profile = {
        ...(memoryUser.profile || {}),
        ...updatedProfile,
        verifiedSources: memoryUser.profile?.verifiedSources || {},
        certificateNumbers: memoryUser.profile?.certificateNumbers || {},
      };

      return res.json({
        success: true,
        message: 'Profile updated successfully.',
        data: {
          id: memoryUser._id,
          fullName: memoryUser.fullName,
          email: memoryUser.email,
          mobile: memoryUser.mobile,
          role: memoryUser.role,
          language: memoryUser.language,
          profile: memoryUser.profile,
        },
      });
    }
  } catch (error) {
    console.error('Update profile error:', error);
    res.status(500).json({ success: false, message: 'Server error updating profile.', error: error.message });
  }
};
