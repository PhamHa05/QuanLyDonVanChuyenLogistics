import React, { useState } from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { Settings } from 'lucide-react';
import SettingsModal from './SettingsModal';

const ROLE_INFO: Record<string, { label: string; color: string }> = {
  ADMIN:      { label: 'Quản trị viên',  color: 'var(--accent)' },
  DIEU_PHOI:  { label: 'Điều phối viên', color: 'var(--info)' },
  TAI_XE:     { label: 'Tài xế',         color: 'var(--success)' },
  KHACH:      { label: 'Khách hàng',     color: 'var(--warning)' },
};

const Sidebar = () => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [showSettings, setShowSettings] = useState(false);
  const role = ROLE_INFO[user?.vaiTro || ''] || { label: user?.vaiTro || '', color: '#8b9ec4' };

  let NAV_ITEMS: any[] = [];
  if (user?.vaiTro === 'ADMIN') {
    NAV_ITEMS = [
      { path: '/app',               icon: '📊', label: 'Tổng quan'       },
      { path: '/app/dieu-phoi',     icon: '🎯', label: 'Trạm điều phối'  },
      { path: '/app/don-van-chuyen', icon: '📦', label: 'Đơn vận chuyển'  },
      { path: '/app/tai-xe',         icon: '🚗', label: 'Tài xế'           },
      { path: '/app/tuyen-duong',    icon: '🗺️', label: 'Tuyến đường'      },
      { path: '/app/cod',            icon: '💰', label: 'Đối soát COD'     },
      { path: '/app/nguoi-dung',     icon: '👥', label: 'Người dùng'       },
    ];
  } else if (user?.vaiTro === 'DIEU_PHOI') {
    NAV_ITEMS = [
      { path: '/app',               icon: '📊', label: 'Tổng quan'       },
      { path: '/app/don-van-chuyen', icon: '📦', label: 'Đơn hàng (Kho)'  },
      { path: '/app/tuyen-duong',    icon: '🗺️', label: 'Lập tuyến'      },
      { path: '/app/tai-xe',         icon: '🚗', label: 'Quản lý Tài xế'   },
    ];
  } else if (user?.vaiTro === 'TAI_XE') {
    NAV_ITEMS = [
      { path: '/app',                icon: '🚗', label: 'Nhiệm vụ chuyến' },
      { path: '/app/tuyen-duong',    icon: '🗺️', label: 'Bản đồ tuyến'    },
      { path: '/app/cod',            icon: '💰', label: 'Nộp tiền thu hộ' },
    ];
  } else if (user?.vaiTro === 'KHACH') {
    NAV_ITEMS = [
        { path: '/app',               icon: '📊', label: 'Tổng quan'       },
        { path: '/app/my-orders',     icon: '📦', label: 'Đơn hàng của tôi' },
        { path: '/app/create-order',  icon: '➕', label: 'Tạo đơn mới'      },
    ];
  } else {
    NAV_ITEMS = [ { path: '/app', icon: '📊', label: 'Tổng quan' } ];
  }

  const handleLogout = () => {
    if (window.confirm('Bạn có muốn đăng xuất không?')) {
      logout();
      navigate('/login');
    }
  };

  return (
    <aside className="sidebar">
      {/* Logo */}
      <div className="sidebar-logo">
        <div className="status-dot" title="Hệ thống đang hoạt động" />
        <div className="sidebar-logo-inner">
          <div className="sidebar-logo-icon">🚚</div>
          <div className="sidebar-logo-text">
            <h2>LogiTrack</h2>
            <p>Quản lý vận chuyển</p>
          </div>
        </div>
      </div>

      {/* Nav */}
      <nav className="sidebar-nav">
        <div className="nav-section-title">Menu chính</div>
        {NAV_ITEMS.map(item => (
          <NavLink
            key={item.path}
            to={item.path}
            end={item.path === '/app'}
            className={({ isActive }) => `nav-item${isActive ? ' active' : ''}`}
          >
            <span className="nav-icon">{item.icon}</span>
            {item.label}
          </NavLink>
        ))}

        <hr className="sidebar-divider" />
        <div className="nav-section-title">Hệ thống</div>
        <div style={{ padding: '8px 12px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 6 }}>
            <span style={{ fontSize: 10, color: 'var(--success)' }}>●</span>
            <span style={{ fontSize: 12, color: 'var(--success)', fontWeight: 500 }}>API Online</span>
          </div>
          <div style={{ fontSize: 11, color: 'var(--text-muted)', lineHeight: 1.8 }}>
            Phiên bản: <strong style={{ color: 'var(--text-secondary)' }}>v2.0</strong><br/>
            DBMS: <strong style={{ color: 'var(--text-secondary)' }}>SQL Server</strong>
          </div>
        </div>
      </nav>

      {/* User Info */}
      <div className="sidebar-user">
        <div className="avatar">
          {user?.hoTen?.[0]?.toUpperCase() || 'U'}
        </div>
        <div className="sidebar-user-info">
          <div className="name">{user?.hoTen || 'Người dùng'}</div>
          <div className="role" style={{ color: role.color }}>{role.label}</div>
        </div>
        <button
          className="logout-btn"
          title="Cài đặt"
          onClick={() => setShowSettings(true)}
          style={{ background: 'transparent', border: 'none', color: 'var(--text-secondary)', cursor: 'pointer', padding: '4px', display: 'flex', alignItems: 'center' }}
        >
          <Settings size={18} />
        </button>
        <button
          className="logout-btn"
          title="Đăng xuất"
          onClick={handleLogout}
          id="sidebar-logout-btn"
        >
          ⬡
        </button>
      </div>

      <SettingsModal isOpen={showSettings} onClose={() => setShowSettings(false)} />
    </aside>
  );
};

export default Sidebar;
