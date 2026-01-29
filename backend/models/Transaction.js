const mongoose = require('mongoose');

const transactionSchema = new mongoose.Schema({
    type: {
        type: String,
        enum: ['TOPUP', 'PURCHASE', 'SALE'],
        required: true
    },
    amount: {
        type: Number,
        required: true
    },
    userId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: true
    },
    relatedUserId: {
        type: mongoose.Schema.Types.ObjectId, // For PURCHASE/SALE: Sender -> Receiver
        ref: 'User'
    },
    artworkId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Artwork'
    },
    status: {
        type: String,
        enum: ['COMPLETED', 'FAILED', 'PENDING'],
        default: 'PENDING' // Changed default to PENDING for slip verification
    },
    slipImage: {
        type: String // URL/Path to the uploaded slip
    },
    description: {
        type: String
    },
    transRef: {
        type: String,
        unique: true,
        sparse: true
    }
}, {
    timestamps: true
});

module.exports = mongoose.model('Transaction', transactionSchema);
