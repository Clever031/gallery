const mongoose = require('mongoose');
const User = require('./backend/models/User');
const Order = require('./backend/models/Order');
const Artwork = require('./backend/models/Artwork');
require('dotenv').config({ path: './backend/.env' });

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
                if (!item.artistId && (item.artworkId || item._id)) {
                    // Find the artwork to get the artist
                    const artworkId = item.artworkId || item._id; // _id in item might be subdoc id, usually artworkId is stored

                    if (artworkId) {
                        const artwork = await Artwork.findById(artworkId);
                        if (artwork && artwork.artistId) {
                            item.artistId = artwork.artistId;
                            isUpdated = true;
                            console.log(`- Matched item in Order #${order.orderNumber || order._id} to Artist ${artwork.artistId}`);
                        }
                    }
                }
            }

            if (isUpdated) {
                await order.save();
                updatedCount++;
            }
        }

        console.log(`Migration complete. Updated ${updatedCount} orders.`);

        // Check sales for user
        // Helpful log to see if any sales exist now
        /*
        if (orders.length > 0) {
           const sampleOrder = await Order.findOne({'items.artistId': {$exists: true}});
           if (sampleOrder) console.log('Sample updated order:', sampleOrder._id);
        }
        */

        process.exit();
    } catch (err) {
        console.error('Migration error:', err);
        process.exit(1);
    }
};

migrateOrders();
