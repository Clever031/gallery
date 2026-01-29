const express = require('express');
const { body, validationResult } = require('express-validator');
const User = require('../models/User');
const generateToken = require('../utils/generateToken');
const { protect } = require('../middleware/auth');

const router = express.Router();

// @route   POST /api/auth/register
// @desc    Register a new user
// @access  Public
router.post('/register', [
  body('username')
    .trim()
    .isLength({ min: 3, max: 30 })
    .withMessage('ชื่อผู้ใช้ต้องมี 3-30 ตัวอักษร'),
  body('email')
    .trim()
    .toLowerCase()
    .isEmail()
    .withMessage('กรุณากรอกอีเมลให้ถูกต้อง')
    .isEmail()
    .withMessage('กรุณากรอกอีเมลให้ถูกต้อง'),
  body('password')
    .isLength({ min: 8 })
    .withMessage('รหัสผ่านต้องมีอย่างน้อย 8 ตัวอักษร'),
  body('fullName')
    .trim()
    .notEmpty()
    .withMessage('กรุณากรอกชื่อ-นามสกุล')
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        errors: errors.array(),
        message: errors.array()[0].msg
      });
    }

    const { username, email, password, fullName, artistType } = req.body;
    console.log('📝 Register Attempt:', { username, email, artistType }); // Debug log

    // Check if email exists
    const emailExists = await User.findOne({ email });
    if (emailExists) {
      return res.status(400).json({
        success: false,
        message: '❌ อีเมลนี้มีผู้ใช้งานแล้ว (Email already exists)'
      });
    }

    // Check if username exists
    const usernameExists = await User.findOne({ username });
    if (usernameExists) {
      return res.status(400).json({
        success: false,
        message: '❌ ชื่อผู้ใช้นี้มีผู้ใช้งานแล้ว (Username already exists)'
      });
    }

    // Create user
    const user = await User.create({
      username,
      email,
      password,
      fullName,
      artistType: artistType || '',
      isVerified: true // Auto-verify (User requested to skip OTP)
    });

    if (user) {
      res.status(201).json({
        success: true,
        data: {
          _id: user._id,
          username: user.username,
          email: user.email,
          fullName: user.fullName,
          artistType: user.artistType,
          avatar: user.avatar,
          role: user.role,
          token: generateToken(user._id)
        },
        message: 'สมัครสมาชิกสำเร็จ'
      });
    } else {
      res.status(400).json({
        success: false,
        message: 'ไม่สามารถสร้างผู้ใช้ได้'
      });
    }
  } catch (error) {
    console.error('Register error:', error);
    res.status(500).json({
      success: false,
      message: 'Server Error: ' + (error.message || 'Unknown error'),
      error: error.message
    });
  }
});

// @route   POST /api/auth/verify
// @desc    Verify user email
// @access  Public
router.post('/verify', async (req, res) => {
  const { email, code } = req.body;

  try {
    console.log('🔍 Verifying Email:', email);
    const queryEmail = email.trim().toLowerCase();
    console.log('🔍 Querying DB for:', queryEmail);

    const user = await User.findOne({ email: queryEmail });
    console.log('🔍 Found User:', user ? user.email : 'NULL');

    if (!user) {
      return res.status(404).json({ success: false, message: 'ไม่พบผู้ใช้นี้' });
    }

    if (user.isVerified) {
      return res.status(400).json({ success: false, message: 'อีเมลนี้ได้รับการยืนยันแล้ว' });
    }

    if (user.verificationCode !== code) {
      return res.status(400).json({ success: false, message: 'รหัสยืนยันไม่ถูกต้อง' });
    }

    // Verify success
    user.isVerified = true;
    user.verificationCode = undefined; // Clear code
    await user.save();

    res.json({
      success: true,
      message: 'ยืนยันอีเมลสำเร็จ คุณสามารถเข้าสู่ระบบได้แล้ว',
      data: {
        _id: user._id,
        username: user.username,
        email: user.email,
        fullName: user.fullName,
        artistType: user.artistType,
        avatar: user.avatar,
        role: user.role,
        token: generateToken(user._id)
      }
    });

  } catch (error) {
    console.error('Verify error:', error);
    res.status(500).json({ success: false, message: 'เกิดข้อผิดพลาดในการยืนยันอีเมล' });
  }
});

