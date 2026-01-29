const express = require('express');
const { body, validationResult } = require('express-validator');
const Artwork = require('../models/Artwork');
const Favorite = require('../models/Favorite');
const { protect, admin } = require('../middleware/auth');

const router = express.Router();

/**
 * @explanation Get all artworks with filters (ดึงข้อมูลผลงานทั้งหมดพร้อมตัวกรอง)
 * @route GET /api/artwork
 * @access Public
 */
router.get('/', async (req, res) => {
  try {
    const {
      category,
      search,
      sortBy = 'newest',
      page = 1,
      limit = 12,
      minPrice,
      maxPrice,
      artistId
    } = req.query;

    // Build query
    const query = { isActive: true };

    if (category && category !== 'all') {
      query.category = category;
    }

    if (search) {
      query.$text = { $search: search };
    }

    if (minPrice || maxPrice) {
      query.price = {};
      if (minPrice) query.price.$gte = Number(minPrice);
      if (maxPrice) query.price.$lte = Number(maxPrice);
    }

    if (artistId) {
      query.artistId = artistId;
    }

    // Build sort
    let sort = {};
    switch (sortBy) {
      case 'price-low':
        sort = { price: 1 };
        break;
      case 'price-high':
        sort = { price: -1 };
        break;
      case 'likes':
        sort = { likes: -1 };
        break;
      case 'oldest':
        sort = { createdAt: 1 };
        break;
      default:
        sort = { createdAt: -1 }; // newest
    }

    const skip = (parseInt(page) - 1) * parseInt(limit);

    const artworks = await Artwork.find(query)
      .sort(sort)
      .limit(parseInt(limit))
      .skip(skip)
      .populate('artistId', 'username fullName')
      .exec();

    const total = await Artwork.countDocuments(query);

    res.json({
      success: true,
      data: artworks,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total,
        pages: Math.ceil(total / parseInt(limit))
      }
    });
  } catch (error) {
    console.error('Get artworks error:', error);
    res.status(500).json({
      success: false,
      message: 'เกิดข้อผิดพลาดในการดึงข้อมูลผลงาน',
      error: error.message
    });
  }
});

/**
 * @explanation Get popular artworks (ดึงข้อมูลผลงานยอดนิยม)
 * @route GET /api/artwork/popular/all
 * @access Public
 */
router.get('/popular/all', async (req, res) => {
  try {
    const artworks = await Artwork.find({ isActive: true })
      .sort({ likes: -1, viewCount: -1 })
      .limit(10)
      .populate('artistId', 'username fullName')
      .exec();

    res.json({
      success: true,
      data: artworks
    });
  } catch (error) {
    console.error('Get popular artworks error:', error);
    res.status(500).json({
      success: false,
      message: 'เกิดข้อผิดพลาดในการดึงข้อมูลผลงานยอดนิยม',
      error: error.message
    });
  }
});

/**
 * @explanation Get single artwork (ดึงข้อมูลผลงานเดี่ยว)
 * @route GET /api/artwork/:id
 * @access Public
 */
router.get('/:id', async (req, res) => {
  try {
    const artwork = await Artwork.findById(req.params.id)
      .populate('artistId', 'username fullName')
      .populate('likes', 'username fullName')
      .exec();

    if (!artwork || !artwork.isActive) {
      return res.status(404).json({
        success: false,
        message: 'ไม่พบผลงานนี้'
      });
    }

    // Increment view count
    artwork.viewCount += 1;
    await artwork.save();

    res.json({
      success: true,
      data: artwork
    });
  } catch (error) {
    console.error('Get artwork error:', error);
    res.status(500).json({
      success: false,
      message: 'เกิดข้อผิดพลาดในการดึงข้อมูลผลงาน',
      error: error.message
    });
  }
});

/**
 * @explanation Create new artwork (สร้างผลงานใหม่)
 * @route POST /api/artwork
 * @access Private
 */
