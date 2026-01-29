import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import "./Cart.css";

function Cart({ isOpen, onClose, cartItems, onUpdateQuantity, onRemoveItem, onClearCart }) {
  const navigate = useNavigate();
  const [totalPrice, setTotalPrice] = useState(0);

  useEffect(() => {
    const total = cartItems.reduce((sum, item) => sum + (item.price * item.quantity), 0);
    setTotalPrice(total);
  }, [cartItems]);

  const handleQuantityChange = (itemId, newQuantity) => {
    if (newQuantity <= 0) {
      onRemoveItem(itemId);
    } else {
      onUpdateQuantity(itemId, newQuantity);
    }
  };

  const handleCheckout = () => {
    if (cartItems.length > 0) {
      // เปลี่ยนไปหน้าชำระเงิน
      onClose(); // ปิด Modal ก่อนเปลี่ยนหน้า
      navigate('/checkout');
    }
  };

  if (!isOpen) return null;

  return (
    <div className="cart-overlay" onClick={onClose}>
      <div className="cart-container" onClick={(e) => e.stopPropagation()}>
        <div className="cart-header">
          <div className="cart-title-row">
            <h2>🛒 ตะกร้าสินค้า</h2>
            <a href="/orders" className="view-orders-link">📦 คำสั่งซื้อของฉัน</a>
          </div>
          <button className="close-btn" onClick={onClose}>✕</button>
        </div>

        <div className="cart-content">
          {cartItems.length === 0 ? (
            <div className="empty-cart">
              <div className="empty-icon">🛒</div>
              <h3>ตะกร้าว่างเปล่า</h3>
              <p>ยังไม่มีสินค้าในตะกร้า</p>
            </div>
          ) : (
            <>
              <div className="cart-items">
                {cartItems.map((item) => (
                  <div key={item.id} className="cart-item">
                    <div className="item-image">
                      {item.image && (item.image.startsWith('http') || item.image.startsWith('data:image')) ? (
                        <img src={item.image} alt={item.title} className="item-image-content" style={{ width: '50px', height: '50px', objectFit: 'cover', borderRadius: '50%' }} />
                      ) : (
                        <span className="item-emoji">{item.image}</span>
                      )}
                    </div>

                    <div className="item-details">
                      <h4>{item.title}</h4>
                      <p>โดย {item.artist}</p>
                      <div className="item-category">
                        <span>{item.categoryIcon} {item.categoryName}</span>
                      </div>
                    </div>

                    <div className="item-quantity">
                      <button
                        className="quantity-btn"
                        onClick={() => handleQuantityChange(item.id, item.quantity - 1)}
                      >
                        -
                      </button>
                      <span className="quantity">{item.quantity}</span>
                      <button
                        className="quantity-btn"
                        onClick={() => handleQuantityChange(item.id, item.quantity + 1)}
                      >
                        +
                      </button>
                    </div>

                    <div className="item-price">
                      <span>{item.price * item.quantity} 🪙</span>
                    </div>

                    <button
                      className="remove-btn"
                      onClick={() => onRemoveItem(item.id)}
                      title="ลบสินค้า"
                    >
                      🗑️
                    </button>
                  </div>
                ))}
              </div>

              <div className="cart-footer">
                <div className="cart-summary">
                  <div className="summary-row">
                    <span>จำนวนสินค้า:</span>
                    <span>{cartItems.reduce((sum, item) => sum + item.quantity, 0)} รายการ</span>
                  </div>
                  <div className="summary-row">
                    <span>ราคารวม:</span>
                    <span className="total-price">{totalPrice.toLocaleString()} 🪙</span>
                  </div>
                </div>

                <div className="cart-actions">
                  <button className="clear-cart-btn" onClick={onClearCart}>
                    🗑️ ล้างตะกร้า
                  </button>
                  <button className="checkout-btn" onClick={handleCheckout}>
                    💳 ชำระเงิน
                  </button>
                </div>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}

export default Cart;







