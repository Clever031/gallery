const jwt = require('jsonwebtoken');
const User = require('../models/User');

const protect = async (req, res, next) => {
  let token;

  if (req.headers.authorization && req.headers.authorization.startsWith('Bearer')) {
    try {
      // Get token from header
      token = req.headers.authorization.split(' ')[1];

      // Verify token
      const decoded = jwt.verify(token, process.env.JWT_SECRET || 'your-secret-key-change-this-in-production');

      // Get user from token
      req.user = await User.findById(decoded.id).select('-password');

      if (!req.user || !req.user.isActive) {
        return res.status(401).json({ 
          success: false, 
          message: 'ผู้ใช้ไม่มีสิทธิ์เข้าถึง' 
        });
      }

      next();
    } catch (error) {
      return res.status(401).json({ 
        success: false, 
        message: 'ไม่ได้รับอนุญาตให้เข้าถึง' 
      });
    }
  } else {
    return res.status(401).json({ 
      success: false, 
      message: 'ไม่พบ Token กรุณาเข้าสู่ระบบ' 
    });
  }
};

const admin = (req, res, next) => {
  if (req.user && req.user.role === 'admin') {
    next();
  } else {
    return res.status(403).json({ 
      success: false, 
      message: 'ต้องเป็น Admin เท่านั้น' 
    });
  }
};

module.exports = { protect, admin };



