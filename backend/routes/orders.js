const express = require('express');
const { body, validationResult } = require('express-validator');
const Order = require('../models/Order');
const Artwork = require('../models/Artwork');
const User = require('../models/User'); // Import User
const Transaction = require('../models/Transaction'); // Import Transaction
const { protect } = require('../middleware/auth');

const router = express.Router();

// @route   GET /api/orders
// @desc    Get user's orders
// @access  Private
router.get('/', protect, async (req, res) => {
  try {
    const orders = await Order.find({ userId: req.user._id })
      .sort({ createdAt: -1 })
      .populate('items.artworkId')
      .exec();

    res.json({
      success: true,
      data: orders,
      count: orders.length
    });
  } catch (error) {
    console.error('Get orders error:', error);
    res.status(500).json({
      success: false,
      message: 'เกิดข้อผิดพลาดในการดึงข้อมูลคำสั่งซื้อ',
      error: error.message
    });
  }
});

// @route   GET /api/orders/sales
// @desc    Get orders where user is the seller
// @access  Private
router.get('/sales', protect, async (req, res) => {
  try {
    // Find orders where items.artistId matches the user
    // Note: This relies on artistId being present in items (added in creation logic)
    const orders = await Order.find({ "items.artistId": req.user._id })
      .sort({ createdAt: -1 })
      .populate('items.artworkId')
      .exec();

    res.json({
      success: true,
      data: orders,
      count: orders.length
    });
  } catch (error) {
    console.error('Get sales error:', error);
    res.status(500).json({
      success: false,
      message: 'เกิดข้อผิดพลาดในการดึงข้อมูลรายการขาย',
      error: error.message
    });
  }
});

// @route   GET /api/orders/:id
// @desc    Get single order
// @access  Private
router.get('/:id', protect, async (req, res) => {
  try {
    const order = await Order.findById(req.params.id)
      .populate('items.artworkId')
      .exec();

    if (!order) {
      return res.status(404).json({
        success: false,
        message: 'ไม่พบคำสั่งซื้อนี้'
      });
    }

    // Check if user owns the order OR is a seller in the order
    const isBuyer = order.userId.toString() === req.user._id.toString();
    const isSeller = order.items.some(item => item.artistId && item.artistId.toString() === req.user._id.toString());

    if (!isBuyer && !isSeller && req.user.role !== 'admin') {
      return res.status(403).json({
        success: false,
        message: 'คุณไม่มีสิทธิ์เข้าถึงคำสั่งซื้อนี้'
      });
    }

    res.json({
      success: true,
      data: order
    });
  } catch (error) {
    console.error('Get order error:', error);
    res.status(500).json({
      success: false,
      message: 'เกิดข้อผิดพลาดในการดึงข้อมูลคำสั่งซื้อ',
      error: error.message
    });
  }
});

