import User from '../models/userModel.js';
import jwt from 'jsonwebtoken';

const generateToken = (id) => {
  return jwt.sign({ id }, process.env.JWT_SECRET, {
    expiresIn: '30d'
  });
};

// @desc    Login with Email/Phone
export const authUser = async (req, res) => {
  try {
    const { email, phone, countryCode, password, method } = req.body;

    let user;

    if (method === 'email') {
      user = await User.findOne({ email }).select('+password');
    } else if (method === 'phone') {
      user = await User.findOne({ phone, countryCode }).select('+password');
    }

    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    // Check password
    const isMatch = await user.matchPassword(password);
    if (!isMatch) {
      return res.status(401).json({ message: 'Invalid password' });
    }

    res.json({
      _id: user._id,
      name: user.name,
      email: user.email,
      phone: user.phone,
      role: user.role,
      gender: user.gender,
      avatar: user.avatar,
      token: generateToken(user._id)
    });

  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Register with Email/Phone
export const registerUser = async (req, res) => {
  try {
    const { email, phone, countryCode, password, name, role, method } = req.body;

    let userExists;
    if (method === 'email') {
      userExists = await User.findOne({ email });
    } else if (method === 'phone') {
      userExists = await User.findOne({ phone, countryCode });
    }

    if (userExists) {
      return res.status(400).json({ message: 'User already exists' });
    }

    const user = await User.create({
      name: name || (method === 'email' ? email.split('@')[0] : 'User'),
      email: method === 'email' ? email : undefined,
      phone: method === 'phone' ? phone : undefined,
      countryCode: method === 'phone' ? countryCode : undefined,
      password,
      role: role || 'employer'
    });

    res.status(201).json({
      _id: user._id,
      name: user.name,
      email: user.email,
      phone: user.phone,
      role: user.role,
      token: generateToken(user._id)
    });

  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Social Login (Google/Apple)
export const socialAuth = async (req, res) => {
  try {
    const { provider, socialId, name, email, avatar, role } = req.body;

    let query = {};
    if (provider === 'google') query = { googleId: socialId };
    else if (provider === 'apple') query = { appleId: socialId };
    else return res.status(400).json({ message: 'Invalid provider' });

    let user = await User.findOne(query);

    if (!user) {
      // Create new social user
      user = await User.create({
        name,
        email,
        avatar,
        role: role || 'employer',
        googleId: provider === 'google' ? socialId : undefined,
        appleId: provider === 'apple' ? socialId : undefined,
        isVerified: true
      });
    }

    res.json({
      _id: user._id,
      name: user.name,
      email: user.email,
      phone: user.phone,
      role: user.role,
      gender: user.gender,
      token: generateToken(user._id)
    });

  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Update user onboarding info
export const updateOnboarding = async (req, res) => {
  try {
    const { name, email, phone, countryCode, gender } = req.body;
    const user = await User.findById(req.user._id);

    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    if (name) user.name = name;
    if (email) user.email = email;
    if (phone) {
      user.phone = phone;
      if (countryCode) user.countryCode = countryCode;
    }
    if (gender) user.gender = gender;
    if (req.body.avatar) user.avatar = req.body.avatar;

    await user.save();

    res.json({
      _id: user._id,
      name: user.name,
      email: user.email,
      phone: user.phone,
      role: user.role,
      gender: user.gender,
      avatar: user.avatar,
      token: generateToken(user._id)
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};
