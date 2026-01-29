const mongoose = require('mongoose');

const commentSchema = new mongoose.Schema({
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  username: {
    type: String,
    required: true
  },
  comment: {
    type: String,
    required: true,
    trim: true
  }
}, {
  timestamps: true
});

const artworkSchema = new mongoose.Schema({
  title: {
    type: String,
    required: [true, 'กรุณากรอกชื่อผลงาน'],
    trim: true
  },
  description: {
    type: String,
    required: [true, 'กรุณากรอกคำอธิบาย'],
    trim: true
  },
  price: {
    type: Number,
    required: [true, 'กรุณากรอกราคา'],
    min: [0, 'ราคาต้องไม่เป็นจำนวนติดลบ']
  },
  category: {
    type: String,
    required: [true, 'กรุณาเลือกหมวดหมู่'],
    enum: ['painting', 'photography', 'ai', 'digital']
  },
  artist: {
    type: String,
    required: [true, 'กรุณากรอกชื่อศิลปิน']
  },
  artistId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  },
  image: {
    type: String,
    default: ''
  },
  imageUrl: {
    type: String,
    default: ''
  },
  tags: [{
    type: String,
    trim: true
  }],
  likes: [{
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  }],
  comments: [commentSchema],
  viewCount: {
    type: Number,
    default: 0
  },
  isActive: {
    type: Boolean,
    default: true
  },
  isFeatured: {
    type: Boolean,
    default: false
  },
  isSold: {
    type: Boolean,
    default: false
  }
}, {
  timestamps: true
});

// Index for search
artworkSchema.index({ title: 'text', description: 'text', tags: 'text' });
artworkSchema.index({ category: 1 });
artworkSchema.index({ createdAt: -1 });
artworkSchema.index({ likes: -1 });

module.exports = mongoose.model('Artwork', artworkSchema);