// @route   POST /api/auth/login
// @desc    Authenticate a user
// @access  Public
router.post('/login', [
  body('username')
    .trim()
    .notEmpty()
    .withMessage('กรุณากรอกชื่อผู้ใช้หรืออีเมล'),
  body('password')
    .notEmpty()
    .withMessage('กรุณากรอกรหัสผ่าน')
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        errors: errors.array()
      });
    }

    const { username, password } = req.body;

    // Check for user by email or username
    const user = await User.findOne({
      $or: [{ email: username }, { username: username }]
    });

    if (user && (await user.matchPassword(password))) {
      res.json({
        success: true,
        data: {
          _id: user._id,
          username: user.username,
          email: user.email,
          fullName: user.fullName,
          artistType: user.artistType,
          avatar: user.avatar,
          role: user.role,
          token: generateToken(user._id)
        },
        message: 'เข้าสู่ระบบสำเร็จ'
      });
    } else {
      res.status(401).json({
        success: false,
        message: 'ชื่อผู้ใช้หรือรหัสผ่านไม่ถูกต้อง'
      });
    }
  } catch (error) {
    console.error('Login error:', error);
    res.status(500).json({
      success: false,
      message: 'เกิดข้อผิดพลาดในการเข้าสู่ระบบ',
      error: error.message
    });
  }
});

// @route   GET /api/auth/me
// @desc    Get current user
// @access  Private
router.get('/me', protect, async (req, res) => {
  try {
    const user = await User.findById(req.user._id);
    res.json({
      success: true,
      data: user
    });
  } catch (error) {
    console.error('Get user error:', error);
    res.status(500).json({
      success: false,
      message: 'เกิดข้อผิดพลาดในการดึงข้อมูลผู้ใช้',
      error: error.message
    });
  }
});

// @route   PUT /api/auth/update
// @desc    Update user profile
// @access  Private
router.put('/update', protect, async (req, res) => {
  try {
    const user = await User.findById(req.user._id);

    if (user) {
      user.fullName = req.body.fullName || user.fullName;
      user.username = req.body.username || user.username;

      if (req.body.email && req.body.email !== user.email) {
        // Check if new email is taken
        const emailExists = await User.findOne({ email: req.body.email });
        if (emailExists) {
          return res.status(400).json({
            success: false,
            message: 'อีเมลนี้ถูกใช้งานแล้ว'
          });
        }
        user.email = req.body.email;
      }

      // Handle password update if needed (optional for now, but good to have)
      if (req.body.password) {
        user.password = req.body.password;
      }

      // Handle avatar (if sent as URL string)
      if (req.body.avatar) {
        user.avatar = req.body.avatar;
      }

      const updatedUser = await user.save();

      res.json({
        success: true,
        data: {
          _id: updatedUser._id,
          username: updatedUser.username,
          email: updatedUser.email,
          fullName: updatedUser.fullName,
          artistType: updatedUser.artistType,
          avatar: updatedUser.avatar,
          role: updatedUser.role,
          token: generateToken(updatedUser._id) // Optional: refresh token
        },
        message: 'อัปเดตข้อมูลสำเร็จ'
      });
    } else {
      res.status(404).json({
        success: false,
        message: 'ไม่พบผู้ใช้'
      });
    }
  } catch (error) {
    console.error('Update user error:', error);
    res.status(500).json({
      success: false,
      message: 'เกิดข้อผิดพลาดในการอัปเดตข้อมูล',
      error: error.message
    });
  }
});

module.exports = router;



