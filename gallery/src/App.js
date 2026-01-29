import React, { useEffect } from "react";
import { BrowserRouter as Router, Routes, Route } from "react-router-dom";
import { AuthProvider } from "./context/AuthContext";
import Home from "./pages/Home";
import Login from "./pages/Login";
import Signup from "./pages/Signup";
import Upload from "./pages/Upload";
import Favorites from "./pages/Favorites";
import Statistics from "./pages/Statistics";
import Popular from "./pages/Popular";
import Checkout from "./pages/Checkout";
import OrderConfirmation from "./pages/OrderConfirmation";
import Orders from "./pages/Orders";
import Profile from "./pages/Profile";
import TopUp from "./pages/TopUp";
import LandingPage from "./pages/LandingPage"; // Import LandingPage
import VerifyEmail from "./pages/VerifyEmail";
import "./App.css";

function App() {
  // Global Image Protection
  useEffect(() => {
    const handleContextMenu = (e) => {
      if (e.target.tagName === 'IMG') {
        e.preventDefault();
      }
    };

    document.addEventListener('contextmenu', handleContextMenu);

    // Cleanup listener on unmount
    return () => {
      document.removeEventListener('contextmenu', handleContextMenu);
    };
  }, []);

  return (
    <AuthProvider>
      <Router>
        <div className="app">
          <main className="app-main">
            <Routes>
              <Route path="/" element={<LandingPage />} /> {/* Set LandingPage as root */}
              <Route path="/home" element={<Home />} /> {/* Move Home to /home */}
              <Route path="/login" element={<Login />} />
              <Route path="/signup" element={<Signup />} />
              <Route path="/upload" element={<Upload />} />
              <Route path="/favorites" element={<Favorites />} />
              <Route path="/statistics" element={<Statistics />} />
              <Route path="/popular" element={<Popular />} />
              <Route path="/checkout" element={<Checkout />} />
              <Route path="/order-confirmation/:orderId" element={<OrderConfirmation />} />
              <Route path="/orders" element={<Orders />} />
              <Route path="/profile" element={<Profile />} />
              <Route path="/topup" element={<TopUp />} />
              <Route path="/verify-email" element={<VerifyEmail />} />
            </Routes>
          </main>
        </div>
      </Router>
    </AuthProvider>
  );
}

export default App;
