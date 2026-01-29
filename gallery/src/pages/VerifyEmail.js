import React, { useState, useEffect } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { authAPI } from '../services/api';
import { useAuth } from '../context/AuthContext';
import './VerifyEmail.css';

function VerifyEmail() {
    const [code, setCode] = useState('');
    const [error, setError] = useState('');
    const [loading, setLoading] = useState(false);
    const location = useLocation();
    const navigate = useNavigate();
    const email = location.state?.email;

    useEffect(() => {
        if (!email) {
            alert('ไม่พบอีเมลที่ต้องการยืนยัน');
            navigate('/signup');
        }
    }, [email, navigate]);

    const handleSubmit = async (e) => {
        e.preventDefault();
        if (code.length !== 6) {
            setError('กรุณากรอกรหัส 6 หลัก');
            return;
        }

        setLoading(true);
        setError('');

        try {
            const response = await authAPI.verify({ email, code });
            if (response.success) {
                alert('🎉 ยืนยันอีเมลสำเร็จ!');
                // Auto login or redirect to login
                navigate('/login', { state: { message: 'ยืนยันอีเมลสำเร็จ กรุณาเข้าสู่ระบบ' } });
            } else {
                setError(response.message);
            }
        } catch (err) {
            setError(err.message || 'รหัสยืนยันไม่ถูกต้อง');
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="verify-page">
            <div className="verify-container">
                <h2>🔐 ยืนยันอีเมล</h2>
                <p>เราได้ส่งรหัสยืนยัน 6 หลักไปที่ <strong>{email}</strong></p>
                <p className="hint-text">(เนื่องจากเป็นระบบทดสอบ รหัสจะแสดงที่ Console ของ Server)</p>

                {error && <div className="error-msg">{error}</div>}

                <form onSubmit={handleSubmit}>
                    <input
                        type="text"
                        value={code}
                        onChange={(e) => setCode(e.target.value.replace(/[^0-9]/g, '').slice(0, 6))}
                        placeholder="XXXXXX"
                        className="code-input"
                        autoFocus
                    />
                    <button type="submit" className="verify-btn" disabled={loading}>
                        {loading ? '⏳ กำลังตรวจสอบ...' : 'ยืนยันรหัส'}
                    </button>
                </form>
            </div>
        </div>
    );
}

export default VerifyEmail;
