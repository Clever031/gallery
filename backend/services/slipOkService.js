const axios = require('axios');
const fs = require('fs');
const FormData = require('form-data');

const SLIPOK_BRANCH_ID = process.env.SLIPOK_BRANCH_ID || '59663';
const SLIPOK_API_KEY = process.env.SLIPOK_API_KEY || 'SLIPOKJZXJBXQ'; // Optional authentication if required by user's plan

/**
 * Verify Slip using SlipOK API
 * @param {string} filePath - Path to the slip image file
 * @param {number} expectedAmount - Expected transaction amount
 */
exports.verifySlip = async (filePath, expectedAmount) => {
    try {
        if (!fs.existsSync(filePath)) {
            throw new Error('Slip file not found');
        }

        const formData = new FormData();
        formData.append('files', fs.createReadStream(filePath));
        formData.append('amount', expectedAmount); // Send expected amount for SlipOK to validate stats
        formData.append('log', 'true'); // Record this verification in SlipOK Dashboard 

        const config = {
            headers: {
                ...formData.getHeaders(),
                'x-authorization': SLIPOK_API_KEY
            }
        };

        // Standard SlipOK endpoint for checking slips
        // Note: The user provided URL ended with /59662, which might be the specific endpoint or Branch ID
        // We'll follow the standard pattern: POST https://api.slipok.com/api/line/apikey/{branch_id}
        const url = `https://api.slipok.com/api/line/apikey/${SLIPOK_BRANCH_ID}`;

        console.log(`Verifying slip with SlipOK: ${url}`);

        const response = await axios.post(url, formData, config);

        // LOG TO FILE (Debug)
        try {
            const logEntry = `
--------------------------------------------------
Time: ${new Date().toISOString()}
Amount Sent: ${expectedAmount}
Response: ${JSON.stringify(response.data, null, 2)}
--------------------------------------------------
`;
            fs.appendFileSync('debug_slipok.log', logEntry);
        } catch (err) {
            console.error('Log file error:', err);
        }

        // Handle SlipOK Response
        // Success response structure: { success: true, data: { amount, ... } }
        // Note: Structure might vary based on API version. 
        // We assume standard { success: true, data: { amount: ... } }

        if (response.data.success) {
            const slipData = response.data.data;

            // Check Amount (Allow small floating point diff)
            if (typeof slipData.amount !== 'number') {
                return {
                    success: false,
                    message: `ไม่สามารถอ่านยอดเงินจากสลิปได้`
                };
            }

            if (Math.abs(slipData.amount - expectedAmount) > 0.1) {
                return {
                    success: false,
                    message: `ยอดเงินในสลิป (${slipData.amount}) ไม่ตรงกับที่ระบุ (${expectedAmount})`
                };
            }

            // Check Receiver (Must match our account)
            // Expected Name: วัชรศักดิ์ สุขทองสา (Watcharasak Sukthongsa) or Account: 092-8-43388-9
            const validRecipients = ['วัชรศักดิ์', 'Watcharasak', '0928433889', '092-8-43388-9'];
            const receiverName = slipData.receiver?.displayName || slipData.receiver?.name || '';
            const receiverProxy = slipData.receiver?.proxy?.value || '';

            const isValidReceiver = validRecipients.some(name =>
                receiverName.includes(name) || receiverProxy.replace(/-/g, '').includes('0928433889')
            );

            if (!isValidReceiver) {
                return {
                    success: false,
                    message: `ชื่อผู้รับเงินในสลิป (${receiverName}) ไม่ถูกต้อง (ต้องเป็น นาย วัชรศักดิ์ สุขทองสา)`
                };
            }

            return {
                success: true,
                data: slipData
            };
        } else {
            return {
                success: false,
                message: response.data.message || 'สลิปไม่ถูกต้อง'
            };
        }

    } catch (error) {
        console.error('SlipOK Error:', error.response ? error.response.data : error.message);

        // Return specific error message from SlipOK if available
        const specificMessage = error.response?.data?.message;

        return {
            success: false,
            message: specificMessage || 'ไม่สามารถตรวจสอบสลิปได้ในขณะนี้ (API Error)'
        };
    }
};
