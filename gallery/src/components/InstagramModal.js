import React, { useState, useEffect } from "react";
import "./InstagramModal.css";

import { useAuth } from "../context/AuthContext";

function InstagramModal({ isOpen, onClose, comments = [], onAddComment, itemId, itemData, onLike, likesData = {}, isLiked }) {
  /* Removed commenterName from state: using user context instead */
  const { user } = useAuth();
  const [newComment, setNewComment] = useState("");

  // คำนวณจำนวน like รวม (Robust Logic)
  const uniqueId = itemData?.id || itemData?._id;

  const getDisplayedLikes = () => {
    const baseLikes = itemData?.likes || 0;
    // itemData might come from Card which has originalLikes mapped, OR raw data.
    // If mapped in Home/Favorites: itemData.originalLikes exists.
    const originalLikes = itemData?.originalLikes || (Array.isArray(itemData?.likes) ? itemData.likes : []);

    // Check if user originally liked it
    // Note: itemData.likes might be number in some contexts? 
    // In Home.js map: likes: item.likes?.length || 0. 
    // originalLikes: item.likes || [].
    // So here we trust originalLikes is the array of IDs.

    // Safety check if originalLikes is NOT an array (e.g. number count passed unexpectedly)
    const safeOriginalLikes = Array.isArray(originalLikes) ? originalLikes : [];

    const isOriginallyLiked = user && safeOriginalLikes.includes(user._id);

    let delta = 0;
    if (isLiked !== isOriginallyLiked) {
      delta = isLiked ? 1 : -1;
    }

    // If baseLikes is the COUNT, apply delta.
    // But if baseLikes is array? No, in Home/Fav map it is number.
    const count = typeof baseLikes === 'number' ? baseLikes : (baseLikes?.length || 0);

    return count + delta;
  };

  const totalLikes = getDisplayedLikes();

  const handleSubmit = (e) => {
    e.preventDefault();
    if (newComment.trim()) {
      // Pass only the text string because api.js wraps it in { comment: ... }
      // and Home.js/Profile.js reload data from backend anyway.
      onAddComment(itemData?.title || itemId, newComment.trim());
      setNewComment("");
      /* No need to reset name */
    }
  };

  const handleLike = () => {
    // ส่งข้อมูล like ไปยัง parent component
    if (onLike) {
      onLike(uniqueId || itemData?.title, isLiked); // ส่ง status ปัจจุบันไปเพื่อให้ Home สลับค่า
    }
  };

  const formatTimeAgo = (timestamp) => {
    if (!timestamp) return "";

    const now = new Date();
    const commentTime = new Date(timestamp);

    // Check for Invalid Date
    if (isNaN(commentTime.getTime())) {
      return "";
    }

    const diffInSeconds = Math.floor((now - commentTime) / 1000);

    if (diffInSeconds < 60) return "เมื่อสักครู่";
    if (diffInSeconds < 3600) return `${Math.floor(diffInSeconds / 60)} นาทีที่แล้ว`;
    if (diffInSeconds < 86400) return `${Math.floor(diffInSeconds / 3600)} ชั่วโมงที่แล้ว`;
    return `${Math.floor(diffInSeconds / 86400)} วันที่แล้ว`;
  };

  if (!isOpen) return null;

  return (
    <div className="ig-modal-overlay" onClick={onClose}>
      <div className="ig-modal-content" onClick={(e) => e.stopPropagation()}>
        {/* Left: Image section like Instagram */}
        <div className="ig-image-section">
          <div className="ig-image-container">
            {/* Sold Out Overlay in Modal */}
            {itemData?.isSold && (
              <div className="ig-sold-overlay">
                SOLD
              </div>
            )}

            {/* Watermark Overlay */}
            <div className="ig-watermark">{itemData?.artist || 'Artist'} @ Gallery</div>

            <div className="ig-image-emoji">
              {itemData?.image && (itemData.image.startsWith('http') || itemData.image.startsWith('data:image') || itemData.image.startsWith('/')) ? (
                <img src={itemData.image} alt={itemData.title} className={`ig-modal-image ${itemData?.isSold ? 'grayscale' : ''}`} />
              ) : (
                itemData?.image
              )}
            </div>
          </div>
        </div>

        {/* Right: Header + comments + actions + input */}
        <div className="ig-comments-section">
          {/* Header */}
          <div className="ig-header">
            <div className="ig-user-info">
              <div className="ig-avatar">👤</div>
              <div className="ig-user-details">
                <span className="ig-username">{itemData?.artist || 'Artist'}</span>
                <span className="ig-location">{itemData?.title}</span>
              </div>
            </div>
            <button className="ig-close-btn" onClick={onClose}>✕</button>
          </div>

          {/* Comments list including Caption */}
          <div className="ig-comments">
            {/* Caption / Description as first item */}
            {itemData?.description && (
              <div className="ig-comment caption">
                <div className="ig-comment-avatar">
                  {/* Placeholder avatar or artist image if available */}
                  👤
                </div>
                <div className="ig-comment-content">
                  <span className="ig-comment-author">{itemData?.artist || 'Artist'}</span>
                  <span className="ig-comment-text">{itemData.description}</span>
                  <div className="ig-comment-time" style={{ marginTop: '4px' }}>
                    {/* If we had created time, we'd show it here. For now just hide or show general time if available */}
                  </div>
                </div>
              </div>
            )}

            {comments.length > 0 ? (
              comments.map((comment) => (
                <div key={comment.id} className="ig-comment">
                  <div className="ig-comment-avatar">👤</div>
                  <div className="ig-comment-content">
                    <span className="ig-comment-author">{comment.author}</span>
                    <span className="ig-comment-text">{comment.text}</span>
                    <div className="ig-comment-interactions">
                      <span className="ig-comment-time">{formatTimeAgo(comment.timestamp)}</span>
                      {/* Future: Reply, Like buttons */}
                    </div>
                  </div>
                </div>
              ))
            ) : (
              !itemData?.description && (
                <div className="ig-no-comments">
                  <p>ยังไม่มีคอมเมนต์</p>
                  <p>เป็นคนแรกที่แสดงความคิดเห็นกันเถอะ!</p>
                </div>
              )
            )}
          </div>

          {/* Actions */}
          <div className="ig-actions">
            <div className="ig-action-buttons">
              <button
                className={`ig-action-btn ${isLiked ? 'liked' : ''}`}
                onClick={handleLike}
              >
                {isLiked ? '❤️' : '🤍'}
              </button>
              <button className="ig-action-btn">💬</button>
              <button className="ig-action-btn">📤</button>
            </div>
            <div className="ig-likes-count">
              {totalLikes} คนที่ถูกใจ
            </div>

            {/* Price / Sold Status */}
            <div className="ig-price-section" style={{ padding: '0 16px 8px', display: 'flex', alignItems: 'center', gap: '8px' }}>
              {itemData?.isSold ? (
                <span style={{ color: '#e74c3c', fontWeight: 'bold' }}>❌ ขายแล้ว</span>
              ) : (
                <>
                  <span style={{ fontWeight: 'bold' }}>{itemData?.price?.toLocaleString()}</span>
                  <span>Coins</span>
                </>
              )}
            </div>
          </div>

          {/* Comment input */}
          <form onSubmit={handleSubmit} className="ig-comment-form">
            <div className="ig-comment-input-container">
              {/* Removed name input: automatically using signed-in user name */}
              <input
                type="text"
                placeholder="เพิ่มความคิดเห็น..."
                value={newComment}
                onChange={(e) => setNewComment(e.target.value)}
                className="ig-comment-input"
                required
              />
              <button
                type="submit"
                className={`ig-post-btn ${newComment.trim() ? 'active' : ''}`}
                disabled={!newComment.trim()}
              >
                โพสต์
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}

export default InstagramModal;