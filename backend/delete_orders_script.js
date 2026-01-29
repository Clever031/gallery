const mongoose = require('mongoose');
const dotenv = require('dotenv');
const fs = require('fs');
const Order = require('./models/Order');

// Load env vars
dotenv.config();

const log = (msg) => {
    fs.appendFileSync('delete_log.txt', msg + '\n');
    console.log(msg);
};

const deleteOrders = async () => {
    try {
        log('Starting deletion script...');
        const uri = process.env.MONGODB_URI || 'mongodb://localhost:27017/gallery';
        log(`Connecting to ${uri}`);

        await mongoose.connect(uri, {
            useNewUrlParser: true,
            useUnifiedTopology: true,
            serverSelectionTimeoutMS: 5000 // Timeout after 5s
        });
        log('MongoDB Connected');

        const result = await Order.deleteMany({});
        log(`Deleted ${result.deletedCount} orders.`);

        process.exit(0);
    } catch (error) {
        log(`Error: ${error.message}`);
        process.exit(1);
    }
};

deleteOrders();
