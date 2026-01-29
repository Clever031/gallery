import React, { useState, useEffect } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { ordersAPI } from "../services/api"; // Import API
import "./OrderConfirmation.css";

function OrderConfirmation() {
  const { orderId } = useParams();
  const navigate = useNavigate();
  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchOrder = async () => {
      try {
        const response = await ordersAPI.getById(orderId);
        if (response.success) {
          setOrder(response.data);
        }
      } catch (error) {
        console.error("Error fetching order:", error);
      } finally {
        setLoading(false);
      }
    };

    if (orderId) {
      fetchOrder();
    }
  }, [orderId]);

  if (loading) {
    return (
      <div className="order-confirmation">
        <div className="loading">
          <div className="loading-spinner">⏳</div>
          <p>กำลังโหลดข้อมูล...</p>
        </div>
      </div>
    );
  }

  if (!order) {
    return (
      <div className="order-confirmation">
        <div className="error-state">
          <h2>❌ ไม่พบคำสั่งซื้อ</h2>
          <p>ไม่พบคำสั่งซื้อที่ระบุ</p>
          <button onClick={() => navigate('/')} className="back-btn">
            🏠 กลับหน้าหลัก
          </button>
        </div>
      </div>
    );
  }

  const formatDate = (dateString) => {
    const date = new Date(dateString);
    return date.toLocaleDateString('th-TH', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  const getStatusColor = (status) => {
    switch (status) {
      case 'pending': return '#ffa726';
      case 'processing': return '#42a5f5';
      case 'shipped': return '#66bb6a';
      case 'delivered': return '#4caf50';
      case 'cancelled': return '#f44336';
      default: return '#9e9e9e';
    }
  };

  const getStatusText = (status) => {
    switch (status) {
      case 'pending': return 'รอดำเนินการ';
      case 'processing': return 'กำลังดำเนินการ';
      case 'shipped': return 'จัดส่งแล้ว';
      case 'delivered': return 'ส่งมอบแล้ว';
      case 'cancelled': return 'ยกเลิก';
      default: return 'ไม่ทราบสถานะ';
    }
  };

  return (
    <div className="order-confirmation">
      <div className="confirmation-container">
        <div className="confirmation-header">
          <div className="success-icon">✅</div>
          <h1>🎉 สั่งซื้อสำเร็จ!</h1>
          <p>ขอบคุณสำหรับการสั่งซื้อ เราจะดำเนินการจัดส่งให้คุณโดยเร็วที่สุด</p>
        </div>

        <div className="order-details">
          <div className="order-info-card">
            <h2>📋 รายละเอียดคำสั่งซื้อ</h2>

            <div className="info-grid">
              <div className="info-item">
                <label>หมายเลขคำสั่งซื้อ:</label>
                <span className="order-id">#{order.id}</span>
              </div>
              <div className="info-item">
                <label>วันที่สั่งซื้อ:</label>
                <span>{formatDate(order.date)}</span>
              </div>
              <div className="info-item">
                <label>สถานะ:</label>
                <span
                  className="status-badge"
                  style={{ backgroundColor: getStatusColor(order.status) }}
                >
                  {getStatusText(order.status)}
                </span>
              </div>
              <div className="info-item">
                <label>วิธีการชำระเงิน:</label>
                <span>
                  {order.paymentMethod === 'credit-card' && '💳 บัตรเครดิต/เดบิต'}
                  {order.paymentMethod === 'bank-transfer' && '🏦 โอนเงินผ่านธนาคาร'}
                  {order.paymentMethod === 'promptpay' && '📱 PromptPay'}
                </span>
              </div>
            </div>
          </div>

          <div className="customer-info-card">
            <h2>👤 ข้อมูลลูกค้า</h2>

            <div className="info-grid">
              <div className="info-item">
                <label>ชื่อ-นามสกุล:</label>
                <span>{order.customer.name}</span>
              </div>
              <div className="info-item">
                <label>อีเมล:</label>
                <span>{order.customer.email}</span>
              </div>
              <div className="info-item">
                <label>เบอร์โทรศัพท์:</label>
                <span>{order.customer.phone}</span>
              </div>
              <div className="info-item">
                <label>ที่อยู่จัดส่ง:</label>
                <span>{order.customer.address}</span>
              </div>
              {order.customer.city && (
                <div className="info-item">
                  <label>จังหวัด:</label>
                  <span>{order.customer.city}</span>
                </div>
              )}
              {order.customer.postalCode && (
                <div className="info-item">
                  <label>รหัสไปรษณีย์:</label>
                  <span>{order.customer.postalCode}</span>
                </div>
              )}
            </div>
          </div>

          <div className="order-items-card">
            <h2>🛍️ สินค้าที่สั่งซื้อ</h2>

            <div className="items-list">
              {order.items.map((item) => (
                <div key={item.id} className="order-item">
                  <div className="item-image">
                    {item.image && (item.image.startsWith('http') || item.image.startsWith('data:image')) ? (
                      <img src={item.image} alt={item.title} className="item-image-content" style={{ width: '60px', height: '60px', objectFit: 'cover', borderRadius: '8px' }} />
                    ) : (
                      <span className="item-emoji">{item.image && item.image.length > 5 ? '🖼️' : item.image}</span>
                    )}
                  </div>
                  <div className="item-details">
                    <h4>{item.title}</h4>
                    <p>โดย {item.artist}</p>
                    <div className="item-meta">
                      <span className="item-category">
                        {item.categoryIcon} {item.categoryName}
                      </span>
                    </div>
                  </div>
                  <div className="item-quantity">x{item.quantity}</div>
                  <div className="item-price">{(item.price * item.quantity).toLocaleString()} 🪙</div>

                  {/* Download Button for Buyers */}
                  <button
                    className="download-btn"
                    onClick={async () => {
                      try {
                        const imageSrc = item.image;
                        const filename = `${item.title.replace(/\s+/g, '_')}_artwork.jpg`;

                        // Function to download blob
                        const downloadBlob = (blob, name) => {
                          const url = window.URL.createObjectURL(blob);
                          const link = document.createElement('a');
                          link.href = url;
                          link.download = name;
                          document.body.appendChild(link);
                          link.click();
                          document.body.removeChild(link);
                          window.URL.revokeObjectURL(url);
                        };

                        if (imageSrc.startsWith('data:')) {
                          // Base64 Case
                          const response = await fetch(imageSrc);
                          const blob = await response.blob();

                          // Detect extension from blob type
                          const ext = blob.type.split('/')[1] || 'jpg';
                          const finalFilename = `${item.title.replace(/\s+/g, '_')}_artwork.${ext}`;

                          downloadBlob(blob, finalFilename);
                        } else {
                          // URL Case
                          const response = await fetch(imageSrc);
                          if (!response.ok) throw new Error('Network response was not ok');
                          const blob = await response.blob();

                          const ext = blob.type.split('/')[1] || 'jpg';
                          const finalFilename = `${item.title.replace(/\s+/g, '_')}_artwork.${ext}`;

                          downloadBlob(blob, finalFilename);
                        }
                      } catch (error) {
                        console.error("Download failed:", error);
                        alert("ขออภัย ไม่สามารถดาวน์โหลดไฟล์ได้ในขณะนี้ (" + error.message + ")");
                      }
                    }}
                    style={{
                      marginLeft: '1rem',
                      padding: '0.4rem 0.8rem',
                      background: '#4CAF50',
                      color: 'white',
                      border: 'none',
                      borderRadius: '5px',
                      cursor: 'pointer',
                      fontSize: '0.9rem',
                      display: 'flex',
                      alignItems: 'center',
                      gap: '5px'
                    }}
                    title="ดาวน์โหลดไฟล์ต้นฉบับ (มีข้อมูลลิขสิทธิ์ฝังอยู่)"
                  >
                    ⬇️ ดาวน์โหลด
                  </button>
                </div>
              ))}
            </div>

            <div className="order-summary">
              <div className="summary-row">
                <span>ยอดรวมสินค้า:</span>
                <span>{order.subtotal.toLocaleString()} 🪙</span>
              </div>
              <div className="summary-row">
                <span>ค่าจัดส่ง:</span>
                <span>{order.shipping === 0 ? "ฟรี" : `${order.shipping.toLocaleString()} 🪙`}</span>
              </div>
              <div className="summary-row grand-total">
                <span>ยอดรวมทั้งสิ้น:</span>
                <span>{order.total.toLocaleString()} 🪙</span>
              </div>
            </div>
          </div>

          {order.notes && (
            <div className="notes-card">
              <h2>📝 หมายเหตุ</h2>
              <p>{order.notes}</p>
            </div>
          )}

          <div className="next-steps">
            <h2>📞 ขั้นตอนต่อไป</h2>
            <div className="steps-list">
              <div className="step-item">
                <div className="step-icon">📧</div>
                <div className="step-content">
                  <h4>ยืนยันอีเมล</h4>
                  <p>เราจะส่งอีเมลยืนยันไปที่ {order.customer.email}</p>
                </div>
              </div>
              <div className="step-item">
                <div className="step-icon">📞</div>
                <div className="step-content">
                  <h4>ติดต่อกลับ</h4>
                  <p>ทีมงานจะติดต่อกลับเพื่อยืนยันรายละเอียดการจัดส่ง</p>
                </div>
              </div>
              <div className="step-item">
                <div className="step-icon">🚚</div>
                <div className="step-content">
                  <h4>จัดส่งสินค้า</h4>
                  <p>เราจะจัดส่งสินค้าภายใน 2-3 วันทำการ</p>
                </div>
              </div>
            </div>
          </div>

          <div className="action-buttons">
            <button onClick={() => navigate('/orders')} className="view-orders-btn">
              📋 ดูคำสั่งซื้อทั้งหมด
            </button>
            <button onClick={() => navigate('/')} className="continue-shopping-btn">
              🛍️ ช้อปปิ้งต่อ
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

export default OrderConfirmation;







