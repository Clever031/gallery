const fs = require('fs');
const path = require('path');

const src = 'C:/Users/User/.gemini/antigravity/brain/59beb16a-f53a-49c8-9461-704cd8830558/uploaded_image_1769161802680.png';
const dest = 'd:/Project finished/gallery/public/promptpay-qr.png';

try {
    fs.copyFileSync(src, dest);
    console.log('QR Code copied successfully!');
} catch (err) {
    console.error('Error copying file:', err);
}
