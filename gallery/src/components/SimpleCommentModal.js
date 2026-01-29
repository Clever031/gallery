import React, { useState } from "react";
import "./CommentModal.css";

function SimpleCommentModal({ isOpen, onClose, comments = [], onAddComment, itemId }) {
  const [newComment, setNewComment] = useState("");
  const [commenterName, setCommenterName] = useState("");

  const handleSubmit = (e) => {
    e.preventDefault();
    if (newComment.trim() && commenterName.trim()) {
      const comment = {
        id: Date.now(),
        text: newComment.trim(),
        author: commenterName.trim(),
        timestamp: new Date().toLocaleString("th-TH"),
        likes: 0,
      };
      onAddComment(itemId, comment);
      setNewComment("");
      setCommenterName("");
    }
  };

  if (!isOpen) return null;

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-content" onClick={(e) => e.stopPropagation()}>
        
        {/* Header */}
        <div className="modal-header">
          <h2>💬 คอมเมนต์</h2>
          <button className="close-btn" onClick={onClose}>✕</button>
        </div>

        {/* Comment list */}
        <div className="comments-section">
          {comments.length > 0 ? (
            <div className="comments-list">
              {comments.map((comment) => (
                <div key={comment.id} className="comment-item">
                  <div className="comment-header">
                    <span className="comment-author">👤 {comment.author}</span>
                    <span className="comment-time">{comment.timestamp}</span>
                  </div>
                  <p className="comment-text">{comment.text}</p>
                </div>
              ))}
            </div>
          ) : (
            <div className="no-comments">
              <p>😔 ยังไม่มีคอมเมนต์</p>
              <p>เป็นคนแรกที่แสดงความคิดเห็นกันเถอะ!</p>
            </div>
          )}
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="comment-form">
          <input
            type="text"
            placeholder="ชื่อของคุณ"
            value={commenterName}
            onChange={(e) => setCommenterName(e.target.value)}
            required
          />
          <textarea
            placeholder="แสดงความคิดเห็นของคุณ..."
            value={newComment}
            onChange={(e) => setNewComment(e.target.value)}
            rows="3"
            required
          />
          <button type="submit" className="submit-comment-btn">📝 โพสต์คอมเมนต์</button>
        </form>

        {/* Footer */}
        <div className="modal-footer">
          <button className="close-modal-btn" onClick={onClose}>✕ ปิด</button>
        </div>
      </div>
    </div>
  );
}

export default SimpleCommentModal;
