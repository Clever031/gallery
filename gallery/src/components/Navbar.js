import React, { useState } from "react";
import { Link, useLocation } from "react-router-dom";
import "./Navbar.css";

function Navbar({ cartItemCount, onOpenCart }) {
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const location = useLocation();

  const handleSearch = (e) => {
    e.preventDefault();
    if (searchQuery.trim()) {
      // จำลองการค้นหา
      console.log("ค้นหา:", searchQuery);
      setSearchQuery("");
      setIsSearchOpen(false);
    }
  };

  const isActive = (path) => {
    return location.pathname === path;
  };

  return (
    <div className="navbar">
      <div className="navbar-content">
        <div className="navbar-left">
          <Link to="/home" className="navbar-brand">
            <span className="brand-icon">🎨</span>
            <span className="brand-text">ศิลป์ Space Gallery</span>
          </Link>
        </div>

        <div className="navbar-center">
          <nav className="navbar-nav">
            <Link to="/home" className={`nav-item ${isActive('/home') ? 'active' : ''}`}>
              🏠 หน้าหลัก
            </Link>
            <Link to="/upload" className={`nav-item ${isActive('/upload') ? 'active' : ''}`}>
              📤 อัปโหลด
            </Link>
            <div className="nav-item dropdown">
              <span className="dropdown-toggle">📂 หมวดหมู่</span>
              <div className="dropdown-menu">
                <Link to="/?category=painting" className="dropdown-item">🎨 ภาพวาด</Link>
                <Link to="/?category=photography" className="dropdown-item">📷 ภาพถ่าย</Link>
                <Link to="/?category=ai" className="dropdown-item">🤖 อาตทอย</Link>
                <Link to="/?category=digital" className="dropdown-item">💻 ศิลปะดิจิทัล</Link>
              </div>
            </div>
          </nav>
        </div>

        <div className="navbar-right">
          <div className="search-container">
            <button
              className="search-toggle"
              onClick={() => setIsSearchOpen(!isSearchOpen)}
            >
              🔍
            </button>
            {isSearchOpen && (
              <form onSubmit={handleSearch} className="search-form">
                <input
                  type="text"
                  placeholder="ค้นหาผลงานศิลปะ..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="search-input"
                  autoFocus
                />
                <button type="submit" className="search-btn">
                  🔍
                </button>
              </form>
            )}
          </div>

          <div className="navbar-actions">
            <button
              className="cart-btn"
              onClick={onOpenCart}
              title="ตะกร้าสินค้า"
            >
              🛒
              {cartItemCount > 0 && (
                <span className="cart-badge">{cartItemCount}</span>
              )}
            </button>
            <Link to="/login" className="auth-btn login-btn">
              🔑 เข้าสู่ระบบ
            </Link>
            <Link to="/signup" className="auth-btn signup-btn">
              📝 สมัครสมาชิก
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}

export default Navbar;
