import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import Sidebar from '../components/Sidebar';
import { walletAPI } from '../services/api';
import { useAuth } from '../context/AuthContext';
import './TopUp.css';

function TopUp() {
    const [amount, setAmount] = useState('');
    const [loading, setLoading] = useState(false);
    const { user, updateUser } = useAuth();
    const navigate = useNavigate();

    const [showModal, setShowModal] = useState(false);
    const [selectedAmount, setSelectedAmount] = useState(0);
    const [slipFile, setSlipFile] = useState(null);

    const onAmountSelect = (val) => {
        setSelectedAmount(val);
        setAmount('');
        setShowModal(true);
    };

    const onCustomAmountSubmit = () => {
        if (!amount || amount <= 0) return;
        setSelectedAmount(Number(amount));
        setShowModal(true);
    };

    const handleFileChange = (e) => {
        if (e.target.files[0]) {
            setSlipFile(e.target.files[0]);
        }
    };

    const handleSubmitPayment = async () => {
        if (!slipFile) {
            alert('กรุณาแนบสลิปการโอนเงิน');
            return;
        }

        try {
            setLoading(true);
            const formData = new FormData();
            formData.append('amount', selectedAmount);
            formData.append('slip', slipFile);

            const response = await walletAPI.topUp(formData);

            if (response.success) {
                alert(response.message || `เติมเงินสำเร็จ ${selectedAmount} Coins`);
                updateUser({ ...user, coins: response.data.coins });
                setShowModal(false);
                setSlipFile(null);
                navigate('/home');
            }
        } catch (error) {
            console.error('Top up error:', error);
            const errorMessage = error.response?.data?.message || error.message || 'เกิดข้อผิดพลาดในการเติมเงิน';
            alert(errorMessage);
        } finally {
            setLoading(false);
        }
    };

    const predefinedAmounts = [100, 300, 500, 1000];

    return (
        <div className="topup-page">
            <Sidebar />
            <div className="topup-container">
                <div className="topup-card">
                    <div style={{ fontSize: '3rem', marginBottom: '1rem' }}>💳</div>
                    <h1>เติมเงิน (Coins)</h1>
                    <p className="current-balance">ยอดเงินคงเหลือ: 🪙 {user?.coins?.toLocaleString() || 0}</p>

                    <div className="amount-grid">
                        {predefinedAmounts.map((val) => (
                            <button
                                key={val}
                                className="amount-btn"
                                onClick={() => onAmountSelect(val)}
                                disabled={loading}
                            >
                                🪙 {val.toLocaleString()}
                            </button>
                        ))}
                    </div>

                    <div className="custom-amount">
                        <input
                            type="number"
                            placeholder="ระบุจำนวนเงินเอง"
                            value={amount}
                            onChange={(e) => setAmount(e.target.value)}
                        />
                        <button
                            className="confirm-btn"
                            onClick={onCustomAmountSubmit}
                            disabled={!amount || loading}
                        >
                            ยืนยัน
                        </button>
                    </div>
                </div>
            </div>

            {/* Payment Modal */}
            {showModal && (
                <div className="modal-overlay" onClick={() => setShowModal(false)}>
                    <div className="payment-modal" onClick={(e) => e.stopPropagation()}>
                        <button className="close-modal-btn" onClick={() => setShowModal(false)}>×</button>

                        <h2>แจ้งชำระเงิน</h2>

                        <div className="qr-container">
                            <img
                                src="/promptpay-qr.png"
                                alt="PromptPay QR"
                                className="qr-image"
                                onError={(e) => {
                                    e.target.onerror = null;
                                    e.target.src = 'https://via.placeholder.com/250x250?text=QR+Code+Error';
                                }}
                            />
                            <div className="bank-details">
                                <p><strong>PromptPay / ธนาคารกสิกรไทย</strong></p>
                                <p className="account-number"><strong>092-8-43388-9</strong></p>
                                <p>ชื่อ: นาย วัชรศักดิ์ สุขทองสา</p>
                                <p style={{ marginTop: '0.5rem', color: '#059669', fontWeight: 'bold' }}>
                                    ยอดชำระ: {selectedAmount.toLocaleString()} บาท
                                </p>
                            </div>
                        </div>

                        <div className="upload-section">
                            <label className="upload-label">แนบหลักฐานการโอนเงิน (Slip)</label>

                            {slipFile && (
                                <div className="slip-preview-container" style={{ marginBottom: '1rem', textAlign: 'center' }}>
                                    <img src={URL.createObjectURL(slipFile)} alt="Slip Preview" style={{ maxHeight: '200px', borderRadius: '10px', boxShadow: '0 4px 10px rgba(0,0,0,0.1)' }} />
                                    <br />
                                    <button
                                        onClick={() => setSlipFile(null)}
                                        style={{ marginTop: '0.5rem', background: '#e74c3c', color: 'white', border: 'none', padding: '0.3rem 0.8rem', borderRadius: '5px', cursor: 'pointer', fontSize: '0.8rem' }}
                                    >
                                        ลบรูปภาพ
                                    </button>
                                </div>
                            )}

                            {!slipFile && (
                                <div className="file-input-wrapper">
                                    <input
                                        type="file"
                                        className="file-input"
                                        accept="image/*"
                                        onChange={handleFileChange}
                                    />
                                    <div className="file-placeholder">
                                        <span>📎 คลิกเพื่ออัพโหลดสลิป</span>
                                        <span style={{ fontSize: '0.8rem', color: '#999' }}>รองรับไฟล์ JPG, PNG</span>
                                    </div>
                                </div>
                            )}
                        </div>

                        <button
                            className="submit-payment-btn"
                            onClick={handleSubmitPayment}
                            disabled={loading || !slipFile}
                        >
                            {loading ? 'กำลังตรวจสอบ...' : 'แจ้งชำระเงิน'}
                        </button>
                    </div>
                </div>
            )}
        </div>
    );
}

export default TopUp;

