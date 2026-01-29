const mongoose = require('mongoose');
const dotenv = require('dotenv');
const User = require('./models/User');

dotenv.config();

const seedUser = async () => {
    try {
        await mongoose.connect(process.env.MONGO_URI);
        console.log('MongoDB Connected');

        const result = await User.deleteOne({ email: 'test@example.com' });
        console.log('Deleted existing user:', result);

        const user = await User.create({
            username: 'test_user_final',
            email: 'test@example.com',
            password: 'Password123!',
            fullName: 'Test User Final',
            artistType: 'painter',
            isVerified: true
        });

        console.log('User created:', user);
        process.exit();
    } catch (error) {
        console.error('Error:', error);
        process.exit(1);
    }
};

seedUser();
