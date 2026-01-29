const express = require('express');
const Favorite = require('../models/Favorite');
const Artwork = require('../models/Artwork');
const { protect } = require('../middleware/auth');

const router = express.Router();

// @route   GET /api/favorites
// @desc    Get user's favorites
// @access  Private
router.get('/', protect, async (req, res) => {
  try {
    const favorites = await Favorite.find({ userId: req.user._id })
      .populate({
        path: 'artworkId',
        match: { isActive: true },
        populate: {
          path: 'artistId',
          select: 'username fullName'
        }
      })
      .sort({ createdAt: -1 })
      .exec();

    // Filter out null artworks (deleted)
    const activeFavorites = favorites.filter(fav => fav.artworkId !== null);

    res.json({
      success: true,
      data: activeFavorites,
      count: activeFavorites.length
    });
  } catch (error) {
    console.error('Get favorites error:', error);
    res.status(500).json({
      success: false,
      message: 'เกิดข้อผิดพลาดในการดึงข้อมูลรายการโปรด',
      error: error.message
    });
  }
});

// @route   POST /api/favorites/:artworkId
// @desc    Add artwork to favorites
// @access  Private
router.post('/:artworkId', protect, async (req, res) => {
  try {
    const artwork = await Artwork.findById(req.params.artworkId);

    if (!artwork || !artwork.isActive) {
      return res.status(404).json({
        success: false,
        message: 'ไม่พบผลงานนี้'
      });
    }

    // Check if already favorited
    const existingFavorite = await Favorite.findOne({
      userId: req.user._id,
      artworkId: req.params.artworkId
    });

    if (existingFavorite) {
      return res.status(400).json({
        success: false,
        message: 'ผลงานนี้อยู่ในรายการโปรดแล้ว'
      });
    }

    const favorite = await Favorite.create({
      userId: req.user._id,
      artworkId: req.params.artworkId
    });

    res.status(201).json({
      success: true,
      data: favorite,
      message: 'เพิ่มลงรายการโปรดสำเร็จ'
    });
  } catch (error) {
    console.error('Add favorite error:', error);
    res.status(500).json({
      success: false,
      message: 'เกิดข้อผิดพลาดในการเพิ่มรายการโปรด',
      error: error.message
    });
  }
});

// @route   DELETE /api/favorites/:artworkId
// @desc    Remove artwork from favorites
// @access  Private
router.delete('/:artworkId', protect, async (req, res) => {
  try {
    const favorite = await Favorite.findOneAndDelete({
      userId: req.user._id,
      artworkId: req.params.artworkId
    });

    if (!favorite) {
      return res.status(404).json({
        success: false,
        message: 'ไม่พบรายการโปรดนี้'
      });
    }

    res.json({
      success: true,
      message: 'ลบออกจากรายการโปรดสำเร็จ'
    });
  } catch (error) {
    console.error('Remove favorite error:', error);
    res.status(500).json({
      success: false,
      message: 'เกิดข้อผิดพลาดในการลบรายการโปรด',
      error: error.message
    });
  }
});

// @route   GET /api/favorites/check/:artworkId
// @desc    Check if artwork is favorited
// @access  Private
router.get('/check/:artworkId', protect, async (req, res) => {
  try {
    const favorite = await Favorite.findOne({
      userId: req.user._id,
      artworkId: req.params.artworkId
    });

    res.json({
      success: true,
      isFavorited: !!favorite
    });
  } catch (error) {
    console.error('Check favorite error:', error);
    res.status(500).json({
      success: false,
      message: 'เกิดข้อผิดพลาดในการตรวจสอบรายการโปรด',
      error: error.message
    });
  }
});

module.exports = router;



