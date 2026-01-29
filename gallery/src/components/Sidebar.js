import React, { useState } from "react";
import { Link, useLocation } from "react-router-dom";
import "./Sidebar.css";

/**
 * Component เมนูแถบข้าง (Sidebar)
 * @param {Object} props - Props ของ component
 * @param {Function} props.onSelectFeature - Callback เมื่อเลือกฟีเจอร์
 * @param {Function} props.onSelectCategory - Callback เมื่อเลือกหมวดหมู่
 * @param {Function} props.onGoHome - Callback เมื่อกลับหน้าหลัก
 */
function Sidebar({ onSelectFeature, onSelectCategory, onGoHome }) {
  const [isCollapsed, setIsCollapsed] = useState(false);
  const location = useLocation();

  const toggleSidebar = () => {
    setIsCollapsed(!isCollapsed);
  };

  const isActive = (path) => {
    return location.pathname === path;
  };

  const handleFeatureClick = (feature) => {
    if (onSelectFeature) {
      onSelectFeature(feature);
    }
  };

  return (
    <div className={`sidebar ${isCollapsed ? 'collapsed' : ''}`}>
      <div className="sidebar-header">
        <div className="menu-icon" onClick={toggleSidebar}>
          {isCollapsed ? '☰' : '✕'}
        </div>
        {!isCollapsed && (
          <div className="sidebar-title">
            <span className="gallery-icon">🎨</span>
            <span className="title-text">Gallery</span>
          </div>
        )}
      </div>

      <div className="nav-items">
        <Link to="/home" className={`nav-link ${isActive('/home') ? 'active' : ''}`} onClick={() => onGoHome && onGoHome()}>
          <div className="nav-icon">🏠</div>
          {!isCollapsed && <span>หน้าหลัก</span>}
        </Link>

        <Link to="/upload" className={`nav-link ${isActive('/upload') ? 'active' : ''}`}>
          <div className="nav-icon">📤</div>
          {!isCollapsed && <span>อัปโหลด</span>}
        </Link>

        <div className="nav-section">
          {!isCollapsed && <div className="section-title">หมวดหมู่</div>}
          <Link to="/home" className="nav-link category-link" onClick={() => onSelectCategory && onSelectCategory('painting')}>
            <div className="nav-icon">🎨</div>
            {!isCollapsed && <span>ภาพวาด</span>}
          </Link>
          <Link to="/home" className="nav-link category-link" onClick={() => onSelectCategory && onSelectCategory('photography')}>
            <div className="nav-icon">📷</div>
            {!isCollapsed && <span>ภาพถ่าย</span>}
          </Link>
          <Link to="/home" className="nav-link category-link" onClick={() => onSelectCategory && onSelectCategory('ai')}>
            <div className="nav-icon">🤖</div>
            {!isCollapsed && <span>อาตทอย</span>}
          </Link>
          <Link to="/home" className="nav-link category-link" onClick={() => onSelectCategory && onSelectCategory('digital')}>
            <div className="nav-icon">💻</div>
            {!isCollapsed && <span>เอไออาร์ต</span>}
          </Link>
        </div>

        <div className="nav-section">
          {!isCollapsed && <div className="section-title">ฟีเจอร์</div>}
          <Link to="/favorites" className={`nav-link feature-link ${isActive('/favorites') ? 'active' : ''}`}
            onClick={() => handleFeatureClick('favorites')}>
            <div className="nav-icon">⭐</div>
            <span>รายการโปรด</span>
          </Link>
          <Link to="/statistics" className={`nav-link feature-link ${isActive('/statistics') ? 'active' : ''}`}
            onClick={() => handleFeatureClick('statistics')}>
            <div className="nav-icon">📊</div>
            <span>สถิติ</span>
          </Link>
          <Link to="/popular" className={`nav-link feature-link ${isActive('/popular') ? 'active' : ''}`}
            onClick={() => handleFeatureClick('popular')}>
            <div className="nav-icon">🏆</div>
            <span>ยอดนิยม</span>
          </Link>
          <Link to="/orders" className={`nav-link feature-link ${isActive('/orders') ? 'active' : ''}`}
            onClick={() => handleFeatureClick('orders')}>
            <div className="nav-icon">📦</div>
            <span>คำสั่งซื้อ</span>
          </Link>
        </div>
      </div>

    </div>
  );
}

export default Sidebar;
