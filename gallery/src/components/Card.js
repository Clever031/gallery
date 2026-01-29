import React, { useState } from "react";
import "./Card.css";

/**
 * Component การ์ดแสดงผลงาน (Artwork Card)
 * @param {Object} props
 * @param {string} props.title - ชื่อผลงาน
 * @param {string} props.image - URL หรือ Emoji ของรูปภาพ
 * @param {number} props.price - ราคา
 * @param {string} props.artist - ชื่อศิลปิน
 * @param {number} props.likes - จำนวนไลค์
 * @param {string} props.category - หมวดหมู่
 * @param {boolean} props.isOwner - เป็นเจ้าของหรือไม่ (default: false)
 * @param {boolean} props.isLiked - ผู้ใช้กดไลค์แล้วหรือไม่
 * @param {boolean} props.isFavorite - เป็นรายการโปรดหรือไม่
 */
function Card({
  title,
  image,
  price,
  artist,
  likes,
  comments,
  category,
  onLike,
  onComment,
  onOpenModal,
  commentsData = [],
  id,
  onAddToCart,
  onBuyWithCoins, // New prop
  description, // Added back description
  isLiked, // รับ prop isLiked มาจาก Home
  isFavorite, // รับ prop isFavorite มาจาก Parent
  onToggleFavorite, // รับ function จัดการรายการโปรด
  isOwner = false, // Add owner prop
  onEdit, // function to handle edit
  onDelete, // function to handle delete
  isSold = false // New prop
}) {
  const [showOverlay, setShowOverlay] = useState(false);
  // Remove legacy local state logic for favorites

  const handleLike = (e) => {
    e.stopPropagation(); // Stop click from triggering card click
    // ใช้ onLike ที่ส่งมาจาก Home (ซึ่งจัดการ state แล้ว)
    onLike(title, isLiked);
  };

  const handleFavorite = (e) => {
    e.stopPropagation(); // Stop propagation
    if (onToggleFavorite) {
      onToggleFavorite();
    }
  };

  const handleOpenModal = () => {
    if (onOpenModal) {
      onOpenModal({
        id: id,
        title: title,
        image: image,
        artist: artist,
        likes: likes,
        price: price,
        description: description,
        category: category,
        isSold: isSold // Pass isSold to modal
      });
    }
  };

  const handleAddToCart = () => {
    if (isSold) return; // Prevent adding if sold
    if (onAddToCart) {
      onAddToCart({
        id: id,
        title: title,
        image: image,
        price: price,
        artist: artist,
        category: category,
        categoryIcon: getCategoryIcon(category),
        categoryName: getCategoryName(category)
      });
    }
  };

  const getCategoryIcon = (cat) => {
    switch (cat) {
      case 'painting': return '🎨';
      case 'photography': return '📷';
      case 'ai': return '🤖';
      case 'digital': return '💻';
      default: return '🎭';
    }
  };

  const getCategoryName = (cat) => {
    switch (cat) {
      case 'painting': return 'ภาพวาด';
      case 'photography': return 'ภาพถ่าย';
      case 'ai': return 'อาตทอย';
      case 'digital': return 'ศิลปะดิจิทัล';
      default: return 'อื่นๆ';
    }
  };

  return (
    <div className={`card ${isSold ? 'sold-out' : ''}`} onMouseEnter={() => setShowOverlay(true)} onMouseLeave={() => setShowOverlay(false)}>
      {/* Category Badge */}
      <div className="card-header">
        <div className="category-badge">
          {getCategoryIcon(category)}
        </div>
      </div>

      {/* Image Container */}
      <div className="image-container">
        <div className="image-box">
          {/* Watermark Overlay */}
          <div className="watermark">{artist} @ Gallery</div>

          {/* Sold Out Overlay */}
          {isSold && (
            <div className="sold-overlay">
              <span>SOLD</span>
            </div>
          )}

          {image && (image.startsWith('http') || image.startsWith('data:image')) ? (
            <img src={image} alt={title} className={`card-image-content ${isSold ? 'grayscale' : ''}`} />
          ) : (
            <div className="image-emoji">{image}</div>
          )}
        </div>

        {/* Image Overlay */}
        <div className={`image-overlay ${showOverlay ? 'show' : ''}`}>
          <button className="view-btn" onClick={handleOpenModal}>👁️ ดูรายละเอียด</button>
        </div>

        {/* Favorite Button */}
        {!isOwner && (
          <button
            className={`favorite-btn ${isFavorite ? 'active' : ''}`}
            onClick={handleFavorite}
            title={isFavorite ? 'ลบออกจากรายการโปรด' : 'เพิ่มเข้าสู่รายการโปรด'}
          >
            {isFavorite ? '⭐' : '☆'}
          </button>
        )}
      </div>

      {/* Card Content */}
      <div className="card-content">
        <h3 className="card-title">{title}</h3>
        <p className="card-artist">โดย {artist}</p>

        {/* Card Stats */}
        <div className="card-stats">
          <div className="social-stats">
            <div className="stat" onClick={handleLike}>
              <span className="stat-icon">{isLiked ? '❤️' : '🤍'}</span>
              <span>{likes}</span>
            </div>
            <div className="stat" onClick={handleOpenModal}>
              <span className="stat-icon">💬</span>
              <span>{commentsData.length}</span>
            </div>
          </div>
          <div className="stat">
            <span className="stat-icon">{getCategoryIcon(category)}</span>
            <span>{getCategoryName(category)}</span>
          </div>
        </div>
      </div>

      {/* Card Footer */}
      <div className="card-footer">
        <div className="price">
          <span className="price-label">ราคา</span>
          {isSold ? (
            <span className="price-value sold-text" style={{ color: '#e74c3c' }}>SOLD OUT</span>
          ) : (
            <span className="price-value">{price.toLocaleString()} 🪙</span>
          )}
        </div>
        {isOwner ? (
          <div className="owner-actions">
            <button
              className="edit-btn"
              onClick={(e) => {
                e.stopPropagation();
                if (onEdit) onEdit();
              }}
              title="แก้ไข"
            >
              ✏️
            </button>
            <button
              className="delete-btn"
              onClick={(e) => {
                e.stopPropagation();
                if (onDelete) onDelete();
              }}
              title="ลบ"
            >
              🗑️
            </button>
          </div>
        ) : (
          !isSold && (
            <div className="action-buttons" style={{ display: 'flex', gap: '0.5rem' }}>
              <button
                className="add-cart-btn"
                onClick={(e) => { e.stopPropagation(); handleAddToCart(); }}
                title="เพิ่มลงตะกร้า"
              >
                🛒
              </button>
              <button
                className="buy-btn"
                onClick={(e) => { e.stopPropagation(); onBuyWithCoins && onBuyWithCoins(); }}
              >
                <span style={{ background: '#FFC107', borderRadius: '50%', padding: '2px', display: 'flex', alignItems: 'center', justifyContent: 'center', width: '20px', height: '20px', fontSize: '12px', color: '#fff' }}>🪙</span>
                {price}
              </button>
            </div>
          )
        )}
      </div>
    </div >
  );
}

export default Card;