// @route   POST /api/orders
// @desc    Create new order
// @access  Private
router.post('/', protect, [
  body('items').isArray({ min: 1 }).withMessage('ต้องมีสินค้าอย่างน้อย 1 รายการ'),
  body('customer.name').trim().notEmpty().withMessage('กรุณากรอกชื่อ-นามสกุล'),
  body('customer.email').isEmail().withMessage('กรุณากรอกอีเมลให้ถูกต้อง'),
  body('customer.phone').trim().notEmpty().withMessage('กรุณากรอกเบอร์โทรศัพท์'),
  body('customer.address').trim().notEmpty().withMessage('กรุณากรอกที่อยู่'),
  body('customer.phone').trim().notEmpty().withMessage('กรุณากรอกเบอร์โทรศัพท์'),
  body('customer.address').trim().notEmpty().withMessage('กรุณากรอกที่อยู่'),
  body('paymentMethod').isIn(['credit-card', 'bank-transfer', 'promptpay', 'coins']).withMessage('วิธีการชำระเงินไม่ถูกต้อง')
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        errors: errors.array()
      });
    }

    const { items, customer, paymentMethod, notes } = req.body;

    // Validate and process items
    const orderItems = [];
    let subtotal = 0;

    for (const item of items) {
      const artwork = await Artwork.findById(item.artworkId || item.id);

      if (!artwork || !artwork.isActive) {
        return res.status(400).json({
          success: false,
          message: `ไม่พบผลงาน: ${item.title || 'Unknown'}`
        });
      }

      // Check if user owns the artwork
      if (artwork.artistId.toString() === req.user._id.toString()) {
        return res.status(400).json({
          success: false,
          message: `คุณไม่สามารถซื้อผลงานของตัวเองได้: ${artwork.title}`
        });
      }

      orderItems.push({
        artworkId: artwork._id,
        artistId: artwork.artistId, // Save artistId
        title: artwork.title,
        artist: artwork.artist,
        image: artwork.imageUrl || artwork.image,
        price: artwork.price,
        quantity: item.quantity || 1
      });

      subtotal += artwork.price * (item.quantity || 1);
    }

    // Calculate shipping (free if subtotal >= 5000)
    const shipping = subtotal >= 5000 ? 0 : 50;
    const total = subtotal + shipping;

    // Handle Coin Payment
    if (paymentMethod === 'coins') {
      const totalAmount = Number(total);

      // Atomic Deduction: Check balance AND deduct in one step
      const user = await User.findOneAndUpdate(
        { _id: req.user._id, coins: { $gte: totalAmount } },
        { $inc: { coins: -totalAmount } },
        { new: true }
      );

      if (!user) {
        // If user is null, it means condition (coins >= totalAmount) failed
        const currentUser = await User.findById(req.user._id);
        return res.status(400).json({
          success: false,
          message: `เหรียญไม่พอ (มี: ${currentUser ? currentUser.coins : 0}, ต้องใช้: ${totalAmount}) กรุณาเติมเงิน`,
          currentCoins: currentUser ? currentUser.coins : 0,
          requiredCoins: totalAmount
        });
      }

      console.log(`[Order Payment] User: ${user.username}, Deducted: ${totalAmount}, Remaining: ${user.coins}`);

      // Process Seller Payments
      for (const item of orderItems) {
        const sellerReceive = Math.floor(item.price * 0.9); // 90% to seller
        const platformFee = item.price - sellerReceive;

        // Add to Seller (Atomic)
        const artwork = await Artwork.findById(item.artworkId);
        if (artwork) {
          // Atomic Credit for Seller
          await User.findByIdAndUpdate(artwork.artistId, { $inc: { coins: sellerReceive } });

          // Mark Artwork as Sold
          await Artwork.findByIdAndUpdate(item.artworkId, { isSold: true });

          // Seller Transaction Record
          await Transaction.create({
            type: 'SALE',
            amount: sellerReceive,
            userId: artwork.artistId,
            relatedUserId: req.user._id,
            artworkId: artwork._id,
            description: `ขายผลงาน "${artwork.title}" (Order #${Date.now()})`
          });
        }
      }

      // Buyer Transaction
      await Transaction.create({
        type: 'PURCHASE',
        amount: -total,
        userId: req.user._id,
        description: `ชำระค่าสินค้า (Order #${Date.now()})`
      });
    }

    // Create order
    const order = await Order.create({
      userId: req.user._id,
      items: orderItems,
      customer,
      paymentMethod,
      subtotal,
      shipping,
      total,
      notes: notes || '',
      status: paymentMethod === 'coins' ? 'processing' : 'pending' // Paid immediately
    });

    res.status(201).json({
      success: true,
      data: order,
      message: 'สร้างคำสั่งซื้อสำเร็จ'
    });
  } catch (error) {
    console.error('Create order error:', error);
    res.status(500).json({
      success: false,
      message: 'เกิดข้อผิดพลาดในการสร้างคำสั่งซื้อ',
      error: error.message
    });
  }
});

// @route   PUT /api/orders/:id/status
// @desc    Update order status
// @access  Private (Admin or order owner)
router.put('/:id/status', protect, async (req, res) => {
  try {
    const { status } = req.body;
    const validStatuses = ['pending', 'processing', 'shipped', 'delivered', 'cancelled'];

    if (!validStatuses.includes(status)) {
      return res.status(400).json({
        success: false,
        message: 'สถานะไม่ถูกต้อง'
      });
    }

    const order = await Order.findById(req.params.id);

    if (!order) {
      return res.status(404).json({
        success: false,
        message: 'ไม่พบคำสั่งซื้อนี้'
      });
    }

    // Authorization Check
    let isAuthorized = false;

    if (req.user.role === 'admin') {
      isAuthorized = true;
    } else if (order.userId.toString() === req.user._id.toString()) {
      // Buyer logic: can only cancel pending
      if (status !== 'cancelled' || order.status !== 'pending') {
        return res.status(403).json({
          success: false,
          message: 'คุณสามารถยกเลิกเฉพาะคำสั่งซื้อที่รอดำเนินการเท่านั้น'
        });
      }
      isAuthorized = true;
    } else {
      // Seller logic: check if user is an artist in this order
      const isSeller = order.items.some(item => item.artistId && item.artistId.toString() === req.user._id.toString());
      if (isSeller) {
        isAuthorized = true;
      }
    }

    if (!isAuthorized) {
      return res.status(403).json({
        success: false,
        message: 'คุณไม่มีสิทธิ์แก้ไขคำสั่งซื้อนี้'
      });
    }

    order.status = status;
    await order.save();

    res.json({
      success: true,
      data: order,
      message: 'อัปเดตสถานะคำสั่งซื้อสำเร็จ'
    });
  } catch (error) {
    console.error('Update order status error:', error);
    res.status(500).json({
      success: false,
      message: 'เกิดข้อผิดพลาดในการอัปเดตสถานะคำสั่งซื้อ',
      error: error.message
    });
  }
});

module.exports = router;
