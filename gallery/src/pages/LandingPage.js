import React from "react";
import { useNavigate } from "react-router-dom";
import "./LandingPage.css";

/**
 * หน้า Landing Page (หน้าแรกก่อนเข้าสู่เว็บไซต์)
 */
function LandingPage() {
    const navigate = useNavigate();

    const handleEnterSite = () => {
        navigate("/home");
    };

    return (
        <div className="landing-page">
            <div className="landing-content">
                {/* Logo removed as it is now part of the background image */}

                <button className="enter-site-btn" onClick={handleEnterSite}>
                    <span>เข้าชมเว็บไซต์</span>
                    <div className="btn-icon">➔</div>
                </button>
            </div>

            <div className="landing-background">
                <div className="shape shape-1"></div>
                <div className="shape shape-2"></div>
                <div className="shape shape-3"></div>
            </div>
        </div>
    );
}

export default LandingPage;
