import React, { useState, useEffect } from "react";
import Sidebar from "../components/Sidebar";
import Card from "../components/Card";
import InstagramModal from "../components/InstagramModal";
import { artworkAPI } from "../services/api";
import { useAuth } from "../context/AuthContext";
import "./Popular.css";

function Popular() {
  const [sortBy, setSortBy] = useState("likes"); // likes, comments, price, views
  const [viewMode, setViewMode] = useState("grid"); // grid, masonry, list
  const [galleryItems, setGalleryItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [likesData, setLikesData] = useState({});
  const [commentsData, setCommentsData] = useState({});
  const [showModal, setShowModal] = useState(false);
  const [selectedItem, setSelectedItem] = useState(null);
  const { user } = useAuth();

  useEffect(() => {
    loadArtworks();
  }, []);

  const loadArtworks = async () => {
    try {
      setLoading(true);
      const response = await artworkAPI.getAll({ limit: 100 });
      if (response.success) {
        const items = response.data.map(item => ({
          id: item._id,
          _id: item._id,
          title: item.title,
          image: (item.imageUrl && (item.imageUrl.startsWith('http') || item.imageUrl.startsWith('data:')))
            ? item.imageUrl
            : (item.image && (item.image.startsWith('http') || item.image.startsWith('data:')))
              ? item.image
              : "🎨",
          price: item.price,
          category: item.category,
          artist: item.artistId?.username || item.artistId?.fullName || item.artist || "Unknown",
          likes: item.likes?.length || 0,
          comments: item.comments?.length || 0,
          views: item.viewCount || 0,
          description: item.description,
          commentsData: item.comments || [],
          originalLikes: item.likes || []
        }));
        setGalleryItems(items);

        // Initialize comments
        const commentsObj = {};
        items.forEach(item => {
          if (item.commentsData && item.commentsData.length > 0) {
            commentsObj[item.title] = item.commentsData.map(c => c.comment || c);
          }
        });
        setCommentsData(commentsObj);
      }
    } catch (error) {
      console.error('Error loading artworks:', error);
    } finally {
      setLoading(false);
    }
  };

  const sortedItems = [...galleryItems].sort((a, b) => {
    switch (sortBy) {
      case "likes":
        return b.likes - a.likes;
      case "comments":
        return b.comments - a.comments;
      case "price":
        return b.price - a.price;
      case "views":
        return b.views - a.views;
      default:
        return b.likes - a.likes;
    }
  });

  const handleLike = async (itemIdentifier, isLiked) => {
    const item = galleryItems.find(i => i.title === itemIdentifier || i.id === itemIdentifier || i._id === itemIdentifier);
    if (!item) return;
    const itemId = item._id || item.id;

    try {
      await artworkAPI.like(itemId);
      loadArtworks();
    } catch (error) {
      console.error('Error liking:', error);
    }
  };

  const handleComment = async (itemIdentifier, comment) => {
    const item = galleryItems.find(i => i.title === itemIdentifier || i.id === itemIdentifier || i._id === itemIdentifier);
    if (!item) return;
    const itemId = item._id || item.id;

    try {
      await artworkAPI.addComment(itemId, comment);
      loadArtworks();
    } catch (error) {
      console.error('Error adding comment:', error);
    }
  };

  const handleOpenModal = (itemData) => {
    const fullItem = galleryItems.find(i => i.id === itemData.id) || itemData;
    setSelectedItem(fullItem);
    setShowModal(true);
  };

  const handleCloseModal = () => {
    setShowModal(false);
    setSelectedItem(null);
  };

  const getSortLabel = (sortType) => {
    const labels = {
      likes: "❤️ ยอดไลค์",
      comments: "💬 คอมเมนต์",
      price: "💰 ราคา",
      views: "👁️ ยอดดู"
    };
    return labels[sortType] || sortType;
  };

  return (
    <div className="popular">
      <Sidebar
        onSelectCategory={() => { }}
        onGoHome={() => { }}
      />
      <div className="main-content">
        <div className="popular-header">
          <h1>🏆 ยอดนิยม</h1>
          <p>ผลงานศิลปะที่ได้รับความนิยมสูงสุดในแกลลอรี่</p>
          <div className="popular-subtitle">
            <span>📊 รวม {galleryItems.length} ผลงาน</span>
            <span>🔥 เรียงตาม {getSortLabel(sortBy)}</span>
          </div>
        </div>

        <div className="popular-controls">
          <div className="sort-section">
            <label>เรียงตาม:</label>
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
              className="sort-select"
            >
              <option value="likes">❤️ ยอดไลค์</option>
              <option value="comments">💬 คอมเมนต์</option>
              <option value="views">👁️ ยอดดู</option>
              <option value="price">💰 ราคา</option>
            </select>
          </div>

          <div className="view-controls">
            <button
              className={`view-btn ${viewMode === 'grid' ? 'active' : ''}`}
              onClick={() => setViewMode('grid')}
            >
              🔲 Grid
            </button>
            <button
              className={`view-btn ${viewMode === 'masonry' ? 'active' : ''}`}
              onClick={() => setViewMode('masonry')}
            >
              🧱 Masonry
            </button>
            <button
              className={`view-btn ${viewMode === 'list' ? 'active' : ''}`}
              onClick={() => setViewMode('list')}
            >
              📋 List
            </button>
          </div>
        </div>

        {loading ? (
          <div className="loading">
            <div className="loading-spinner">⏳</div>
            <p>กำลังโหลดข้อมูล...</p>
          </div>
        ) : (
          <>
            <div className="top-items">
              <h2>🥇 ผลงานอันดับต้นๆ</h2>
              <div className="top-3">
                {sortedItems.slice(0, 3).map((item, index) => (
                  <div key={item.id} className={`top-item rank-${index + 1}`}>
                    <div className="rank-badge">
                      {index === 0 ? "🥇" : index === 1 ? "🥈" : "🥉"}
                    </div>
                    <div className="top-item-content">
                      <div className="top-item-image">
                        {((item.image && item.image.startsWith('http')) || (item.image && item.image.startsWith('data:'))) ? (
                          <img src={item.image} alt={item.title} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                        ) : (
                          item.image
                        )}
                      </div>
                      <div className="top-item-info">
                        <h3>{item.title}</h3>
                        <p>โดย {item.artist}</p>
                        <div className="top-item-stats">
                          <span>❤️ {item.likes}</span>
                          <span>💬 {item.comments}</span>
                          <span>👁️ {item.views}</span>
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="popular-stats">
              <span>แสดงผล {sortedItems.length} รายการ</span>
              <span className="sort-badge">
                🔥 เรียงตาม {getSortLabel(sortBy)}
              </span>
            </div>

            <div className={`gallery-grid ${viewMode}`}>
              {sortedItems.map((item, index) => (
                <div key={item.id} className="popular-item">
                  <div className="popular-rank">#{index + 1}</div>
                  <Card
                    id={item.id}
                    title={item.title}
                    image={item.image}
                    price={item.price}
                    artist={item.artist}
                    likes={item.likes}
                    comments={item.comments}
                    category={item.category}
                    description={item.description}
                    onLike={handleLike}
                    onComment={handleComment}
                    onOpenModal={handleOpenModal}
                    commentsData={commentsData[item.title] || []}
                    isLiked={item.originalLikes && user && item.originalLikes.includes(user._id)}
                    extraData={{
                      views: item.views,
                      rank: index + 1
                    }}
                  />
                </div>
              ))}
            </div>
          </>
        )}
      </div>

      {showModal && selectedItem && (
        <InstagramModal
          isOpen={showModal}
          onClose={handleCloseModal}
          comments={commentsData[selectedItem.title] || []}
          onAddComment={handleComment}
          onLike={handleLike}
          likesData={likesData}
          isLiked={selectedItem.originalLikes && user && selectedItem.originalLikes.includes(user._id)}
          itemId={selectedItem.title}
          itemData={selectedItem}
        />
      )}
    </div>
  );
}

export default Popular;