router.post('/', protect, [
  body('title').trim().notEmpty().withMessage('กรุณากรอกชื่อผลงาน'),
  body('description').trim().notEmpty().withMessage('กรุณากรอกคำอธิบาย'),
  body('price').isFloat({ min: 0 }).withMessage('ราคาต้องเป็นจำนวนบวก'),
  body('category').isIn(['painting', 'photography', 'ai', 'digital']).withMessage('หมวดหมู่ไม่ถูกต้อง'),
  body('artist').trim().notEmpty().withMessage('กรุณากรอกชื่อศิลปิน')
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        errors: errors.array()
      });
    }

    // Check: ตรวจสอบว่ามี imageUrl หรือไม่
    if (!req.body.imageUrl || req.body.imageUrl.trim() === '') {
      return res.status(400).json({
        success: false,
        message: 'กรุณาเลือกรูปภาพ'
      });
    }

    // Embed Description into Metadata (EXIF)
    let finalImage = req.body.imageUrl;

    try {
      const piexif = require("piexifjs");

      // Check if it's a JPEG (starts with data:image/jpeg;base64,)
      if (finalImage.startsWith("data:image/jpeg;base64,") || finalImage.startsWith("data:image/jpg;base64,")) {
        // Helper to encode string to UCS-2 Little Endian (for Windows XP tags)
        const strToUcs2 = (str) => {
          const res = [];
          for (let i = 0; i < str.length; i++) {
            const code = str.charCodeAt(i);
            res.push(code & 0xFF);         // Low byte
            res.push((code >> 8) & 0xFF);  // High byte
          }
          // Null terminator (2 bytes)
          res.push(0);
          res.push(0);
          return res;
        };

        // 0th IFD: ImageDescription (UTF-8), XPTitle, XPComment, XPSubject (UCS-2)
        const zeroth = {};
        const exif = {};
        const gps = {};

        const secretDescription = req.body.description || "Artwork from Gallery";

        // Standard ImageDescription (Set to generic ASCII to avoid mojibake/garbage in non-Unicode fields)
        zeroth[piexif.ImageIFD.ImageDescription] = "See 'Subject' or 'Comments' for details.";

        // Windows Specific Tags (guarantees Thai text in Details tab)
        // XPTitle (0x9c9b), XPComment (0x9c9c), XPAuthor (0x9c9d), XPKeywords (0x9c9e), XPSubject (0x9c9f)
        const ucs2Description = strToUcs2(secretDescription);
        zeroth[piexif.ImageIFD.XPTitle] = ucs2Description;   // Shows in "Title"
        zeroth[piexif.ImageIFD.XPComment] = ucs2Description; // Shows in "Comments"
        zeroth[piexif.ImageIFD.XPSubject] = ucs2Description; // Shows in "Subject"

        // Exif IFD: UserComment
        // Piexif helper might handle this, but let's manual encode "UNICODE\0\0" + ucs2
        // const EXIF_UNICODE = [0x55, 0x4E, 0x49, 0x43, 0x4F, 0x44, 0x45, 0x00];
        // exif[piexif.ExifIFD.UserComment] = EXIF_UNICODE.concat(ucs2Description);

        const exifObj = { "0th": zeroth, "Exif": exif, "GPS": gps };
        const exifBytes = piexif.dump(exifObj);

        // Remove header to get pure base64 for insertion (piexifjs handles insert well)
        // Check if image exists
        if (finalImage) {
          const modifiedImage = piexif.insert(exifBytes, finalImage);
          // Verify result is valid base64 image
          if (modifiedImage && modifiedImage.startsWith("data:image")) {
            finalImage = modifiedImage;
          }
        }
      }
    } catch (err) {
      console.warn("Failed to embed metadata (Using original image):", err.message);
      // Fallback to original image to prevent broken file
      finalImage = req.body.imageUrl;
    }

    const artwork = await Artwork.create({
      title: req.body.title,
      description: req.body.description,
      price: req.body.price,
      category: req.body.category,
      artist: req.body.artist,
      tags: req.body.tags || [],
      image: req.body.image || '',
      imageUrl: finalImage, // Use the image with embedded metadata
      artistId: req.user._id
    });

    res.status(201).json({
      success: true,
      data: artwork,
      message: 'โพสต์ผลงานสำเร็จ'
    });
  } catch (error) {
    console.error('Create artwork error:', error);
    res.status(500).json({
      success: false,
      message: 'เกิดข้อผิดพลาดในการโพสต์ผลงาน',
      error: error.message
    });
  }
});

/**
 * @explanation Update artwork (อัปเดตข้อมูลผลงาน)
 * @route PUT /api/artwork/:id
 * @access Private
 */
router.put('/:id', protect, async (req, res) => {
  try {
    const artwork = await Artwork.findById(req.params.id);

    if (!artwork) {
      return res.status(404).json({
        success: false,
        message: 'ไม่พบผลงานนี้'
      });
    }

    // Check: ตรวจสอบว่าเป็นเจ้าของหรือ admin หรือไม่
    if (artwork.artistId.toString() !== req.user._id.toString() && req.user.role !== 'admin') {
      return res.status(403).json({
        success: false,
        message: 'คุณไม่มีสิทธิ์แก้ไขผลงานนี้'
      });
    }

    const updatedArtwork = await Artwork.findByIdAndUpdate(
      req.params.id,
      req.body,
      { new: true, runValidators: true }
    );

    res.json({
      success: true,
      data: updatedArtwork,
      message: 'อัปเดตผลงานสำเร็จ'
    });
  } catch (error) {
    console.error('Update artwork error:', error);
    res.status(500).json({
      success: false,
      message: 'เกิดข้อผิดพลาดในการอัปเดตผลงาน',
      error: error.message
    });
  }
});

/**
 * @explanation Delete artwork (ลบผลงาน)
 * @route DELETE /api/artwork/:id
 * @access Private
 */
