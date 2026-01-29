import React, { useState, useEffect } from "react";
import Sidebar from "../components/Sidebar";
import { artworkAPI } from "../services/api";
import "./Statistics.css";

function Statistics() {
  const [stats, setStats] = useState({
    totalItems: 0,
    totalArtists: 0,
    totalValue: 0,
    categoryStats: {},
    artistStats: {},
    priceStats: {
      average: 0,
      highest: 0,
      lowest: 0
    }
  });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    calculateStatistics();
  }, []);

  const calculateStatistics = async () => {
    try {
      setLoading(true);
      const response = await artworkAPI.getAll({ limit: 1000 }); // Fetch all artworks
      if (response.success) {
        const galleryItems = response.data.map(item => ({
          ...item,
          price: Number(item.price) || 0,
          artist: item.artistId?.username || item.artistId?.fullName || item.artist || "Unknown"
        }));

        const totalItems = galleryItems.length;
        const totalArtists = new Set(galleryItems.map(item => item.artist)).size;
        const totalValue = galleryItems.reduce((sum, item) => sum + item.price, 0);

        // สถิติหมวดหมู่
        const categoryStats = {};
        galleryItems.forEach(item => {
          categoryStats[item.category] = (categoryStats[item.category] || 0) + 1;
        });

        // สถิติศิลปิน
        const artistStats = {};
        galleryItems.forEach(item => {
          artistStats[item.artist] = (artistStats[item.artist] || 0) + 1;
        });

        // สถิติราคา
        const prices = galleryItems.map(item => item.price);
        const priceStats = totalItems > 0 ? {
          average: Math.round(prices.reduce((sum, price) => sum + price, 0) / prices.length),
          highest: Math.max(...prices),
          lowest: Math.min(...prices)
        } : { average: 0, highest: 0, lowest: 0 };

        setStats({
          totalItems,
          totalArtists,
          totalValue,
          categoryStats,
          artistStats,
          priceStats
        });
      }
    } catch (error) {
      console.error("Error loading statistics data:", error);
    } finally {
      setLoading(false);
    }
  };

  const getCategoryName = (category) => {
    const names = {
      painting: "🎨 ภาพวาด",
      photography: "📷 ภาพถ่าย",
      ai: "🤖 อาตทอย",
      digital: "💻 ศิลปะดิจิทัล"
    };
    return names[category] || category;
  };

  const getTopArtists = () => {
    return Object.entries(stats.artistStats)
      .sort(([, a], [, b]) => b - a)
      .slice(0, 5);
  };

  const getTopCategories = () => {
    return Object.entries(stats.categoryStats)
      .sort(([, a], [, b]) => b - a);
  };

  if (loading) {
    return (
      <div className="statistics">
        <Sidebar
          onSelectCategory={() => { }}
          onGoHome={() => { }}
        />
        <div className="main-content">
          <div className="loading" style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', height: '100%' }}>
            <div className="loading-spinner">⏳</div>
            <p>กำลังคำนวณสถิติ...</p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="statistics">
      <Sidebar
        onSelectCategory={() => { }}
        onGoHome={() => { }}
      />
      <div className="main-content">
        {/* Statistics Header */}
        <div className="statistics-header">
          <h1>📊 สถิติแกลลอรี่</h1>
          <p>ข้อมูลสถิติและวิเคราะห์ผลงานศิลปะในแกลลอรี่</p>
        </div>

        {/* Overview Stats */}
        <div className="stats-overview">
          <div className="stat-card">
            <div className="stat-icon">🎨</div>
            <div className="stat-content">
              <h3>ผลงานทั้งหมด</h3>
              <div className="stat-number">{stats.totalItems}</div>
            </div>
          </div>

          <div className="stat-card">
            <div className="stat-icon">👥</div>
            <div className="stat-content">
              <h3>ศิลปินทั้งหมด</h3>
              <div className="stat-number">{stats.totalArtists}</div>
            </div>
          </div>

          <div className="stat-card">
            <div className="stat-icon">💰</div>
            <div className="stat-content">
              <h3>มูลค่ารวม</h3>
              <div className="stat-number">{stats.totalValue.toLocaleString()} บาท</div>
            </div>
          </div>

          <div className="stat-card">
            <div className="stat-icon">📈</div>
            <div className="stat-content">
              <h3>ราคาเฉลี่ย</h3>
              <div className="stat-number">{stats.priceStats.average.toLocaleString()} บาท</div>
            </div>
          </div>
        </div>

        {/* Detailed Stats */}
        <div className="stats-details">
          <div className="stats-section">
            <h2>📊 สถิติตามหมวดหมู่</h2>
            <div className="category-stats">
              {getTopCategories().map(([category, count]) => (
                <div key={category} className="category-stat-item">
                  <div className="category-info">
                    <span className="category-name">{getCategoryName(category)}</span>
                    <span className="category-count">{count} ผลงาน</span>
                  </div>
                  <div className="category-bar">
                    <div
                      className="category-fill"
                      style={{
                        width: `${(count / stats.totalItems) * 100}%`
                      }}
                    ></div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="stats-section">
            <h2>👥 ศิลปินที่มีผลงานมากที่สุด</h2>
            <div className="artist-stats">
              {getTopArtists().map(([artist, count], index) => (
                <div key={artist} className="artist-stat-item">
                  <div className="artist-rank">#{index + 1}</div>
                  <div className="artist-info">
                    <span className="artist-name">{artist}</span>
                    <span className="artist-count">{count} ผลงาน</span>
                  </div>
                  <div className="artist-bar">
                    <div
                      className="artist-fill"
                      style={{
                        width: `${(count / Math.max(...Object.values(stats.artistStats))) * 100}%`
                      }}
                    ></div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="stats-section">
            <h2>💰 สถิติราคา</h2>
            <div className="price-stats">
              <div className="price-stat-item">
                <div className="price-label">ราคาสูงสุด</div>
                <div className="price-value highest">{stats.priceStats.highest.toLocaleString()} บาท</div>
              </div>
              <div className="price-stat-item">
                <div className="price-label">ราคาต่ำสุด</div>
                <div className="price-value lowest">{stats.priceStats.lowest.toLocaleString()} บาท</div>
              </div>
              <div className="price-stat-item">
                <div className="price-label">ราคาเฉลี่ย</div>
                <div className="price-value average">{stats.priceStats.average.toLocaleString()} บาท</div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default Statistics;
