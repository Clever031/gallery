import React, { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import Sidebar from "../components/Sidebar";
import { useAuth } from "../context/AuthContext";
import "./Signup.css";

function Signup() {
  const navigate = useNavigate();
  const { register } = useAuth();
  const [formData, setFormData] = useState({
    username: "",
    email: "",
    password: "",
    confirmPassword: "",
    fullName: "",
    artistType: "",
    agreeToTerms: false
  });
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState("");

  const handleInputChange = (e) => {
    const { name, value, type, checked } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: type === 'checkbox' ? checked : value
    }));
    setError(""); // Clear error when user types
  };

  const handleSignup = async (e) => {
    e.preventDefault();
    setError("");

    if (formData.password !== formData.confirmPassword) {
      setError("❌ รหัสผ่านไม่ตรงกัน กรุณาตรวจสอบอีกครั้ง");
      return;
    }

    if (!formData.agreeToTerms) {
      setError("❌ กรุณายอมรับข้อกำหนดและเงื่อนไขการใช้งาน");
      return;
    }

    // Trim inputs
    const email = formData.email.trim();
    const username = formData.username.trim();

    // Strict Email Validation Removed

    setIsLoading(true);

    try {
      const result = await register({
        username: username,
        email: email,
        password: formData.password,
        fullName: formData.fullName.trim(),
        artistType: formData.artistType || ''
      });

      if (result.success) {
        alert('🎉 สมัครสมาชิกสำเร็จ! กรุณาเข้าสู่ระบบ');
        navigate("/login");
      } else {
        setError(result.message || "❌ เกิดข้อผิดพลาดในการสมัครสมาชิก");
      }
    } catch (error) {
      console.error("Signup error:", error);

      const detailedError = error.error ? ` (${error.error})` : '';
      setError((error.message || "❌ เกิดข้อผิดพลาดในการสมัครสมาชิก") + detailedError);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="signup-page">
      <Sidebar />
      <div className="main-content">
        <div className="signup-container">
          <div className="signup-header">
            <h1>📝 สมัครสมาชิก</h1>
            <p>เริ่มต้นการเดินทางในฐานะศิลปินกับ ศิลป์ Space Gallery</p>
          </div>

          <div className="signup-box">
            {error && (
              <div className="error-message" style={{
                backgroundColor: '#fee',
                color: '#c33',
                padding: '10px',
                borderRadius: '5px',
                marginBottom: '15px'
              }}>
                {error}
              </div>
            )}
            <form onSubmit={handleSignup} className="signup-form">
              <div className="form-section">
                <h3>👤 ข้อมูลส่วนตัว</h3>

                <div className="form-row">
                  <div className="input-group">
                    <label htmlFor="username">ชื่อผู้ใช้ *</label>
                    <input
                      type="text"
                      id="username"
                      name="username"
                      placeholder="กรอกชื่อผู้ใช้"
                      value={formData.username}
                      onChange={handleInputChange}
                      required
                    />
                  </div>

                  <div className="input-group">
                    <label htmlFor="fullName">ชื่อ-นามสกุล *</label>
                    <input
                      type="text"
                      id="fullName"
                      name="fullName"
                      placeholder="กรอกชื่อ-นามสกุล"
                      value={formData.fullName}
                      onChange={handleInputChange}
                      required
                    />
                  </div>
                </div>

                <div className="input-group">
                  <label htmlFor="email">อีเมล *</label>
                  <input
                    type="email"
                    id="email"
                    name="email"
                    placeholder="กรอกอีเมล"
                    value={formData.email}
                    onChange={handleInputChange}
                    required
                  />
                </div>

                <div className="input-group">
                  <label htmlFor="artistType">ประเภทศิลปิน</label>
                  <select
                    id="artistType"
                    name="artistType"
                    value={formData.artistType}
                    onChange={handleInputChange}
                  >
                    <option value="">เลือกประเภทศิลปิน</option>
                    <option value="painter">🎨 จิตรกร</option>
                    <option value="photographer">📷 ช่างภาพ</option>
                    <option value="digital-artist">💻 ศิลปินดิจิทัล</option>
                    <option value="ai-artist">🤖 ศิลปิน AI</option>
                    <option value="hobbyist">🎭 งานอดิเรก</option>
                    <option value="student">🎓 นักเรียน/นักศึกษา</option>
                    <option value="professional">💼 มืออาชีพ</option>
                  </select>
                </div>
              </div>

              <div className="form-section">
                <h3>🔐 ข้อมูลการเข้าสู่ระบบ</h3>

                <div className="form-row">
                  <div className="input-group">
                    <label htmlFor="password">รหัสผ่าน *</label>
                    <input
                      type="password"
                      id="password"
                      name="password"
                      placeholder="กรอกรหัสผ่าน"
                      value={formData.password}
                      onChange={handleInputChange}
                      required
                    />
                    <small>รหัสผ่านต้องมีอย่างน้อย 8 ตัวอักษร</small>
                  </div>

                  <div className="input-group">
                    <label htmlFor="confirmPassword">ยืนยันรหัสผ่าน *</label>
                    <input
                      type="password"
                      id="confirmPassword"
                      name="confirmPassword"
                      placeholder="กรอกรหัสผ่านอีกครั้ง"
                      value={formData.confirmPassword}
                      onChange={handleInputChange}
                      required
                    />
                  </div>
                </div>
              </div>

              <div className="form-section">
                <h3>📋 ข้อกำหนดและเงื่อนไข</h3>

                <div className="terms-section">
                  <label className="checkbox-label">
                    <input
                      type="checkbox"
                      name="agreeToTerms"
                      checked={formData.agreeToTerms}
                      onChange={handleInputChange}
                      required
                    />
                    <span className="checkmark"></span>
                    ฉันยอมรับ <Link to="/terms" className="terms-link">ข้อกำหนดและเงื่อนไขการใช้งาน</Link> และ <Link to="/privacy" className="terms-link">นโยบายความเป็นส่วนตัว</Link>
                  </label>
                </div>
              </div>

              <div className="form-actions">
                <button
                  type="button"
                  className="cancel-btn"
                  onClick={() => navigate("/")}
                >
                  ❌ ยกเลิก
                </button>
                <button
                  type="submit"
                  className="signup-button"
                  disabled={isLoading}
                >
                  {isLoading ? "⏳ กำลังสมัครสมาชิก..." : "🚀 สมัครสมาชิก"}
                </button>
              </div>
            </form>

            <div className="signup-divider">
              <span>หรือ</span>
            </div>

            <div className="social-signup">
              <button className="social-btn google-btn">
                <span className="social-icon">🔍</span>
                สมัครสมาชิกด้วย Google
              </button>
              <button className="social-btn facebook-btn">
                <span className="social-icon">📘</span>
                สมัครสมาชิกด้วย Facebook
              </button>
            </div>

            <div className="login-text">
              <p>มีบัญชีอยู่แล้ว? <Link to="/login" className="login-link">เข้าสู่ระบบ</Link></p>
              <small>เข้าสู่ระบบเพื่อเข้าถึงแกลลอรี่ศิลปะของคุณ</small>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default Signup;
