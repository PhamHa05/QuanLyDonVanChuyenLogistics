import React, { useState } from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { Package, User, LogOut, Home, Settings } from 'lucide-react';
import SettingsModal from './SettingsModal';

const CustomerHeader = () => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [showSettings, setShowSettings] = useState(false);

  const handleLogout = () => {
    if (window.confirm('Bạn có muốn đăng xuất không?')) {
      logout();
      navigate('/login');
    }
  };

  return (
    <header className="customer-header">
      <div className="customer-header-inner">
        {/* Logo */}
        <div className="header-logo" onClick={() => navigate('/app')}>
          <div className="header-logo-icon">🚚</div>
          <h2>LogiTrack</h2>
        </div>

        {/* Navigation */}
        <nav className="header-nav">
          <NavLink to="/app" end className={({ isActive }) => `header-nav-item${isActive ? ' active' : ''}`}>
            <Home size={18} /> Trang chủ
          </NavLink>
          <NavLink to="/app/my-orders" className={({ isActive }) => `header-nav-item${isActive ? ' active' : ''}`}>
            <Package size={18} /> Đơn của tôi
          </NavLink>
          <button className="btn btn-primary btn-sm header-create-btn" onClick={() => navigate('/app/create-order')}>
            + Tạo đơn mới
          </button>
        </nav>

        {/* User Actions */}
        <div className="header-user">
          <button className="btn btn-secondary btn-icon" onClick={() => setShowSettings(true)} title="Cài đặt hệ thống" style={{ background: 'transparent', border: 'none', color: 'var(--text-secondary)' }}>
            <Settings size={20} />
          </button>
          <div className="user-profile">
            <div className="user-avatar">{user?.hoTen?.[0]?.toUpperCase() || 'U'}</div>
            <span className="user-name">{user?.hoTen || 'Khách hàng'}</span>
          </div>
          <button className="btn btn-secondary btn-icon" onClick={handleLogout} title="Đăng xuất">
            <LogOut size={18} />
          </button>
        </div>
      </div>
      
      <SettingsModal isOpen={showSettings} onClose={() => setShowSettings(false)} />

      <style>{`
        .customer-header {
          background: var(--card-bg);
          border-bottom: 1px solid var(--card-border);
          position: sticky;
          top: 0;
          z-index: 1000;
          box-shadow: 0 2px 10px rgba(0,0,0,0.02);
        }
        .customer-header-inner {
          max-width: 1200px;
          margin: 0 auto;
          display: flex;
          align-items: center;
          justify-content: space-between;
          padding: 0 24px;
          height: 70px;
        }
        .header-logo {
          display: flex;
          align-items: center;
          gap: 12px;
          cursor: pointer;
        }
        .header-logo-icon {
          width: 36px; height: 36px;
          border-radius: 8px;
          background: linear-gradient(135deg, var(--primary), var(--accent));
          color: white;
          display: flex; align-items: center; justify-content: center;
          font-size: 18px;
          box-shadow: 0 4px 10px rgba(99,102,241,0.3);
        }
        .header-logo h2 {
          font-size: 20px;
          font-weight: 800;
          background: linear-gradient(135deg, var(--primary), var(--secondary));
          -webkit-background-clip: text;
          -webkit-text-fill-color: transparent;
          margin: 0;
        }
        .header-nav {
          display: flex;
          align-items: center;
          gap: 20px;
        }
        .header-nav-item {
          display: flex;
          align-items: center;
          gap: 8px;
          color: var(--text-secondary);
          font-weight: 600;
          font-size: 14.5px;
          text-decoration: none;
          padding: 8px 12px;
          border-radius: 8px;
          transition: var(--transition-s);
        }
        .header-nav-item:hover {
          color: var(--primary);
          background: rgba(99,102,241,0.05);
        }
        .header-nav-item.active {
          color: var(--primary);
          background: rgba(99,102,241,0.1);
        }
        .header-create-btn {
          margin-left: 10px;
          border-radius: 20px;
          padding: 8px 16px;
        }
        .header-user {
          display: flex;
          align-items: center;
          gap: 16px;
        }
        .user-profile {
          display: flex;
          align-items: center;
          gap: 10px;
        }
        .user-avatar {
          width: 36px; height: 36px;
          border-radius: 50%;
          background: rgba(99,102,241,0.15);
          color: var(--primary);
          display: flex; align-items: center; justify-content: center;
          font-weight: 700;
          font-size: 14px;
        }
        .user-name {
          font-weight: 600;
          color: var(--text-primary);
          font-size: 14px;
        }
        .btn-icon:hover {
          color: var(--primary) !important;
          background: rgba(99,102,241,0.05) !important;
        }
      `}</style>
    </header>
  );
};

export default CustomerHeader;