router.delete('/:id', protect, async (req, res) => {
  try {
    const artwork = await Artwork.findById(req.params.id);

    if (!artwork) {
      return res.status(404).json({
        success: false,
        message: 'ไม่พบผลงานนี้'
      });
    }

    // Check: ตรวจสอบว่าเป็นเจ้าของหรือ admin หรือไม่
    if (artwork.artistId.toString() !== req.user._id.toString() && req.user.role !== 'admin') {
      return res.status(403).json({
        success: false,
        message: 'คุณไม่มีสิทธิ์ลบผลงานนี้'
      });
    }

    artwork.isActive = false;
    await artwork.save();

    res.json({
      success: true,
      message: 'ลบผลงานสำเร็จ'
    });
  } catch (error) {
    console.error('Delete artwork error:', error);
    res.status(500).json({
      success: false,
      message: 'เกิดข้อผิดพลาดในการลบผลงาน',
      error: error.message
    });
  }
});

/**
 * @explanation Like/Unlike artwork (กดไลค์/ยกเลิกไลค์)
 * @route POST /api/artwork/:id/like
 * @access Private
 */
router.post('/:id/like', protect, async (req, res) => {
  try {
    const artwork = await Artwork.findById(req.params.id);

    if (!artwork) {
      return res.status(404).json({
        success: false,
        message: 'ไม่พบผลงานนี้'
      });
    }

    const isLiked = artwork.likes.includes(req.user._id);

    if (isLiked) {
      artwork.likes = artwork.likes.filter(
        id => id.toString() !== req.user._id.toString()
      );
    } else {
      artwork.likes.push(req.user._id);
    }

    await artwork.save();

    res.json({
      success: true,
      data: {
        isLiked: !isLiked,
        likesCount: artwork.likes.length
      }
    });
  } catch (error) {
    console.error('Like artwork error:', error);
    res.status(500).json({
      success: false,
      message: 'เกิดข้อผิดพลาดในการไลค์ผลงาน',
      error: error.message
    });
  }
});

/**
 * @explanation Add comment to artwork (เพิ่มความคิดเห็นในผลงาน)
 * @route POST /api/artwork/:id/comment
 * @access Private
 */
router.post('/:id/comment', protect, [
  body('comment').trim().notEmpty().withMessage('กรุณากรอกความคิดเห็น')
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        errors: errors.array()
      });
    }

    const artwork = await Artwork.findById(req.params.id);

    if (!artwork) {
      return res.status(404).json({
        success: false,
        message: 'ไม่พบผลงานนี้'
      });
    }

    artwork.comments.push({
      userId: req.user._id,
      username: req.user.username,
      comment: req.body.comment
    });

    await artwork.save();

    res.json({
      success: true,
      data: artwork.comments[artwork.comments.length - 1],
      message: 'เพิ่มความคิดเห็นสำเร็จ'
    });
  } catch (error) {
    console.error('Add comment error:', error);
    res.status(500).json({
      success: false,
      message: 'เกิดข้อผิดพลาดในการเพิ่มความคิดเห็น',
      error: error.message
    });
  }
});




// Initialize Gemini
const { GoogleGenerativeAI } = require("@google/generative-ai");

/**
 * @explanation Generate description from image using AI
 * @route POST /api/artwork/generate-description
 * @access Private
 */
router.post('/generate-description', protect, async (req, res) => {
  try {
    if (!process.env.GEMINI_API_KEY) {
      return res.status(503).json({
        success: false,
        message: 'API Key สำหรับ AI ยังไม่ได้ติดตั้งที่เซิร์ฟเวอร์'
      });
    }

    const { image } = req.body; // Expecting base64 string

    if (!image) {
      return res.status(400).json({
        success: false,
        message: 'กรุณาส่งรูปภาพมาด้วย'
      });
    }

    if (typeof image !== 'string') {
      return res.status(400).json({
        success: false,
        message: 'รูปแบบข้อมูลรูปภาพไม่ถูกต้อง (ต้องเป็น Base64 String)'
      });
    }

    // Initialize Gemini API
    const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);
    const model = genAI.getGenerativeModel({ model: "gemini-flash-latest" });

    // Prepare image for Gemini (remove data:image/xxx;base64, header if present)
    const base64Data = image.replace(/^data:image\/\w+;base64,/, "");

    const prompt = "Describe this artwork creatively and concisely in Thai, suitable for an art gallery listing. Focus on style, mood, and visual elements. Keep it under 3 sentences.";

    const imagePart = {
      inlineData: {
        data: base64Data,
        mimeType: "image/jpeg", // Assuming JPEG or generic
      },
    };

    const result = await model.generateContent([prompt, imagePart]);
    const response = await result.response;
    const text = response.text();

    res.json({
      success: true,
      description: text,
      tags: []
    });

  } catch (error) {
    console.error('Gemini AI error:', error);
    // Return full error details for debugging
    res.status(500).json({
      success: false,
      message: 'เกิดข้อผิดพลาดในการสร้างคำอธิบาย: ' + (error.message || 'Unknown error'),
      details: JSON.stringify(error, Object.getOwnPropertyNames(error))
    });
  }
});

module.exports = router;



