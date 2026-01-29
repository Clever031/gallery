import React, { useState, useEffect } from "react";
import { Link, useNavigate } from "react-router-dom";
import Sidebar from "../components/Sidebar";
import Card from "../components/Card";
import InstagramModal from "../components/InstagramModal";
import Cart from "../components/Cart";
import { artworkAPI, favoritesAPI, walletAPI } from "../services/api"; // Import favoritesAPI
import { useAuth } from "../context/AuthContext";
import "./Home.css";

function Home() {
  const navigate = useNavigate();
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("all");
  const [sortBy, setSortBy] = useState("newest");
  const [viewMode, setViewMode] = useState("grid"); // grid, masonry, list
  const [likedArtworks, setLikedArtworks] = useState({});
  const [favoriteArtworks, setFavoriteArtworks] = useState({}); // New state for favorites
  const [likesData, setLikesData] = useState({});
  const [commentsData, setCommentsData] = useState({});
  const [showModal, setShowModal] = useState(false);
  const [selectedItem, setSelectedItem] = useState(null);
  const [cartItems, setCartItems] = useState(() => {
    const savedCart = localStorage.getItem('cartItems');
    return savedCart ? JSON.parse(savedCart) : [];
  });
  const [showCart, setShowCart] = useState(false);
  const [galleryItems, setGalleryItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const { user, isAuthenticated, logout, updateUser } = useAuth();
  const [showProfileMenu, setShowProfileMenu] = useState(false);

  // โหลดข้อมูลผลงานจาก API
  useEffect(() => {
    loadArtworks();
  }, [selectedCategory, sortBy, searchTerm, user]); // Add user to dependency

  // Load favorites if authenticated
  useEffect(() => {
    if (isAuthenticated) {
      loadFavorites();
    } else {
      setFavoriteArtworks({});
    }
  }, [isAuthenticated]);

  const loadFavorites = async () => {
    try {
      const response = await favoritesAPI.getAll();
      if (response.success) {
        const favMap = {};
        response.data.forEach(fav => {
          if (fav.artworkId) {
            favMap[fav.artworkId._id] = true;
          }
        });
        setFavoriteArtworks(favMap);
      }
    } catch (error) {
      console.error('Error loading favorites:', error);
    }
  };

  const loadArtworks = async () => {
    try {
      setLoading(true);
      const params = {
        category: selectedCategory !== 'all' ? selectedCategory : undefined,
        search: searchTerm || undefined,
        sortBy: sortBy,
        limit: 100
      };
      const response = await artworkAPI.getAll(params);
      if (response.success) {
        // แปลงข้อมูลจาก API ให้ตรงกับ format ที่ใช้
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
          artist: item.artist,
          artistId: item.artistId?._id || item.artistId, // Safely handle populated object
          likes: item.likes?.length || 0,
          comments: item.comments?.length || 0,
          description: item.description,
          commentsData: item.comments || [],
          originalLikes: item.likes || [], // Keep original likes array for checking
          isSold: item.isSold || false // NEW: Parse isSold
        }));
        setGalleryItems(items);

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

        // โหลด comments data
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
      console.error('Error loading artworks:', error);
    } finally {
      setLoading(false);
    }
  };

  // ... (mockGalleryItems can be kept or removed, keeping for now but it's unused) ...

  // กรองและเรียงลำดับข้อมูล
  const sortedItems = [...galleryItems].sort((a, b) => {
    switch (sortBy) {
      case "price-low":
        return a.price - b.price;
      case "price-high":
        return b.price - a.price;
      case "likes":
        const getLikesCount = (item) => {
          const isLikedByUser = !!likedArtworks[item.id];
          const originalLikes = item.originalLikes || [];
          const isOriginallyLiked = user && originalLikes.includes(user._id);
          let delta = 0;
          if (isLikedByUser !== isOriginallyLiked) {
            delta = isLikedByUser ? 1 : -1;
          }
          return item.likes + delta;
        };
        return getLikesCount(b) - getLikesCount(a);
      case "oldest":
        return 0;
      default:
        return 0;
    }
  });

  // ฟังก์ชันจัดการรายการโปรด
  const handleToggleFavorite = async (itemId) => {
    if (!isAuthenticated) {
      alert('กรุณาเข้าสู่ระบบเพื่อใช้งานฟีเจอร์นี้');
      return;
    }

    const isFav = favoriteArtworks[itemId];

    // Optimistic Update
    setFavoriteArtworks(prev => ({ ...prev, [itemId]: !isFav }));

    try {
      if (isFav) {
        await favoritesAPI.remove(itemId);
      } else {
        await favoritesAPI.add(itemId);
      }
    } catch (error) {
      console.error('Error toggling favorite:', error);
      // Revert on error
      setFavoriteArtworks(prev => ({ ...prev, [itemId]: isFav }));
      alert('เกิดข้อผิดพลาดในการจัดการรายการโปรด');
    }
  };

  // ฟังก์ชันจัดการไลค์ (รองรับทั้ง title และ id)
  const handleLike = async (itemIdentifier, isLiked) => {
    if (!isAuthenticated) {
      alert('กรุณาเข้าสู่ระบบเพื่อใช้งานฟีเจอร์นี้');
      return;
    }

    // หา itemId จาก itemIdentifier (อาจเป็น title หรือ id)
    const item = galleryItems.find(i => i.title === itemIdentifier || i.id === itemIdentifier || i._id === itemIdentifier);
    if (!item) {
      console.error('Item not found:', itemIdentifier);
      return;
    }

    const itemId = item._id || item.id;

    try {
      // Optimistic update
      setLikedArtworks(prev => ({
        ...prev,
        [itemId]: !prev[itemId]
      }));

      // Update count locally
      await artworkAPI.like(itemId);

    } catch (error) {
      console.error('Error liking artwork:', error);
      alert('เกิดข้อผิดพลาดในการไลค์ผลงาน');
      // Revert if error
      setLikedArtworks(prev => ({
        ...prev,
        [itemId]: !prev[itemId]
      }));
    }
  };

  // ฟังก์ชันจัดการคอมเมนต์ (รองรับทั้ง title และ id)
  const handleComment = async (itemIdentifier, comment) => {
    if (!isAuthenticated) {
      alert('กรุณาเข้าสู่ระบบเพื่อใช้งานฟีเจอร์นี้');
      return;
    }

    // หา itemId จาก itemIdentifier
    const item = galleryItems.find(i => i.title === itemIdentifier || i.id === itemIdentifier || i._id === itemIdentifier);
    if (!item) {
      console.error('Item not found:', itemIdentifier);
      return;
    }

    const itemId = item._id || item.id;

    try {
      await artworkAPI.addComment(itemId, comment);
      // Reload artworks to get updated comments
      await loadArtworks();
    } catch (error) {
      console.error('Error adding comment:', error);
      alert('เกิดข้อผิดพลาดในการเพิ่มความคิดเห็น');
    }
  };

  // ฟังก์ชันเปิด modal
  const handleOpenModal = (itemData) => {
    // ใช้ข้อมูลจาก galleryItems เพื่อให้ได้ base likes count ที่ถูกต้อง
    // Card ส่งค่า likes ที่คำนวณแล้วมา ถ้าใช้ต่อจะทำให้บวกซ้ำใน Modal
    const fullItem = galleryItems.find(i => i.id === itemData.id) || itemData;
    setSelectedItem(fullItem);
    setShowModal(true);
  };

  // ฟังก์ชันปิด modal
  const handleCloseModal = () => {
    setShowModal(false);
    setSelectedItem(null);
  };

  // ฟังก์ชันจัดการตะกร้าสินค้า
  const handleAddToCart = (item) => {
    setCartItems(prev => {
      const existingItem = prev.find(cartItem => cartItem.id === item.id);
      if (existingItem) {
        return prev.map(cartItem =>
          cartItem.id === item.id
            ? { ...cartItem, quantity: cartItem.quantity + 1 }
            : cartItem
        );
      } else {
        return [...prev, { ...item, quantity: 1 }];
      }
    });
  };

  const handleUpdateQuantity = (itemId, newQuantity) => {
    setCartItems(prev =>
      prev.map(item =>
        item.id === itemId ? { ...item, quantity: newQuantity } : item
      )
    );
  };

  const handleRemoveItem = (itemId) => {
    setCartItems(prev => prev.filter(item => item.id !== itemId));
  };

  const handleClearCart = () => {
    setCartItems([]);
  };

  const handleOpenCart = () => {
    setShowCart(true);
  };

  const handleCloseCart = () => {
    setShowCart(false);
  };

  // บันทึกตะกร้าลง localStorage
  React.useEffect(() => {
    localStorage.setItem('cartItems', JSON.stringify(cartItems));
  }, [cartItems]);

  // Handle Coin Purchase
  // Handle Coin Purchase (Redirect to Checkout)
  const handleBuyWithCoins = (item) => {
    if (!isAuthenticated) {
      alert('กรุณาเข้าสู่ระบบก่อนซื้อสินค้า');
      navigate('/login');
      return;
    }

    // Add item to cart (logic similar to handleAddToCart but ensures navigation)
    const savedCart = localStorage.getItem('cartItems');
    let currentCart = savedCart ? JSON.parse(savedCart) : [];

    const existingItem = currentCart.find(cartItem => cartItem.id === item.id);
    if (existingItem) {
      currentCart = currentCart.map(cartItem =>
        cartItem.id === item.id
          ? { ...cartItem, quantity: cartItem.quantity + 1 }
          : cartItem
      );
    } else {
      currentCart.push({ ...item, quantity: 1 });
    }

    // Save to localStorage immediately
    localStorage.setItem('cartItems', JSON.stringify(currentCart));

    // Update local state to reflect changes (optional but good practice)
    setCartItems(currentCart);

    // Navigate to Checkout
    navigate('/checkout');
  };


  // ปิด profile menu เมื่อคลิกข้างนอก
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (showProfileMenu && !event.target.closest('.profile-menu-container')) {
        setShowProfileMenu(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [showProfileMenu]);

  return (
    <div className="home">
      <Sidebar
        onSelectCategory={(cat) => setSelectedCategory(cat)}
        onGoHome={() => { setSelectedCategory('all'); setSearchTerm(''); }}
        onSelectFeature={(feature) => {
          // Feature selection is handled by routing in App.js
          console.log('Selected feature:', feature);
        }}
      />
      <div className="navbar-container">
        <div className="navbar-placeholder">
          <div className="navbar-content">
            <div className="navbar-left">
              <div className="navbar-brand">
                <span className="brand-icon">🎨</span>
                <span className="brand-text">ศิลป์ Space Gallery</span>
              </div>
            </div>
            <div className="navbar-right">
              <button
                className="cart-btn"
                onClick={handleOpenCart}
                title="ตะกร้าสินค้า"
              >
                🛒
                {cartItems.length > 0 && (
                  <span className="cart-badge">{cartItems.reduce((sum, item) => sum + item.quantity, 0)}</span>
                )}
              </button>

              {isAuthenticated && (
                <div className="coin-display" style={{ marginRight: '1rem', display: 'flex', alignItems: 'center', gap: '0.5rem', background: '#f8f9fa', padding: '0.5rem 1rem', borderRadius: '20px' }}>
                  <span>🪙 {user?.coins || 0}</span>
                  <Link to="/topup" style={{ textDecoration: 'none', color: '#007bff', fontSize: '0.9rem', fontWeight: 'bold' }}>+</Link>
                </div>
              )}

              {isAuthenticated ? (
                <div className="profile-menu-container">
                  <button
                    className="profile-icon-btn"
                    onClick={() => setShowProfileMenu(!showProfileMenu)}
                    title="โปรไฟล์"
                  >
                    {user?.avatar ? (
                      <img
                        src={user.avatar}
                        alt="Profile"
                        className="profile-avatar-img"
                      />
                    ) : (
                      <div className="profile-avatar-initial">
                        {(user?.username?.[0] || user?.fullName?.[0] || 'U').toUpperCase()}
                      </div>
                    )}
                    <span className="profile-text">โปรไฟล์</span>
                  </button>
                  {showProfileMenu && (
                    <div className="profile-dropdown">
                      <div className="profile-info">
                        <div className="profile-name">👤 {user?.username || user?.fullName || 'ผู้ใช้'}</div>
                        <div className="profile-email">{user?.email || ''}</div>
                      </div>
                      <div className="profile-divider"></div>
                      <button
                        className="profile-menu-item"
                        onClick={() => navigate('/profile')}
                      >
                        👤 โปรไฟล์ของฉัน
                      </button>
                      <div className="profile-divider"></div>
                      <button
                        className="profile-menu-item"
                        onClick={() => {
                          logout();
                          setShowProfileMenu(false);
                        }}
                      >
                        🚪 ออกจากระบบ
                      </button>
                    </div>
                  )}
                </div>
              ) : (
                <>
                  <Link to="/login" className="auth-btn login-btn">
                    🔑 เข้าสู่ระบบ
                  </Link>
                  <Link to="/signup" className="auth-btn signup-btn">
                    📝 สมัครสมาชิก
                  </Link>
                </>
              )}
            </div>
          </div>
        </div>
      </div>
      <div className="main-content">
        {/* Gallery Header */}
        <div className="gallery-header">
          <h1>🎨 ศิลป์ Space Gallery</h1>
          <p>ค้นพบผลงานศิลปะที่สวยงามจากศิลปินทั่วโลก</p>
          <div className="gallery-subtitle">
            <span>📊 รวม {galleryItems.length} ผลงาน</span>
            <span>👥 ศิลปิน {new Set(galleryItems.map(item => item.artist)).size} คน</span>
          </div>
        </div>
        <div className="controls-row">
          <div className="filter-section">
            <select
              value={selectedCategory}
              onChange={(e) => setSelectedCategory(e.target.value)}
              className="category-filter"
            >
              <option value="all">📂 ทั้งหมด</option>
              <option value="painting">🎨 ภาพวาด</option>
              <option value="photography">📷 ภาพถ่าย</option>
              <option value="ai">🤖 อาตทอย</option>
              <option value="digital">💻 ศิลปะดิจิทัล</option>
            </select>

            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
              className="sort-filter"
            >
              <option value="newest">🕒 ล่าสุด</option>
              <option value="oldest">🕒 เก่าสุด</option>
              <option value="price-low">💰 ราคาต่ำ-สูง</option>
              <option value="price-high">💰 ราคาสูง-ต่ำ</option>
              <option value="likes">❤️ ยอดนิยม</option>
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
        {/* Gallery Controls */}
        <div className="gallery-controls">
          <div className="search-section">
            <input
              type="text"
              placeholder="🔍 ค้นหาผลงาน, ศิลปิน หรือคำอธิบาย..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="search-input"
            />
          </div>


        </div>

        {/* Gallery Stats */}
        <div className="gallery-stats">
          <span>แสดงผล {sortedItems.length} รายการ</span>
          {selectedCategory !== "all" && (
            <span className="category-badge">
              {selectedCategory === "painting" && "🎨 ภาพวาด"}
              {selectedCategory === "photography" && "📷 ภาพถ่าย"}
              {selectedCategory === "ai" && "🤖 อาตทอย"}
              {selectedCategory === "digital" && "💻 ศิลปะดิจิทัล"}
            </span>
          )}
          {searchTerm && (
            <span className="search-badge">
              🔍 "{searchTerm}"
            </span>
          )}
        </div>

        {/* Gallery Grid */}
        <div className={`gallery-grid ${viewMode}`}>
          {loading ? (
            <div className="loading">
              <div className="loading-spinner">⏳</div>
              <p>กำลังโหลดข้อมูล...</p>
            </div>
          ) : sortedItems.length > 0 ? (
            sortedItems.map(item => (
              <Card
                key={item.id}
                id={item.id}
                title={item.title}
                image={item.image}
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
                isLiked={!!likedArtworks[item.id]} // Pass updated like status
                onComment={handleComment}
                onOpenModal={handleOpenModal}
                onAddToCart={handleAddToCart}
                onBuyWithCoins={() => handleBuyWithCoins(item)} // Pass handler
                commentsData={commentsData[item.title] || []}
                isFavorite={!!favoriteArtworks[item.id]} // Pass favorite status
                onToggleFavorite={() => handleToggleFavorite(item.id)} // Pass handler
                isOwner={(() => {
                  const isOwner = user && (user._id === item.artistId || user._id?.toString() === item.artistId?.toString());
                  if (item.title === 'babana king') {
                    console.log('Debug Owner:', {
                      title: item.title,
                      user_id: user?._id,
                      artistId: item.artistId,
                      isOwner,
                      match: user?._id === item.artistId
                    });
                  }
                  return isOwner;
                })()} // Pass owner status
                isSold={item.isSold} // Pass isSold prop to Card
              />
            ))
          ) : (
            <div className="no-results">
              <h3>😔 ไม่พบผลงานที่ค้นหา</h3>
              <p>ลองเปลี่ยนคำค้นหาหรือหมวดหมู่ดูครับ</p>
              <button
                className="reset-btn"
                onClick={() => {
                  setSearchTerm("");
                  setSelectedCategory("all");
                }}
              >
                🔄 รีเซ็ตการค้นหา
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Instagram Modal */}
      {
        showModal && selectedItem && (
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
        )
      }

      {/* Cart Modal */}
      <Cart
        isOpen={showCart}
        onClose={handleCloseCart}
        cartItems={cartItems}
        onUpdateQuantity={handleUpdateQuantity}
        onRemoveItem={handleRemoveItem}
        onClearCart={handleClearCart}
      />
    </div >
  );
}

export default Home;
