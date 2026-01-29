const mongoose = require('mongoose');
const User = require('./models/User');
const Order = require('./models/Order');
const Artwork = require('./models/Artwork');
require('dotenv').config();

const migrateOrders = async () => {
    try {
        await mongoose.connect(process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/gallery_db');
        console.log('MongoDB Connected');

        const orders = await Order.find({});
        console.log(`Found ${orders.length} total orders. Checking for missing artistId...`);

        let updatedCount = 0;
        for (const order of orders) {
            let isUpdated = false;

            // Check items in this order
            for (const item of order.items) {
                // If artistId is missing but we have artworkId
                if (!item.artistId && item.artworkId) {
                    // Find the artwork to get the artist
                    const artwork = await Artwork.findById(item.artworkId);
                    if (artwork && artwork.artistId) {
                        item.artistId = artwork.artistId;
                        isUpdated = true;
                        console.log(`- Matched item in Order #${order.orderNumber || order._id} to Artist ${artwork.artistId}`);
                    }
                }
            }

            if (isUpdated) {
                await order.save();
                updatedCount++;
            }
        }

        console.log(`Migration complete. Updated ${updatedCount} orders.`);
        process.exit();
    } catch (err) {
        console.error('Migration error:', err);
        process.exit(1);
    }
};

migrateOrders();
