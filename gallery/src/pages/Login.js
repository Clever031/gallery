import React, { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import Sidebar from "../components/Sidebar";
import { useAuth } from "../context/AuthContext";
import "./Login.css";

function Login() {
  const navigate = useNavigate();
  const { login } = useAuth();
  const [formData, setFormData] = useState({
    username: "",
    password: "",
    rememberMe: false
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

  const handleLogin = async (e) => {
    e.preventDefault();
    setIsLoading(true);
    setError("");

    try {
      const result = await login(formData.username, formData.password);
      if (result.success) {
        alert(`🎉 เข้าสู่ระบบสำเร็จ!\nยินดีต้อนรับ ${formData.username} เข้าสู่ ศิลป์ Space Gallery`);
        navigate("/home");
      } else {
        setError(result.message || "❌ เกิดข้อผิดพลาดในการเข้าสู่ระบบ");
      }
    } catch (error) {
      setError("❌ เกิดข้อผิดพลาดในการเข้าสู่ระบบ กรุณาลองใหม่อีกครั้ง");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="login-page">
      <Sidebar />
      <div className="main-content">
        <div className="login-container">
          <div className="login-header">
            <h1>🔑 เข้าสู่ระบบ</h1>
            <p>เข้าสู่ระบบเพื่อเข้าถึงแกลลอรี่ศิลปะของคุณ</p>
          </div>

          <div className="login-box">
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
            <form onSubmit={handleLogin} className="login-form">
              <div className="input-group">
                <label htmlFor="username">ชื่อผู้ใช้หรืออีเมล</label>
                <input
                  type="text"
                  id="username"
                  name="username"
                  placeholder="กรอกชื่อผู้ใช้หรืออีเมล"
                  value={formData.username}
                  onChange={handleInputChange}
                  required
                />
              </div>

              <div className="input-group">
                <label htmlFor="password">รหัสผ่าน</label>
                <input
                  type="password"
                  id="password"
                  name="password"
                  placeholder="กรอกรหัสผ่าน"
                  value={formData.password}
                  onChange={handleInputChange}
                  required
                />
              </div>

              <div className="form-options">
                <label className="checkbox-label">
                  <input
                    type="checkbox"
                    name="rememberMe"
                    checked={formData.rememberMe}
                    onChange={handleInputChange}
                  />
                  <span className="checkmark"></span>
                  จดจำการเข้าสู่ระบบ
                </label>
                <Link to="/forgot-password" className="forgot-link">
                  ลืมรหัสผ่าน?
                </Link>
              </div>

              <button
                type="submit"
                className="login-button"
                disabled={isLoading}
              >
                {isLoading ? "⏳ กำลังเข้าสู่ระบบ..." : "🔑 เข้าสู่ระบบ"}
              </button>
            </form>

            <div className="login-divider">
              <span>หรือ</span>
            </div>

            <div className="social-login">
              <button className="social-btn google-btn">
                <span className="social-icon">🔍</span>
                เข้าสู่ระบบด้วย Google
              </button>
              <button className="social-btn facebook-btn">
                <span className="social-icon">📘</span>
                เข้าสู่ระบบด้วย Facebook
              </button>
            </div>

            <div className="signup-text">
              <p>ยังไม่มีบัญชี? <Link to="/signup" className="signup-link">สมัครสมาชิก</Link></p>
              <small>สมัครสมาชิกฟรีและเริ่มต้นการเดินทางในฐานะศิลปิน</small>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default Login;
