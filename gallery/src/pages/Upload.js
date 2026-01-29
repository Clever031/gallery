import React, { useState, useEffect } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import Sidebar from "../components/Sidebar";
import { artworkAPI } from "../services/api";
import { useAuth } from "../context/AuthContext";
import "./Upload.css";

function Upload() {
  const navigate = useNavigate();
  const location = useLocation();
  const { isAuthenticated, user } = useAuth();
  const [formData, setFormData] = useState({
    title: "",
    description: "",
    price: "",
    category: "",
    artist: "",
    tags: "",
    image: null
  });

  const [preview, setPreview] = useState(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isImageProcessing, setIsImageProcessing] = useState(false);
  const [dragActive, setDragActive] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [editId, setEditId] = useState(null);

  const [isGenerating, setIsGenerating] = useState(false);

  useEffect(() => {
    if (location.state?.isEditing && location.state?.artwork) {
      const art = location.state.artwork;
      setIsEditing(true);
      setEditId(art.id);

      // Pre-fill form
      setFormData({
        title: art.title,
        description: art.description,
        price: art.price,
        category: art.category,
        artist: art.artist,
        tags: Array.isArray(art.tags) ? art.tags.join(', ') : (art.tags || ""),
        image: null // We don't have the file object, but we have preview
      });
      // Set preview to existing image URL
      setPreview(art.image || art.imageUrl);
    }
  }, [location.state]);

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: value
    }));
  };

  const compressImage = (file, maxWidth = 1200, quality = 0.7) => {
    return new Promise((resolve) => {
      const reader = new FileReader();
      reader.onload = (e) => {
        const img = new Image();
        img.onload = () => {
          const canvas = document.createElement('canvas');
          let width = img.width;
          let height = img.height;

          // คำนวณขนาดใหม่
          if (width > maxWidth) {
            height = (height * maxWidth) / width;
            width = maxWidth;
          }

          canvas.width = width;
          canvas.height = height;

          const ctx = canvas.getContext('2d');
          ctx.drawImage(img, 0, 0, width, height);

          // แปลงเป็น base64
          const compressedBase64 = canvas.toDataURL('image/jpeg', quality);
          resolve(compressedBase64);
        };
        img.src = e.target.result;
      };
      reader.readAsDataURL(file);
    });
  };

  const handleImageChange = async (e) => {
    const file = e.target.files[0];
    if (file) {
      setFormData(prev => ({
        ...prev,
        image: file
      }));

      setIsImageProcessing(true);
      // บีบอัดรูปภาพก่อนแสดง preview
      try {
        const compressedImage = await compressImage(file);
        setPreview(compressedImage);
      } catch (error) {
        console.error('Error compressing image:', error);
        // ถ้าบีบอัดไม่ได้ ให้ใช้รูปเดิม
        const reader = new FileReader();
        reader.onloadend = () => {
          setPreview(reader.result);
        };
        reader.readAsDataURL(file);
      } finally {
        setIsImageProcessing(false);
      }
    }
  };

  const handleGenerateDescription = async () => {
    if (!preview) {
      alert("กรุณาเลือกรูปภาพก่อนใช้ AI สร้างคำอธิบาย");
      return;
    }

    setIsGenerating(true);
    try {
      const result = await artworkAPI.generateDescription(preview);
      if (result.success) {
        setFormData(prev => ({
          ...prev,
          description: result.description
        }));
      } else {
        alert("ไม่สามารถสร้างคำอธิบายได้: " + result.message);
      }
    } catch (error) {
      console.error("AI Generation error:", error);
      if (error.response?.status === 503) {
        alert("⚠️ เซิร์ฟเวอร์ยังไม่ได้ตั้งค่า API Key สำหรับ AI\nกรุณาติดต่อผู้ดูแลระบบ");
      } else {
        const msg = error.response?.data?.message || error.message || "เกิดข้อผิดพลาดไม่ทราบสาเหตุ";
        // Show detailed error only if it's likely a config/api error
        alert(`เกิดข้อผิดพลาด: ${msg}`);
      }
    } finally {
      setIsGenerating(false);
    }
  };

  const handleDrag = (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === "dragenter" || e.type === "dragover") {
      setDragActive(true);
    } else if (e.type === "dragleave") {
      setDragActive(false);
    }
  };

  const handleDrop = async (e) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);

    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      const file = e.dataTransfer.files[0];
      if (file.type.startsWith('image/')) {
        setFormData(prev => ({
          ...prev,
          image: file
        }));

        setIsImageProcessing(true);
        // บีบอัดรูปภาพก่อนแสดง preview
        try {
          const compressedImage = await compressImage(file);
          setPreview(compressedImage);
        } catch (error) {
          console.error('Error compressing image:', error);
          // ถ้าบีบอัดไม่ได้ ให้ใช้รูปเดิม
          const reader = new FileReader();
          reader.onloadend = () => {
            setPreview(reader.result);
          };
          reader.readAsDataURL(file);
        } finally {
          setIsImageProcessing(false);
        }
      }
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!isAuthenticated) {
      alert('กรุณาเข้าสู่ระบบเพื่อโพสต์ผลงาน');
      navigate('/login');
      return;
    }

    setIsSubmitting(true);

    try {
      // แปลง tags string เป็น array
      const tagsArray = formData.tags
        ? (typeof formData.tags === 'string' ? formData.tags.split(',').map(tag => tag.trim()).filter(tag => tag) : formData.tags)
        : [];

      // ตรวจสอบว่ามีรูปภาพหรือไม่ (ถ้าแก้ไข อนุญาตให้ใช้รูปเดิมได้)
      if (!preview && !formData.image) {
        alert('กรุณาเลือกรูปภาพ');
        setIsSubmitting(false);
        return;
      }

      // ส่งข้อมูลพร้อม base64 image
      const artworkData = {
        title: formData.title,
        description: formData.description,
        price: Number(formData.price),
        category: formData.category,
        artist: formData.artist || user?.fullName || user?.username,
        tags: tagsArray,
        image: formData.image ? formData.image.name : '',
        imageUrl: preview || '' // ส่ง base64 image
      };

      console.log('Sending artwork data:', { ...artworkData, imageUrl: preview ? 'Base64 image' : 'No image' });

      let response;
      if (isEditing && editId) {
        response = await artworkAPI.update(editId, artworkData);
      } else {
        response = await artworkAPI.create(artworkData);
      }

      if (response.success) {
        alert(isEditing ? "✅ อัปเดตผลงานเรียบร้อย!" : "🎉 โพสต์ผลงานสำเร็จ! ผลงานของคุณจะปรากฏในแกลลอรี่แล้ว");

        // รีเซ็ตฟอร์ม
        setFormData({
          title: "",
          description: "",
          price: "",
          category: "",
          artist: "",
          tags: "",
          image: null
        });
        setPreview(null);
        setIsEditing(false);
        setEditId(null);

        navigate(isEditing ? "/profile" : "/home");
      } else {
        alert("❌ เกิดข้อผิดพลาด: " + (response.message || "กรุณาลองใหม่อีกครั้ง"));
      }
    } catch (error) {
      console.error("เกิดข้อผิดพลาด:", error);
      alert("❌ เกิดข้อผิดพลาด: " + (error.response?.data?.message || "กรุณาลองใหม่อีกครั้ง"));
    } finally {
      setIsSubmitting(false);
    }
  };

  const getCategoryIcon = (cat) => {
    switch (cat) {
      case 'painting': return '🎨';
      case 'photography': return '📷';
      case 'ai': return '🤖';
      case 'digital': return '💻';
      default: return '🎭';
    }
  };

  return (
    <div className="upload-page">
      <Sidebar />
      <div className="main-content">
        <div className="upload-container">
          <div className="upload-header">
            <h1>{isEditing ? "✏️ แก้ไขผลงาน" : "📤 อัปโหลดผลงานศิลปะ"}</h1>
            <p>{isEditing ? "แก้ไขรายละเอียดผลงานของคุณ" : "แชร์ผลงานศิลปะของคุณกับโลก และเริ่มต้นการเดินทางในฐานะศิลปิน"}</p>
          </div>

          <form onSubmit={handleSubmit} className="upload-form">
            <div className="form-section">
              <h3>📝 ข้อมูลพื้นฐาน</h3>

              <div className="form-group">
                <label htmlFor="title">ชื่อผลงาน *</label>
                <input
                  type="text"
                  id="title"
                  name="title"
                  value={formData.title}
                  onChange={handleInputChange}
                  placeholder="ใส่ชื่อผลงานของคุณ"
                  required
                />
              </div>

              <div className="form-group">
                <label htmlFor="artist">ชื่อศิลปิน *</label>
                <input
                  type="text"
                  id="artist"
                  name="artist"
                  value={formData.artist}
                  onChange={handleInputChange}
                  placeholder="ใส่ชื่อศิลปินหรือนามแฝง"
                  required
                />
              </div>

              <div className="form-group">
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
                  <label htmlFor="description" style={{ marginBottom: 0 }}>คำอธิบาย *</label>
                  <button
                    type="button"
                    onClick={handleGenerateDescription}
                    disabled={isGenerating || !preview}
                    style={{
                      background: 'linear-gradient(45deg, #FFD700, #FFA500)',
                      border: 'none',
                      borderRadius: '20px',
                      padding: '5px 12px',
                      color: 'white',
                      fontSize: '0.85rem',
                      cursor: (isGenerating || !preview) ? 'not-allowed' : 'pointer',
                      opacity: (isGenerating || !preview) ? 0.6 : 1,
                      display: 'flex',
                      alignItems: 'center',
                      gap: '5px',
                      fontWeight: 'bold',
                      boxShadow: '0 2px 5px rgba(0,0,0,0.1)'
                    }}
                  >
                    {isGenerating ? '⏳ กำลังคิด...' : '✨ ใช้ AI ช่วยเขียน'}
                  </button>
                </div>
                <textarea
                  id="description"
                  name="description"
                  value={formData.description}
                  onChange={handleInputChange}
                  placeholder="อธิบายเกี่ยวกับผลงานของคุณ เทคนิคที่ใช้ แรงบันดาลใจ หรือเรื่องราวเบื้องหลัง"
                  rows="4"
                  required
                />
              </div>

              <div className="form-group">
                <label htmlFor="tags">แท็ก (คั่นด้วยเครื่องหมายจุลภาค)</label>
                <input
                  type="text"
                  id="tags"
                  name="tags"
                  value={formData.tags}
                  onChange={handleInputChange}
                  placeholder="ศิลปะ, ภาพวาด, สีน้ำมัน, ธรรมชาติ"
                />
                <small>ตัวอย่าง: ศิลปะ, ภาพวาด, สีน้ำมัน, ธรรมชาติ</small>
              </div>
            </div>

            <div className="form-section">
              <h3>💰 ข้อมูลการขาย</h3>

              <div className="form-row">
                <div className="form-group">
                  <label htmlFor="price">ราคา (บาท) *</label>
                  <input
                    type="number"
                    id="price"
                    name="price"
                    value={formData.price}
                    onChange={handleInputChange}
                    placeholder="0"
                    min="0"
                    required
                  />
                </div>

                <div className="form-group">
                  <label htmlFor="category">หมวดหมู่ *</label>
                  <select
                    id="category"
                    name="category"
                    value={formData.category}
                    onChange={handleInputChange}
                    required
                  >
                    <option value="">เลือกหมวดหมู่</option>
                    <option value="painting">🎨 ภาพวาด</option>
                    <option value="photography">📷 ภาพถ่าย</option>
                    <option value="ai">🤖 อาตทอย</option>
                    <option value="digital">💻 ศิลปะดิจิทัล</option>
                  </select>
                </div>
              </div>

              {formData.category && (
                <div className="category-preview">
                  <span className="category-icon">{getCategoryIcon(formData.category)}</span>
                  <span className="category-name">
                    {formData.category === "painting" && "ภาพวาด"}
                    {formData.category === "photography" && "ภาพถ่าย"}
                    {formData.category === "ai" && "อาตทอย"}
                    {formData.category === "digital" && "ศิลปะดิจิทัล"}
                  </span>
                </div>
              )}
            </div>

            <div className="form-section">
              <h3>🖼️ รูปภาพผลงาน</h3>

              <div className="form-group">
                <label htmlFor="image">เลือกรูปภาพ {isEditing && "(อัปโหลดใหม่เพื่อเปลี่ยน)"} *</label>
                <div
                  className={`image-upload ${dragActive ? 'drag-active' : ''}`}
                  onDragEnter={handleDrag}
                  onDragLeave={handleDrag}
                  onDragOver={handleDrag}
                  onDrop={handleDrop}
                >
                  <input
                    type="file"
                    id="image"
                    name="image"
                    accept="image/*"
                    onChange={handleImageChange}
                    required={!isEditing && !preview} // Required if not editing or no preview
                  />
                  <div className="upload-placeholder">
                    <div className="upload-icon">📁</div>
                    <p>ลากและวางรูปภาพที่นี่ หรือคลิกเพื่อเลือกไฟล์</p>
                    <small>รองรับไฟล์: JPG, PNG, GIF (ขนาดสูงสุด 10MB)</small>
                  </div>
                  {preview && (
                    <div className="image-preview">
                      <img src={preview} alt="Preview" />
                      <button
                        type="button"
                        className="remove-image"
                        onClick={() => {
                          setFormData(prev => ({ ...prev, image: null }));
                          setPreview(null);
                        }}
                      >
                        ❌
                      </button>
                    </div>
                  )}
                </div>
              </div>
            </div>

            <div className="form-actions">
              <button
                type="button"
                className="cancel-btn"
                onClick={() => navigate(isEditing ? "/profile" : "/home")}
              >
                ❌ ยกเลิก
              </button>
              <button
                type="submit"
                className="submit-btn"
                disabled={isSubmitting || isImageProcessing}
              >
                {isSubmitting ? "⏳ กำลังบันทึก..." : isImageProcessing ? "⏳ กำลังประมวลผลเซฟ..." : (isEditing ? "💾 บันทึกการแก้ไข" : "🚀 โพสต์ผลงาน")}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}

export default Upload;
