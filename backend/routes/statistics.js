const express = require('express');
const Artwork = require('../models/Artwork');
const Order = require('../models/Order');
const User = require('../models/User');
const { protect, admin } = require('../middleware/auth');

const router = express.Router();

// @route   GET /api/statistics
// @desc    Get general statistics
// @access  Public
router.get('/', async (req, res) => {
  try {
    const totalArtworks = await Artwork.countDocuments({ isActive: true });
    const totalArtists = await Artwork.distinct('artistId').then(ids => ids.filter(id => id !== null).length);
    const totalOrders = await Order.countDocuments();
    const totalRevenue = await Order.aggregate([
      { $match: { status: { $ne: 'cancelled' } } },
      { $group: { _id: null, total: { $sum: '$total' } } }
    ]).then(result => result[0]?.total || 0);

    const categoryStats = await Artwork.aggregate([
      { $match: { isActive: true } },
      { $group: { _id: '$category', count: { $sum: 1 } } }
    ]);

    const popularArtworks = await Artwork.find({ isActive: true })
      .sort({ likes: -1, viewCount: -1 })
      .limit(5)
      .select('title artist likes viewCount')
      .exec();

    res.json({
      success: true,
      data: {
        totalArtworks,
        totalArtists,
        totalOrders,
        totalRevenue,
        categoryStats,
        popularArtworks
      }
    });
  } catch (error) {
    console.error('Get statistics error:', error);
    res.status(500).json({
      success: false,
      message: 'เกิดข้อผิดพลาดในการดึงข้อมูลสถิติ',
      error: error.message
    });
  }
});

// @route   GET /api/statistics/user
// @desc    Get user statistics
// @access  Private
router.get('/user', protect, async (req, res) => {
  try {
    const userId = req.user._id;

    const userArtworks = await Artwork.countDocuments({
      artistId: userId,
      isActive: true
    });

    const userOrders = await Order.countDocuments({ userId });

    const userTotalSpent = await Order.aggregate([
      { $match: { userId, status: { $ne: 'cancelled' } } },
      { $group: { _id: null, total: { $sum: '$total' } } }
    ]).then(result => result[0]?.total || 0);

    const userArtworksLikes = await Artwork.aggregate([
      { $match: { artistId: userId, isActive: true } },
      { $group: { _id: null, totalLikes: { $sum: { $size: '$likes' } } } }
    ]).then(result => result[0]?.totalLikes || 0);

    res.json({
      success: true,
      data: {
        artworks: userArtworks,
        orders: userOrders,
        totalSpent: userTotalSpent,
        totalLikes: userArtworksLikes
      }
    });
  } catch (error) {
    console.error('Get user statistics error:', error);
    res.status(500).json({
      success: false,
      message: 'เกิดข้อผิดพลาดในการดึงข้อมูลสถิติผู้ใช้',
      error: error.message
    });
  }
});

module.exports = router;



