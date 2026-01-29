import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { ordersAPI } from "../services/api";
import { useAuth } from "../context/AuthContext";
import "./Orders.css";

function Orders() {
  const navigate = useNavigate();
  const { isAuthenticated } = useAuth();
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('buying'); // buying, selling

  useEffect(() => {
    if (!isAuthenticated) {
      navigate('/login');
      return;
    }
    loadOrders();
  }, [isAuthenticated, navigate, activeTab]);

  const loadOrders = async () => {
    try {
      setLoading(true);
      let response;
      if (activeTab === 'selling') {
        response = await ordersAPI.getSales();
      } else {
        response = await ordersAPI.getAll();
      }

      if (response.success) {
        // แปลงข้อมูลจาก API
        const ordersData = response.data.map(order => ({
          id: order.orderNumber || order._id,
          _id: order._id,
          orderNumber: order.orderNumber,
          date: order.createdAt || order.date,
          customer: order.customer,
          items: order.items,
          paymentMethod: order.paymentMethod,
          notes: order.notes,
          subtotal: order.subtotal,
          shipping: order.shipping,
          total: order.total,
          status: order.status
        }));
        setOrders(ordersData);
      }
    } catch (error) {
      console.error('Error loading orders:', error);
    } finally {
      setLoading(false);
    }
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

  const formatDate = (dateString) => {
    const date = new Date(dateString);
    return date.toLocaleDateString('th-TH', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  const handleViewOrder = (orderId) => {
    navigate(`/order-confirmation/${orderId}`);
  };

  if (loading) {
    return (
      <div className="orders">
        <div className="loading">
          <div className="loading-spinner">⏳</div>
          <p>กำลังโหลดข้อมูล...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="orders">
      <div className="orders-container">
        <div className="orders-header">
          <div style={{ position: 'relative', display: 'flex', justifyContent: 'center', alignItems: 'center', marginBottom: '0.5rem' }}>
            <button
              onClick={() => navigate(-1)}
              style={{
                position: 'absolute',
                left: 0,
                background: 'none',
                border: 'none',
                fontSize: '1rem',
                cursor: 'pointer',
                color: '#666',
                display: 'flex',
                alignItems: 'center',
                gap: '5px',
                padding: '0.5rem'
              }}
              title="ย้อนกลับ"
            >
              ⬅️ ย้อนกลับ
            </button>
            <h1 style={{ margin: 0 }}>📋 คำสั่งซื้อของฉัน</h1>
          </div>
          <p>จัดการและติดตามสถานะคำสั่งซื้อของคุณ</p>
        </div>

        {/* Tab Switcher */}
        <div className="orders-tabs" style={{ display: 'flex', justifyContent: 'center', gap: '1rem', marginBottom: '2rem' }}>
          <button
            className={`tab-btn ${activeTab === 'buying' ? 'active' : ''}`}
            onClick={() => setActiveTab('buying')}
            style={{
              padding: '0.75rem 2rem',
              borderRadius: '20px',
              border: 'none',
              background: activeTab === 'buying' ? '#333' : '#e0e0e0',
              color: activeTab === 'buying' ? '#fff' : '#333',
              cursor: 'pointer',
              fontWeight: 'bold',
              transition: 'all 0.3s ease'
            }}
          >
            🛒 รายการสั่งซื้อ (ซื้อ)
          </button>
          <button
            className={`tab-btn ${activeTab === 'selling' ? 'active' : ''}`}
            onClick={() => setActiveTab('selling')}
            style={{
              padding: '0.75rem 2rem',
              borderRadius: '20px',
              border: 'none',
              background: activeTab === 'selling' ? '#333' : '#e0e0e0',
              color: activeTab === 'selling' ? '#fff' : '#333',
              cursor: 'pointer',
              fontWeight: 'bold',
              transition: 'all 0.3s ease'
            }}
          >
            📦 รายการขาย (ขาย)
          </button>
        </div>

        {orders.length === 0 ? (
          <div className="no-orders">
            <div className="no-orders-icon">
              {activeTab === 'buying' ? '🛍️' : '🏷️'}
            </div>
            <h2>
              {activeTab === 'buying'
                ? 'ยังไม่มีคำสั่งซื้อ'
                : 'ยังไม่มีรายการขาย'}
            </h2>
            <p>
              {activeTab === 'buying'
                ? 'เริ่มต้นด้วยการสั่งซื้อผลงานศิลปะที่คุณชื่นชอบ'
                : 'เมื่อมีคนสั่งซื้อผลงานของคุณ รายการจะปรากฏที่นี่'}
            </p>
            {activeTab === 'buying' && (
              <button onClick={() => navigate('/')} className="start-shopping-btn">
                🛍️ เริ่มช้อปปิ้ง
              </button>
            )}
          </div>
        ) : (
          <div className="orders-list">
            {orders.map((order) => (
              <div key={order.id} className="order-card">
                <div className="order-header">
                  <div className="order-info">
                    <h3>คำสั่งซื้อ #{order.id}</h3>
                    <p>วันที่: {formatDate(order.date)}</p>
                    {activeTab === 'selling' && (
                      <p style={{ marginTop: '0.25rem', color: '#007bff' }}>
                        👤 ลูกค้า: {order.customer?.name}
                      </p>
                    )}
                  </div>
                  <div className="order-status" style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: '0.5rem' }}>
                    <span
                      className="status-badge"
                      style={{ backgroundColor: getStatusColor(order.status) }}
                    >
                      {getStatusText(order.status)}
                    </span>

                    {/* Seller Status Update Controls */}
                    {activeTab === 'selling' && (
                      <select
                        value={order.status}
                        onClick={(e) => e.stopPropagation()}
                        onChange={async (e) => {
                          const newStatus = e.target.value;
                          if (window.confirm(`ต้องการเปลี่ยนสถานะเป็น "${getStatusText(newStatus)}" ใช่หรือไม่?`)) {
                            try {
                              await ordersAPI.updateStatus(order._id, newStatus);
                              // Optimistic update or reload
                              loadOrders();
                            } catch (err) {
                              alert('เกิดข้อผิดพลาดในการอัปเดตสถานะ');
                            }
                          }
                        }}
                        style={{
                          padding: '0.25rem',
                          borderRadius: '5px',
                          border: '1px solid #ddd',
                          fontSize: '0.85rem',
                          cursor: 'pointer'
                        }}
                      >
                        <option value="pending">รอดำเนินการ</option>
                        <option value="processing">กำลังดำเนินการ</option>
                        <option value="shipped">จัดส่งแล้ว</option>
                        <option value="delivered">ส่งมอบแล้ว</option>
                        <option value="cancelled">ยกเลิก</option>
                      </select>
                    )}
                  </div>
                </div>

                <div className="order-items-preview">
                  <div className="items-summary">
                    <span className="items-count">
                      {order.items.length} รายการ
                    </span>
                    <div className="items-list">
                      {order.items.slice(0, 3).map((item) => (
                        <div key={item.id} className="preview-item">
                          {item.image && (item.image.startsWith('http') || item.image.startsWith('data:image')) ? (
                            <img src={item.image} alt={item.title} className="item-image-content" style={{ width: '40px', height: '40px', objectFit: 'cover', borderRadius: '4px' }} />
                          ) : (
                            <span className="item-emoji">{item.image && item.image.length > 5 ? '🖼️' : item.image}</span>
                          )}
                          <span className="item-title">{item.title}</span>
                          <span className="item-quantity">x{item.quantity}</span>
                        </div>
                      ))}
                      {order.items.length > 3 && (
                        <div className="more-items">
                          +{order.items.length - 3} รายการเพิ่มเติม
                        </div>
                      )}
                    </div>
                  </div>
                  <div className="order-total">
                    <span className="total-label">ยอดรวม:</span>
                    {order.total.toLocaleString()} 🪙
                  </div>
                </div>

                <div className="order-footer">
                  <div className="payment-info">
                    <span className="payment-method">
                      {order.paymentMethod === 'credit-card' && '💳 บัตรเครดิต/เดบิต'}
                      {order.paymentMethod === 'bank-transfer' && '🏦 โอนเงินผ่านธนาคาร'}
                      {order.paymentMethod === 'promptpay' && '📱 PromptPay'}
                      {order.paymentMethod === 'coins' && '🪙 เหรียญ'}
                    </span>
                  </div>
                  <div className="order-actions">
                    <button
                      className="view-details-btn"
                      onClick={() => handleViewOrder(order._id)}
                    >
                      👁️ ดูรายละเอียด
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}

        <div className="orders-stats">
          <div className="stat-card">
            <div className="stat-icon">📦</div>
            <div className="stat-content">
              <h3>คำสั่งซื้อทั้งหมด</h3>
              <div className="stat-number">{orders.length}</div>
            </div>
          </div>

          <div className="stat-card">
            <div className="stat-icon">💰</div>
            <div className="stat-content">
              <h3>ยอดใช้จ่ายรวม</h3>
              <div className="stat-number">
                {orders.reduce((sum, order) => sum + order.total, 0).toLocaleString()} 🪙
              </div>
            </div>
          </div>

          <div className="stat-card">
            <div className="stat-icon">🎨</div>
            <div className="stat-content">
              <h3>ผลงานที่ซื้อ</h3>
              <div className="stat-number">
                {orders.reduce((sum, order) => sum + order.items.reduce((itemSum, item) => itemSum + item.quantity, 0), 0)}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default Orders;
