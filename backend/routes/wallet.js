const express = require('express');
const router = express.Router();
const User = require('../models/User');
const Artwork = require('../models/Artwork');
const Transaction = require('../models/Transaction');
const { protect } = require('../middleware/auth');

// @route   GET /api/wallet/balance
// @desc    Get current coin balance
// @access  Private
router.get('/balance', protect, async (req, res) => {
    try {
        const user = await User.findById(req.user._id);
        res.json({
            success: true,
            data: { coins: user.coins }
        });
    } catch (error) {
        console.error('Get balance error:', error);
        res.status(500).json({ success: false, message: 'Server Error' });
    }
});

const multer = require('multer');
const path = require('path');
const fs = require('fs');

// Configure Multer for Slip Upload
const storage = multer.diskStorage({
    destination: function (req, file, cb) {
        const dir = 'uploads/slips/';
        if (!fs.existsSync(dir)) {
            fs.mkdirSync(dir, { recursive: true });
        }
        cb(null, dir);
    },
    filename: function (req, file, cb) {
        cb(null, 'slip-' + Date.now() + path.extname(file.originalname));
    }
});

const upload = multer({
    storage: storage,
    limits: { fileSize: 5 * 1024 * 1024 }, // 5MB limit
    fileFilter: function (req, file, cb) {
        const filetypes = /jpeg|jpg|png|webp/;
        const mimetype = filetypes.test(file.mimetype);
        const extname = filetypes.test(path.extname(file.originalname).toLowerCase());
        if (mimetype && extname) {
            return cb(null, true);
        }
        cb(new Error('รองรับเฉพาะไฟล์รูปภาพจ้า'));
    }
});

// @route   POST /api/wallet/topup
// @desc    Top-up coins with Slip (Verified by SlipOK)
// @access  Private
const { verifySlip } = require('../services/slipOkService');

router.post('/topup', protect, upload.single('slip'), async (req, res) => {
    try {
        const { amount } = req.body;
        const slipImage = req.file ? req.file.path : null;

        if (!amount || amount <= 0) {
            return res.status(400).json({ success: false, message: 'จำนวนเงินต้องมากกว่า 0' });
        }

        if (!slipImage) {
            return res.status(400).json({ success: false, message: 'กรุณาแนบสลิปการโอนเงิน' });
        }

        // Verify Slip with SlipOK
        const verification = await verifySlip(slipImage, Number(amount));

        if (!verification.success) {
            // Remove invalid file to save space (optional)
            // fs.unlinkSync(slipImage); 
            return res.status(400).json({
                success: false,
                message: verification.message || 'การตรวจสอบสลิปเน้มเหลว'
            });
        }

        // Check for duplicate slip
        const transRef = verification.data.transRef;
        if (transRef) {
            const existingTransaction = await Transaction.findOne({ transRef });
            if (existingTransaction) {
                return res.status(400).json({
                    success: false,
                    message: `สลิปนี้ถูกใช้งานไปแล้ว (Ref: ${transRef})`
                });
            }
        }

        // If Verified
        const transaction = await Transaction.create({
            type: 'TOPUP',
            amount: Number(amount),
            userId: req.user._id,
            slipImage: slipImage,
            status: 'COMPLETED',
            description: `เติมเงิน ${amount} Coins (SlipOK Verified)`,
            transRef: transRef
        });

        const updatedUser = await User.findByIdAndUpdate(
            req.user._id,
            { $inc: { coins: Number(amount) } },
            { new: true }
        );

        res.json({
            success: true,
            data: { coins: updatedUser.coins, transaction },
            message: `เติมเงินสำเร็จ ${amount} Coins (ตรวจสอบสลิปเรียบร้อย)`
        });

    } catch (error) {
        console.error('Topup error:', error);
        res.status(500).json({ success: false, message: error.message || 'Topup failed' });
    }
});

// @route   POST /api/wallet/purchase/:artworkId
// @desc    Purchase artwork using coins
// @access  Private
router.post('/purchase/:artworkId', protect, async (req, res) => {
    try {
        const artworkId = req.params.artworkId;
        const buyerId = req.user._id;

        // 1. Get Artwork
        const artwork = await Artwork.findById(artworkId);
        if (!artwork) {
            return res.status(404).json({ success: false, message: 'ไม่พบผลงาน' });
        }

        if (artwork.artistId.toString() === buyerId.toString()) {
            return res.status(400).json({ success: false, message: 'คุณไม่สามารถซื้อผลงานตัวเองได้' });
        }

        if (artwork.isSold) {
            return res.status(400).json({ success: false, message: 'ผลงานนี้ถูกขายไปแล้ว' });
        }

        const price = artwork.price;

        // 2. Atomic Deduction from Buyer
        const buyer = await User.findOneAndUpdate(
            { _id: buyerId, coins: { $gte: price } },
            { $inc: { coins: -price } },
            { new: true }
        );

        if (!buyer) {
            const currentBuyer = await User.findById(buyerId);
            return res.status(400).json({
                success: false,
                message: 'เหรียญไม่พอ กรุณาเติมเงิน',
                currentCoins: currentBuyer ? currentBuyer.coins : 0,
                requiredCoins: price
            });
        }

        // 3. Process Transaction
        const platformFee = Math.floor(price * 0.10); // 10% Fee
        const sellerReceive = price - platformFee;

        // Atomic Credit to Seller
        const seller = await User.findByIdAndUpdate(
            artwork.artistId,
            { $inc: { coins: sellerReceive } },
            { new: true }
        );

        // 4. Record Dictionary
        // Buyer Transaction
        await Transaction.create({
            type: 'PURCHASE',
            amount: -price,
            userId: buyerId,
            relatedUserId: seller._id,
            artworkId: artwork._id,
            description: `ซื้อผลงาน "${artwork.title}"`
        });

        // Seller Transaction
        await Transaction.create({
            type: 'SALE',
            amount: sellerReceive,
            userId: seller._id,
            relatedUserId: buyerId,
            artworkId: artwork._id,
            description: `ขายผลงาน "${artwork.title}" (หักค่าธรรมเนียม ${platformFee})`
        });

        // 5. Mark Artwork as SOLD
        artwork.isSold = true;
        await artwork.save();

        res.json({
            success: true,
            message: 'ซื้อผลงานสำเร็จ',
            data: {
                remainingCoins: buyer.coins
            }
        });

    } catch (error) {
        console.error('Purchase error:', error);
        res.status(500).json({ success: false, message: 'Purchase failed' });
    }
});

module.exports = router;
