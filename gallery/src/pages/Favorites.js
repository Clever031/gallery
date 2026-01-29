import React, { useState, useEffect } from "react";
import { Link, useNavigate } from "react-router-dom";
import Sidebar from "../components/Sidebar";
import Card from "../components/Card";
import InstagramModal from "../components/InstagramModal";
import { favoritesAPI, artworkAPI } from "../services/api";
import { useAuth } from "../context/AuthContext";
import "./Favorites.css";

function Favorites() {
  const navigate = useNavigate();
  const { user, isAuthenticated } = useAuth(); // Destructure user
  const [favoriteItems, setFavoriteItems] = useState([]);
  const [likedArtworks, setLikedArtworks] = useState({}); // State for user likes
  const [likesData, setLikesData] = useState({});
  const [commentsData, setCommentsData] = useState({});
  const [showModal, setShowModal] = useState(false);
  const [selectedItem, setSelectedItem] = useState(null);
  const [loading, setLoading] = useState(true);

  // โหลดรายการโปรดจาก API
  useEffect(() => {
    if (!isAuthenticated) {
      navigate('/login');
      return;
    }
    loadFavorites();
  }, [isAuthenticated, navigate]);

  const loadFavorites = async () => {
    try {
      setLoading(true);
      const response = await favoritesAPI.getAll();
      if (response.success) {
        // แปลงข้อมูลจาก API
        const items = response.data
          .filter(fav => fav.artworkId) // กรองเฉพาะที่มี artwork
          .map(fav => {
            const artwork = fav.artworkId;
            return {
              id: artwork._id,
              _id: artwork._id,
              title: artwork.title,
              image: (artwork.imageUrl && (artwork.imageUrl.startsWith('http') || artwork.imageUrl.startsWith('data:')))
                ? artwork.imageUrl
                : (artwork.image && (artwork.image.startsWith('http') || artwork.image.startsWith('data:')))
                  ? artwork.image
                  : "🎨",
              price: artwork.price,
              category: artwork.category,
              price: artwork.price,
              category: artwork.category,
              artist: artwork.artist,
              artistId: artwork.artistId?._id || artwork.artistId, // Map artistId
              likes: artwork.likes?.length || 0,
              comments: artwork.comments?.length || 0,
              description: artwork.description,
              commentsData: artwork.comments || [],
              originalLikes: artwork.likes || []
            };
          });
        setFavoriteItems(items);

        // Initialize likedArtworks state based on loaded items
        if (user && user._id) {
          const initialLikedState = {};
          items.forEach(item => {
            if (item.originalLikes && item.originalLikes.includes(user._id)) {
              initialLikedState[item.id] = true;
            }
          });
          setLikedArtworks(prev => ({ ...prev, ...initialLikedState }));
        }

        // Initialize comments data
        const commentsObj = {};
        items.forEach(item => {
          if (item.commentsData && item.commentsData.length > 0) {
            commentsObj[item.title] = item.commentsData.map(c => ({
              id: c._id || Date.now(),
              author: c.username || 'Anonymous',
              text: c.comment || '',
              timestamp: c.createdAt || new Date().toISOString()
            }));
          }
        });
        setCommentsData(commentsObj);
      }
    } catch (error) {
      console.error('Error loading favorites:', error);
    } finally {
      setLoading(false);
    }
  };

  // Mock data removed

  // ฟังก์ชันจัดการไลค์
  const handleLike = async (itemIdentifier, isLiked) => {
    // หา itemId
    const item = favoriteItems.find(i => i.title === itemIdentifier || i.id === itemIdentifier || i._id === itemIdentifier);
    if (!item) return;
    const itemId = item._id || item.id;

    try {
      // Optimistic update
      setLikedArtworks(prev => ({
        ...prev,
        [itemId]: !prev[itemId]
      }));

      await artworkAPI.like(itemId);
    } catch (error) {
      console.error('Error liking artwork:', error);
      // Revert if error
      setLikedArtworks(prev => ({
        ...prev,
        [itemId]: !prev[itemId]
      }));
    }
  };

  // ฟังก์ชันจัดการคอมเมนต์
  const handleComment = async (itemIdentifier, comment) => {
    // หา itemId
    const item = favoriteItems.find(i => i.title === itemIdentifier || i.id === itemIdentifier || i._id === itemIdentifier);
    if (!item) return;
    const itemId = item._id || item.id;

    try {
      await artworkAPI.addComment(itemId, comment);

      // Update local comments data instead of full reload to prevent flicker
      setCommentsData(prev => ({
        ...prev,
        [item.title]: [...(prev[item.title] || []), {
          id: Date.now(),
          author: user?.username || 'You',
          text: comment,
          timestamp: new Date().toISOString()
        }]
      }));
    } catch (error) {
      console.error('Error adding comment:', error);
    }
  };

  // ฟังก์ชันเปิด modal
  const handleOpenModal = (itemData) => {
    // ใช้ข้อมูลจาก favoriteItems เพื่อให้ได้ base likes count ที่ถูกต้อง
    const fullItem = favoriteItems.find(i => i.id === itemData.id) || itemData;
    setSelectedItem(fullItem);
    setShowModal(true);
  };

  // ฟังก์ชันปิด modal
  const handleCloseModal = () => {
    setShowModal(false);
    setSelectedItem(null);
  };

  // ฟังก์ชันลบออกจากรายการโปรด
  const removeFromFavorites = async (itemId) => {
    try {
      await favoritesAPI.remove(itemId);
      // Reload favorites
      await loadFavorites();
    } catch (error) {
      console.error('Error removing favorite:', error);
      alert('เกิดข้อผิดพลาดในการลบรายการโปรด');
    }
  };

  return (
    <div className="favorites">
      <Sidebar
        onSelectCategory={() => { }}
        onGoHome={() => { }}
      />
      <div className="main-content">
        {/* Favorites Header */}
        <div className="favorites-header">
          <h1>⭐ รายการโปรด</h1>
          <p>ผลงานศิลปะที่คุณชื่นชอบและบันทึกไว้</p>
          <div className="favorites-subtitle">
            <span>📊 รวม {favoriteItems.length} รายการโปรด</span>
            {favoriteItems.length > 0 && (
              <span>💰 มูลค่ารวม {favoriteItems.reduce((sum, item) => sum + item.price, 0).toLocaleString()} บาท</span>
            )}
          </div>
        </div>

        {/* Favorites Stats */}
        <div className="favorites-stats">
          {favoriteItems.length > 0 ? (
            <span>แสดงผล {favoriteItems.length} รายการโปรด</span>
          ) : (
            <span>ยังไม่มีรายการโปรด</span>
          )}
        </div>

        {/* Favorites Grid */}
        <div className="gallery-grid">
          {loading ? (
            <div className="loading">
              <div className="loading-spinner">⏳</div>
              <p>กำลังโหลดข้อมูล...</p>
            </div>
          ) : favoriteItems.length > 0 ? (
            favoriteItems.map(item => (
              <div key={item.id} className="favorite-item">
                <Card
                  id={item.id} // Pass missing ID prop
                  title={item.title}
                  image={
                    (item.imageUrl && (item.imageUrl.startsWith('http') || item.imageUrl.startsWith('data:')))
                      ? item.imageUrl
                      : (item.image && (item.image.startsWith('http') || item.image.startsWith('data:')))
                        ? item.image
                        : "🎨"
                  }
                  price={item.price}
                  artist={item.artist}
                  likes={(() => {
                    const isLikedByUser = !!likedArtworks[item.id];
                    const originalLikes = item.originalLikes || [];
                    const isOriginallyLiked = user && originalLikes.includes(user._id);
                    let delta = 0;
                    if (isLikedByUser !== isOriginallyLiked) {
                      delta = isLikedByUser ? 1 : -1;
                    }
                    return item.likes + delta;
                  })()}
                  comments={item.comments}
                  category={item.category}
                  description={item.description}
                  onLike={handleLike}
                  isLiked={!!likedArtworks[item.id]}
                  onComment={handleComment}
                  onOpenModal={handleOpenModal}
                  commentsData={commentsData[item.title] || []}
                  isFavorite={true} // In Favorites page, all items are favorites
                  onToggleFavorite={() => removeFromFavorites(item._id || item.id)} // Use Star to remove
                  isOwner={user && (user._id === item.artistId || user._id?.toString() === item.artistId?.toString())}
                />
                {/* Remove separate button as Star now handles it */}
              </div>
            ))
          ) : (
            <div className="no-favorites">
              <h3>😔 ยังไม่มีรายการโปรด</h3>
              <p>เริ่มต้นด้วยการเพิ่มผลงานที่ชื่นชอบเข้าสู่รายการโปรด</p>
              <Link to="/" className="browse-btn">
                🔍 เรียกดูแกลลอรี่
              </Link>
            </div>
          )}
        </div>
      </div>

      {/* Instagram Modal */}
      {showModal && selectedItem && (
        <InstagramModal
          isOpen={showModal}
          onClose={handleCloseModal}
          comments={commentsData[selectedItem.title] || []}
          onAddComment={handleComment}
          onLike={handleLike}
          likesData={likesData}
          isLiked={!!likedArtworks[selectedItem.id]} // Pass updated like status
          itemId={selectedItem.title}
          itemData={selectedItem}
        />
      )}
    </div>
  );
}

export default Favorites;




