import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { ordersAPI, authAPI } from "../services/api";
import { useAuth } from "../context/AuthContext";
import "./Checkout.css";

function Checkout() {
  const navigate = useNavigate();
  const { user, loading, updateUser } = useAuth();

  const [cartItems, setCartItems] = useState([]);
  const [customerInfo, setCustomerInfo] = useState({
    name: "",
    email: "",
    phone: "",
    address: "",
    city: "",
    postalCode: ""
  });
  const [paymentMethod, setPaymentMethod] = useState("coins");
  const [orderNotes, setOrderNotes] = useState("");
  const [isProcessing, setIsProcessing] = useState(false);

  // Load latest user data to ensure coin balance is up-to-date
  useEffect(() => {
    const fetchUserData = async () => {
      try {
        const userData = await authAPI.getMe();
        if (userData && userData.data) {
          updateUser(userData.data);
        }
      } catch (err) {
        console.error('Failed to refresh user data:', err);
      }
    };
    fetchUserData();
  }, []); // Run once on mount

  useEffect(() => {
    if (loading) return;
    if (!user) {
      navigate('/login');
      return;
    }

    // โหลดสินค้าในตะกร้าจาก localStorage
    const savedCart = localStorage.getItem('cartItems');
    if (savedCart) {
      setCartItems(JSON.parse(savedCart));
      // Pre-fill user data if available
      setCustomerInfo(prev => ({
        ...prev,
        name: prev.name || user.fullName || '',
        email: prev.email || user.email || ''
      }));
    } else {
      // ถ้าไม่มีสินค้าในตะกร้า ให้กลับไปหน้าหลัก
      navigate('/');
    }
  }, [navigate, user, loading]);

  const calculateTotal = () => {
    return cartItems.reduce((total, item) => total + (item.price * item.quantity), 0);
  };

  const calculateShipping = () => {
    const total = calculateTotal();
    if (total >= 5000) return 0; // ฟรีค่าจัดส่งเมื่อซื้อเกิน 5,000 บาท
    return 50; // ค่าจัดส่ง 50 บาท
  };

  const calculateGrandTotal = () => {
    return calculateTotal() + calculateShipping();
  };

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setCustomerInfo(prev => ({
      ...prev,
      [name]: value
    }));
  };

  const handleSubmitOrder = async (e) => {
    e.preventDefault();

    if (!customerInfo.name || !customerInfo.email || !customerInfo.phone || !customerInfo.address) {
      alert("กรุณากรอกข้อมูลที่จำเป็นให้ครบถ้วน");
      return;
    }

    setIsProcessing(true);

    try {
      // แปลง cart items ให้ตรงกับ API format
      const orderItems = cartItems.map(item => ({
        artworkId: item._id || item.id,
        title: item.title,
        artist: item.artist,
        image: item.image,
        price: item.price,
        quantity: item.quantity || 1
      }));

      // สร้างคำสั่งซื้อผ่าน API
      const orderData = {
        items: orderItems,
        customer: customerInfo,
        paymentMethod: paymentMethod,
        notes: orderNotes,
        subtotal: calculateTotal(),
        shipping: calculateShipping(),
        total: calculateGrandTotal()
      };

      const response = await ordersAPI.create(orderData);

      if (response.success) {
        const order = response.data;

        // ล้างตะกร้าสินค้า
        localStorage.removeItem('cartItems');

        // Navigate to confirmation
        navigate(`/order-confirmation/${order._id}`);
      } else {
        alert('❌ เกิดข้อผิดพลาดในการสร้างคำสั่งซื้อ: ' + (response.message || 'กรุณาลองใหม่อีกครั้ง'));
      }
    } catch (error) {
      console.error('Error creating order:', error);
      const errorMessage = error.response?.data?.message || 'กรุณาลองใหม่อีกครั้ง';
      const debugInfo = error.response?.data?.debug ? `\n(${error.response.data.debug})` : '';
      alert(`❌ เกิดข้อผิดพลาดในการสร้างคำสั่งซื้อ: ${errorMessage}${debugInfo}`);
    } finally {
      setIsProcessing(false);
    }
  };

  if (loading) {
    return <div className="loading">กำลังโหลดข้อมูล...</div>;
  }

  if (cartItems.length === 0) {
    return (
      <div className="checkout-empty">
        <h2>ไม่มีสินค้าในตะกร้า</h2>
        <p>กรุณาเพิ่มสินค้าลงในตะกร้าก่อนชำระเงิน</p>
        <button onClick={() => navigate('/')} className="continue-shopping-btn">
          🛍️ กลับไปช้อปปิ้ง
        </button>
      </div>
    );
  }

  return (
    <div className="checkout">
      <div className="checkout-container">
        <div className="checkout-header">
          <h1>💳 ชำระเงิน</h1>
          <p>กรุณากรอกข้อมูลเพื่อยืนยันการสั่งซื้อ</p>
        </div>

        <div className="checkout-content">
          <div className="checkout-main">
            <form onSubmit={handleSubmitOrder} className="checkout-form">
              {/* ข้อมูลลูกค้า */}
              <div className="form-section">
                <h2>📋 ข้อมูลลูกค้า</h2>
                <div className="form-grid">
                  <div className="form-group">
                    <label>ชื่อ-นามสกุล *</label>
                    <input
                      type="text"
                      name="name"
                      value={customerInfo.name}
                      onChange={handleInputChange}
                      required
                    />
                  </div>
                  <div className="form-group">
                    <label>อีเมล *</label>
                    <input
                      type="email"
                      name="email"
                      value={customerInfo.email}
                      onChange={handleInputChange}
                      required
                    />
                  </div>
                  <div className="form-group">
                    <label>เบอร์โทรศัพท์ *</label>
                    <input
                      type="tel"
                      name="phone"
                      value={customerInfo.phone}
                      onChange={handleInputChange}
                      required
                    />
                  </div>
                  <div className="form-group">
                    <label>ที่อยู่ *</label>
                    <textarea
                      name="address"
                      value={customerInfo.address}
                      onChange={handleInputChange}
                      rows="3"
                      required
                    />
                  </div>
                  <div className="form-group">
                    <label>จังหวัด</label>
                    <input
                      type="text"
                      name="city"
                      value={customerInfo.city}
                      onChange={handleInputChange}
                    />
                  </div>
                  <div className="form-group">
                    <label>รหัสไปรษณีย์</label>
                    <input
                      type="text"
                      name="postalCode"
                      value={customerInfo.postalCode}
                      onChange={handleInputChange}
                    />
                  </div>
                </div>
              </div>

              {/* วิธีการชำระเงิน */}
              <div className="form-section">
                <h2>💳 วิธีการชำระเงิน</h2>
                <div className="payment-methods">
                  <label className={`payment-option ${user && Number(user.coins) < calculateGrandTotal() ? 'disabled' : ''}`}>
                    <input
                      type="radio"
                      name="paymentMethod"
                      value="coins"
                      checked={paymentMethod === "coins"}
                      onChange={(e) => setPaymentMethod(e.target.value)}
                      disabled={user && Number(user.coins) < calculateGrandTotal()}
                    />
                    <div className="payment-info">
                      <span className="payment-icon">🪙</span>
                      <div className="coin-payment-details">
                        <span>ชำระด้วยเหรียญ</span>
                        <div className="coin-balance-info" style={{ fontSize: '0.9rem', color: '#666' }}>
                          ยอดคงเหลือ: {Number(user?.coins || 0).toLocaleString()} 🪙
                          {user && Number(user.coins) < calculateGrandTotal() && (
                            <span className="insufficient-funds" style={{ color: '#dc3545', display: 'block', marginTop: '4px' }}>
                              ⚠️ เหรียญไม่พอ (ขาด {(calculateGrandTotal() - Number(user.coins)).toLocaleString()} 🪙)
                            </span>
                          )}
                        </div>
                      </div>
                    </div>
                  </label>
                </div>
              </div>

              {/* หมายเหตุ */}
              <div className="form-section">
                <h2>📝 หมายเหตุ</h2>
                <textarea
                  value={orderNotes}
                  onChange={(e) => setOrderNotes(e.target.value)}
                  placeholder="หมายเหตุเพิ่มเติม (ถ้ามี)"
                  rows="3"
                />
              </div>

              <button
                type="submit"
                className="submit-order-btn"
                disabled={isProcessing}
              >
                {isProcessing ? "กำลังประมวลผล..." : "💳 ยืนยันการสั่งซื้อ"}
              </button>
            </form>
          </div>

          <div className="checkout-sidebar">
            <div className="order-summary">
              <h2>📋 สรุปคำสั่งซื้อ</h2>

              <div className="order-items">
                {cartItems.map((item) => (
                  <div key={item.id} className="order-item">
                    <div className="item-info">
                      {item.image && (item.image.startsWith('http') || item.image.startsWith('data:image')) ? (
                        <img src={item.image} alt={item.title} className="item-image-content" style={{ width: '50px', height: '50px', objectFit: 'cover', borderRadius: '8px' }} />
                      ) : (
                        <span className="item-emoji">{item.image && item.image.length > 5 ? '🖼️' : item.image}</span>
                      )}
                      <div className="item-details">
                        <h4>{item.title}</h4>
                        <p>โดย {item.artist}</p>
                      </div>
                    </div>
                    <div className="item-quantity">x{item.quantity}</div>
                    <div className="item-price">{(item.price * item.quantity).toLocaleString()} 🪙</div>
                  </div>
                ))}
              </div>

              <div className="order-totals">
                <div className="total-row">
                  <span>ยอดรวมสินค้า:</span>
                  <span>{calculateTotal().toLocaleString()} 🪙</span>
                </div>
                <div className="total-row">
                  <span>ค่าจัดส่ง:</span>
                  <span>{calculateShipping() === 0 ? "ฟรี" : `${calculateShipping().toLocaleString()} 🪙`}</span>
                </div>
                {calculateShipping() === 0 && (
                  <div className="free-shipping-note">
                    🎉 คุณได้รับฟรีค่าจัดส่ง!
                  </div>
                )}
                <div className="total-row grand-total">
                  <span>ยอดรวมทั้งสิ้น:</span>
                  <span>{calculateGrandTotal().toLocaleString()} 🪙</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default Checkout;
