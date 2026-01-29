# Gallery Backend API

Backend API สำหรับแพลตฟอร์มแกลเลอรีศิลปะ (Gallery Art Platform) ที่ใช้ Express.js และ MongoDB

## การติดตั้ง

1. ติดตั้ง dependencies:
```bash
npm install
```

2. สร้างไฟล์ `.env` จาก `.env.example`:
```bash
cp .env.example .env
```

3. แก้ไขข้อมูลใน `.env`:
```
PORT=5000
MONGODB_URI=mongodb://localhost:27017/gallery
JWT_SECRET=your-secret-key-change-this-in-production
NODE_ENV=development
```

## การรันเซิร์ฟเวอร์

### Development mode (ใช้ nodemon):
```bash
npm run dev
```

### Production mode:
```bash
npm start
```

เซิร์ฟเวอร์จะรันที่ `http://localhost:5000`

## API Endpoints

### Authentication (`/api/auth`)
- `POST /api/auth/register` - สมัครสมาชิก
- `POST /api/auth/login` - เข้าสู่ระบบ
- `GET /api/auth/me` - ดึงข้อมูลผู้ใช้ปัจจุบัน (ต้องมี token)

### Artwork (`/api/artwork`)
- `GET /api/artwork` - ดึงรายการผลงานทั้งหมด (รองรับ filter, search, sort)
- `GET /api/artwork/:id` - ดึงข้อมูลผลงานรายการเดียว
- `POST /api/artwork` - สร้างผลงานใหม่ (ต้องมี token)
- `PUT /api/artwork/:id` - แก้ไขผลงาน (ต้องมี token, เจ้าของหรือ admin)
- `DELETE /api/artwork/:id` - ลบผลงาน (ต้องมี token, เจ้าของหรือ admin)
- `POST /api/artwork/:id/like` - ไลค์/ยกเลิกไลค์ผลงาน (ต้องมี token)
- `POST /api/artwork/:id/comment` - เพิ่มความคิดเห็น (ต้องมี token)
- `GET /api/artwork/popular/all` - ดึงผลงานยอดนิยม

### Favorites (`/api/favorites`)
- `GET /api/favorites` - ดึงรายการโปรดของผู้ใช้ (ต้องมี token)
- `POST /api/favorites/:artworkId` - เพิ่มลงรายการโปรด (ต้องมี token)
- `DELETE /api/favorites/:artworkId` - ลบออกจากรายการโปรด (ต้องมี token)
- `GET /api/favorites/check/:artworkId` - ตรวจสอบว่าผลงานอยู่ในรายการโปรดหรือไม่ (ต้องมี token)

### Orders (`/api/orders`)
- `GET /api/orders` - ดึงคำสั่งซื้อของผู้ใช้ (ต้องมี token)
- `GET /api/orders/:id` - ดึงข้อมูลคำสั่งซื้อรายการเดียว (ต้องมี token)
- `POST /api/orders` - สร้างคำสั่งซื้อใหม่ (ต้องมี token)
- `PUT /api/orders/:id/status` - อัปเดตสถานะคำสั่งซื้อ (ต้องมี token)

### Statistics (`/api/statistics`)
- `GET /api/statistics` - ดึงสถิติทั่วไป
- `GET /api/statistics/user` - ดึงสถิติผู้ใช้ (ต้องมี token)

## Models

### User
- username, email, password, fullName
- artistType, avatar, role, isActive

### Artwork
- title, description, price, category
- artist, artistId, image, imageUrl
- tags, likes, comments, viewCount

### Order
- userId, orderNumber, items
- customer (name, email, phone, address)
- paymentMethod, subtotal, shipping, total
- status (pending, processing, shipped, delivered, cancelled)

### Favorite
- userId, artworkId

## Authentication

ใช้ JWT (JSON Web Token) สำหรับ authentication

**Header format:**
```
Authorization: Bearer <token>
```

## Error Response Format

```json
{
  "success": false,
  "message": "ข้อความ error",
  "errors": [] // สำหรับ validation errors
}
```

## Success Response Format

```json
{
  "success": true,
  "data": {},
  "message": "ข้อความสำเร็จ"
}
```



