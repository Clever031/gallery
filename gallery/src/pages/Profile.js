import React, { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import Sidebar from '../components/Sidebar';
import Card from '../components/Card';
import Cart from '../components/Cart';
import InstagramModal from "../components/InstagramModal";
import { useAuth } from '../context/AuthContext';
import { artworkAPI, authAPI } from '../services/api';
import './Profile.css';

/**
 * หน้าโปรไฟล์ผู้ใช้ (User Profile Page)
 * แสดงข้อมูลส่วนตัว, ผลงานที่อัปโหลด, และการจัดการต่างๆ
 */
function Profile() {
    const { user, isAuthenticated, logout, updateUser } = useAuth();
    const navigate = useNavigate();
    const [userArtworks, setUserArtworks] = useState([]);
    const [loading, setLoading] = useState(true);
    const [showProfileMenu, setShowProfileMenu] = useState(false);
    const [cartItems, setCartItems] = useState([]);
    const [showCart, setShowCart] = useState(false);

    // Modal state for artwork details
    const [showModal, setShowModal] = useState(false);
    const [selectedItem, setSelectedItem] = useState(null);
    const [likesData, setLikesData] = useState({});
    const [commentsData, setCommentsData] = useState({});

    // Edit Profile state
    const [isEditingProfile, setIsEditingProfile] = useState(false);
    const [profileData, setProfileData] = useState({
        fullName: '',
        email: ''
        // username is usually not editable or handled carefully
    });

    useEffect(() => {
        if (!isAuthenticated) {
            navigate('/login');
            return;
        }
        loadUserArtworks();
        loadCart();

        if (user) {
            setProfileData({
                fullName: user.fullName || '',
                email: user.email || ''
            });
        }
    }, [isAuthenticated, user]);

    const loadCart = () => {
        const savedCart = localStorage.getItem('cartItems');
        if (savedCart) {
            setCartItems(JSON.parse(savedCart));
        }
    };

    /**
     * โหลดข้อมูลผลงานของผู้ใช้
     * ดึงข้อมูลจาก API และเตรียมข้อมูลสำหรับแสดงผล
     */
    const loadUserArtworks = async () => {
        if (!user?._id) return;

        try {
            setLoading(true);
            const response = await artworkAPI.getAll({ artistId: user._id });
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
                    artist: item.artist,
                    likes: item.likes?.length || 0,
                    comments: item.comments?.length || 0,
                    description: item.description,
                    commentsData: item.comments || [],
                    originalLikes: item.likes || []
                }));
                setUserArtworks(items);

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
            console.error('Error loading user artworks:', error);
        } finally {
            setLoading(false);
        }
    };

    // --- Profile Edit Handlers ---
    /**
     * ย่อขนาดรูปภาพก่อนอัปโหลด
     * @param {File} file - ไฟล์รูปภาพต้นฉบับ
     * @param {number} maxWidth - ความกว้างสูงสุด (default: 800)
     * @param {number} quality - คุณภาพ (default: 0.7)
     * @returns {Promise<string>} Base64 string ของรูปที่ย่อแล้ว
     */
    const compressImage = (file, maxWidth = 800, quality = 0.7) => {
        return new Promise((resolve) => {
            const reader = new FileReader();
            reader.onload = (e) => {
                const img = new Image();
                img.onload = () => {
                    const canvas = document.createElement('canvas');
                    let width = img.width;
                    let height = img.height;

                    if (width > maxWidth) {
                        height = (height * maxWidth) / width;
                        width = maxWidth;
                    }

                    canvas.width = width;
                    canvas.height = height;

                    const ctx = canvas.getContext('2d');
                    ctx.drawImage(img, 0, 0, width, height);

                    resolve(canvas.toDataURL('image/jpeg', quality));
                };
                img.src = e.target.result;
            };
            reader.readAsDataURL(file);
        });
    };

    const handleEditProfile = () => {
        setProfileData({
            fullName: user.fullName || '',
            email: user.email || '',
            avatar: user.avatar || ''
        });
        setIsEditingProfile(true);
    };

    const handleCancelEditProfile = () => {
        setIsEditingProfile(false);
    };

    const handleAvatarChange = async (e) => {
        const file = e.target.files[0];
        if (file) {
            try {
                const compressed = await compressImage(file);
                setProfileData(prev => ({ ...prev, avatar: compressed }));
            } catch (error) {
                console.error("Error processing image", error);
                alert("เกิดข้อผิดพลาดในการประมวลผลรูปภาพ");
            }
        }
    };

    const handleSaveProfile = async (e) => {
        e.preventDefault();
        try {
            const response = await authAPI.updateProfile(profileData);
            if (response.success) {
                // Update local user state immediately
                if (response.data && response.data.avatar) {
                    // Ensure avatar is fresh in the returned data or mix it in if backend didn't return (it usually does though)
                }
                updateUser(response.data);

                alert('อัปเดตข้อมูลสำเร็จ');
                setIsEditingProfile(false);
                // No need to reload, context update will reflect changes
            } else {
                alert('ไม่สามารถอัปเดตข้อมูลได้: ' + response.message);
            }
        } catch (error) {
            console.error('Update profile error:', error);
            alert('เกิดข้อผิดพลาดในการอัปเดตข้อมูล');
        }
    };

    const handleProfileInputChange = (e) => {
        const { name, value } = e.target;
        setProfileData(prev => ({ ...prev, [name]: value }));
    };


    // --- Artwork Actions ---
    const handleDeleteArtwork = async (id) => {
        if (window.confirm('คุณแน่ใจหรือไม่ที่จะลบผลงานนี้?')) {
            try {
                await artworkAPI.delete(id);
                loadUserArtworks(); // Reload list
            } catch (error) {
                console.error('Error deleting artwork:', error);
                alert('เกิดข้อผิดพลาดในการลบผลงาน');
            }
        }
    };

    const handleEditArtwork = (item) => {
        navigate('/upload', { state: { artwork: item, isEditing: true } });
    };

    // --- Modal & Interaction Handlers (Similar to Home.js) ---
    const handleOpenModal = (itemData) => {
        const fullItem = userArtworks.find(i => i.id === itemData.id) || itemData;
        setSelectedItem(fullItem);
        setShowModal(true);
    };

    const handleCloseModal = () => {
        setShowModal(false);
        setSelectedItem(null);
    };

    const handleLike = async (itemIdentifier, isLiked) => {
        const item = userArtworks.find(i => i.title === itemIdentifier || i.id === itemIdentifier || i._id === itemIdentifier);
        if (!item) return;

        try {
            await artworkAPI.like(item.id);
            // Reload to update stats
            loadUserArtworks();
        } catch (error) {
            console.error('Error liking artwork:', error);
        }
    };

    const handleComment = async (itemIdentifier, comment) => {
        // Find item
        const item = userArtworks.find(i => i.title === itemIdentifier || i.id === itemIdentifier || i._id === itemIdentifier);
        if (!item) return;

        try {
            await artworkAPI.addComment(item.id, comment);
            loadUserArtworks(); // Reload to get comments
        } catch (error) {
            console.error('Error commenting:', error);
        }
    };


    const handleUpdateQuantity = (itemId, newQuantity) => {
        setCartItems(prev => {
            const updated = prev.map(item =>
                item.id === itemId ? { ...item, quantity: newQuantity } : item
            );
            localStorage.setItem('cartItems', JSON.stringify(updated));
            return updated;
        });
    };

    const handleRemoveItem = (itemId) => {
        setCartItems(prev => {
            const updated = prev.filter(item => item.id !== itemId);
            localStorage.setItem('cartItems', JSON.stringify(updated));
            return updated;
        });
    };

    const handleClearCart = () => {
        setCartItems([]);
        localStorage.setItem('cartItems', JSON.stringify([]));
    };

    // Close profile menu on click outside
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

    if (!user) return null;

    return (
        <div className="profile-page">
            <Sidebar />

            {/* Navbar Container - Copied from Home.js for consistency */}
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
                                onClick={() => setShowCart(true)}
                                title="ตะกร้าสินค้า"
                            >
                                🛒
                                {cartItems.length > 0 && (
                                    <span className="cart-badge">{cartItems.reduce((sum, item) => sum + item.quantity, 0)}</span>
                                )}
                            </button>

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
                        </div>
                    </div>
                </div>
            </div>

            <div className="profile-main">
                <div className="profile-header">
                    <div className="profile-avatar">
                        {user.avatar ? (
                            <img src={user.avatar} alt={user.username} />
                        ) : (
                            <div className="profile-avatar-placeholder">
                                {(user.username?.[0] || user.fullName?.[0] || 'U').toUpperCase()}
                            </div>
                        )}
                    </div>
                    <div className="profile-info">
                        {!isEditingProfile ? (
                            <>
                                <h1>{user.fullName || user.username}</h1>
                                <div className="profile-email">
                                    ✉️ {user.email}
                                </div>
                                <button className="edit-profile-btn" onClick={handleEditProfile}>
                                    ✏️ แก้ไขโปรไฟล์
                                </button>
                            </>
                        ) : (
                            <form onSubmit={handleSaveProfile} className="edit-profile-form">
                                <div className="form-group" style={{ textAlign: 'center', marginBottom: '1.5rem' }}>
                                    <div className="profile-avatar-edit">
                                        {profileData.avatar ? (
                                            <img
                                                src={profileData.avatar}
                                                alt="Profile Preview"
                                                style={{ width: '100px', height: '100px', borderRadius: '50%', objectFit: 'cover', marginBottom: '10px' }}
                                            />
                                        ) : (
                                            <div style={{ width: '100px', height: '100px', borderRadius: '50%', background: '#eee', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 10px', fontSize: '2rem' }}>
                                                👤
                                            </div>
                                        )}
                                        <div className="upload-btn-wrapper">
                                            <label htmlFor="avatar-upload" className="edit-profile-btn" style={{ fontSize: '0.8rem', padding: '0.3rem 0.8rem' }}>
                                                📷 เปลี่ยนรูปโปรไฟล์
                                            </label>
                                            <input
                                                id="avatar-upload"
                                                type="file"
                                                accept="image/*"
                                                onChange={handleAvatarChange}
                                                style={{ display: 'none' }}
                                            />
                                        </div>
                                    </div>
                                </div>
                                <div className="form-group">
                                    <label>ชื่อ-นามสกุล:</label>
                                    <input
                                        type="text"
                                        name="fullName"
                                        value={profileData.fullName}
                                        onChange={handleProfileInputChange}
                                        required
                                    />
                                </div>
                                <div className="form-group">
                                    <label>อีเมล:</label>
                                    <input
                                        type="email"
                                        name="email"
                                        value={profileData.email}
                                        onChange={handleProfileInputChange}
                                        required
                                    />
                                </div>
                                <div className="button-group">
                                    <button type="submit" className="save-btn">บันทึก</button>
                                    <button type="button" className="cancel-btn" onClick={handleCancelEditProfile}>ยกเลิก</button>
                                </div>
                            </form>
                        )}
                        <div className="profile-stats">
                            <div className="stat-item">
                                <span className="stat-value">{userArtworks.length}</span>
                                <span className="stat-label">ผลงาน</span>
                            </div>
                        </div>
                    </div>
                </div>

                <div className="profile-content">
                    <h2>🖼️ ผลงานของฉัน</h2>
                    {loading ? (
                        <p>กำลังโหลด...</p>
                    ) : userArtworks.length > 0 ? (
                        <div className="gallery-grid" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(250px, 1fr))', gap: '2rem' }}>
                            {userArtworks.map(item => (
                                <Card
                                    key={item.id}
                                    {...item}
                                    isOwner={true}
                                    onEdit={() => handleEditArtwork(item)}
                                    onDelete={() => handleDeleteArtwork(item.id)}
                                    onOpenModal={handleOpenModal}
                                    // Pass dummy handlers for compatibility if needed
                                    onLike={handleLike}
                                    onComment={handleComment}
                                />
                            ))}
                        </div>
                    ) : (
                        <div className="no-artworks">
                            <p>คุณยังไม่มีผลงานที่อัปโหลด</p>
                            <button className="back-btn" onClick={() => navigate('/upload')}>
                                🚀 อัปโหลดผลงานแรกของคุณ
                            </button>
                        </div>
                    )}
                </div>
            </div>

            <Cart
                isOpen={showCart}
                onClose={() => setShowCart(false)}
                cartItems={cartItems}
                onUpdateQuantity={handleUpdateQuantity}
                onRemoveItem={handleRemoveItem}
                onClearCart={handleClearCart}
            />

            {showModal && selectedItem && (
                <InstagramModal
                    isOpen={showModal}
                    onClose={handleCloseModal}
                    comments={commentsData[selectedItem.title] || []}
                    onAddComment={handleComment}
                    onLike={handleLike}
                    likesData={likesData}
                    // For owner, isLiked might not be relevant or always false/true depending on requirement
                    // Passing false for now or implementing check if owner liked own post (possible)
                    isLiked={false}
                    itemId={selectedItem.title}
                    itemData={selectedItem}
                />
            )}
        </div>
    );
}

export default Profile;
