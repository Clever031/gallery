import React, { createContext, useState, useContext, useEffect } from 'react';
import { authAPI } from '../services/api';

const AuthContext = createContext(null);

/**
 * Hook สำหรับเข้าถึงข้อมูล Authentication
 * @returns {Object} Context ของ Auth
 * @throws {Error} ถ้าใช้งานนอก AuthProvider
 */
export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within AuthProvider');
  }
  return context;
};

/**
 * Provider สำหรับจัดการสถานะการเข้าสู่ระบบ
 * @param {Object} props - Props ของ component
 */
export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [token, setToken] = useState(localStorage.getItem('token'));
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // Check: โหลดข้อมูล user จาก localStorage เมื่อเริ่มต้น (Initial Load)
    const savedUser = localStorage.getItem('user');
    if (savedUser && token) {
      try {
        setUser(JSON.parse(savedUser));
      } catch (error) {
        console.error('Error parsing user data:', error);
      }
    }
    setLoading(false);
  }, [token]);

  /**
   * ฟังก์ชันเข้าสู่ระบบ
   * @param {string} username - ชื่อผู้ใช้
   * @param {string} password - รหัสผ่าน
   * @returns {Promise<Object>} ผลลัพธ์การ login { success, message? }
   */
  const login = async (username, password) => {
    try {
      const response = await authAPI.login(username, password);
      if (response.success) {
        const { data } = response;
        setToken(data.token);
        setUser(data);
        localStorage.setItem('token', data.token);
        localStorage.setItem('user', JSON.stringify(data));
        return { success: true };
      }
      return { success: false, message: response.message };
    } catch (error) {
      return {
        success: false,
        message: error.response?.data?.message || 'เกิดข้อผิดพลาดในการเข้าสู่ระบบ',
      };
    }
  };

  /**
   * ฟังก์ชันสมัครสมาชิก
   * @param {Object} userData - ข้อมูลผู้ใช้สำหรับสมัคร
   * @returns {Promise<Object>} ผลลัพธ์การสมัคร { success, message? }
   */
  const register = async (userData) => {
    try {
      const response = await authAPI.register(userData);
      if (response.success) {
        const { data } = response;
        setToken(data.token);
        setUser(data);
        localStorage.setItem('token', data.token);
        localStorage.setItem('user', JSON.stringify(data));
        return { success: true };
      }
      return { success: false, message: response.message };
    } catch (error) {
      return {
        success: false,
        message: error.message || error.response?.data?.message || 'เกิดข้อผิดพลาดในการสมัครสมาชิก',
      };
    }
  };

  /**
   * ฟังก์ชันออกจากระบบ
   * ล้างข้อมูลใน state และ localStorage
   */
  const logout = () => {
    setToken(null);
    setUser(null);
    localStorage.removeItem('token');
    localStorage.removeItem('user');
  };

  /**
   * อัปเดตข้อมูลผู้ใช้ใน State และ LocalStorage
   * @param {Object} userData - ข้อมูลผู้ใช้ใหม่
   */
  const updateUser = (userData) => {
    setUser(userData);
    localStorage.setItem('user', JSON.stringify(userData));
  };

  const value = {
    user,
    token,
    loading,
    login,
    register,
    logout,
    updateUser,
    isAuthenticated: !!token && !!user,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};



