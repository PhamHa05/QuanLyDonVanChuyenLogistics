import React from 'react';
import { useTheme } from '../context/ThemeContext';
import { Settings, Moon, Sun, Monitor, Minimize, Maximize, Bell, Activity, Eye } from 'lucide-react';

interface SettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
}

const SettingsModal: React.FC<SettingsModalProps> = ({ isOpen, onClose }) => {
  const { theme, setTheme, density, setDensity, reducedMotion, setReducedMotion, soundEnabled, setSoundEnabled, playUISound } = useTheme();

  if (!isOpen) return null;

  return (
    <div className="modal-overlay" onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <div className="modal" style={{ maxWidth: '500px' }}>
        <div className="modal-header">
          <h3 style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <Settings size={20} color="var(--primary)" /> Tùy chỉnh Giao diện & Hệ thống
          </h3>
          <button className="modal-close" onClick={onClose}>×</button>
        </div>
        <div className="modal-body">
          
          {/* Theme Settings */}
          <div className="settings-section">
            <h4 className="settings-title">Màu sắc giao diện</h4>
            <div className="theme-grid">
              <button className={`theme-btn ${theme === 'light' ? 'active' : ''}`} onClick={() => { setTheme('light'); playUISound('click'); }}>
                <Sun size={20} />
                <span>Sáng</span>
              </button>
              <button className={`theme-btn ${theme === 'dark' ? 'active' : ''}`} onClick={() => { setTheme('dark'); playUISound('click'); }}>
                <Moon size={20} />
                <span>Tối</span>
              </button>
              <button className={`theme-btn ${theme === 'dim' ? 'active' : ''}`} onClick={() => { setTheme('dim'); playUISound('click'); }}>
                <Eye size={20} />
                <span>Dịu mắt</span>
              </button>
              <button className={`theme-btn ${theme === 'system' ? 'active' : ''}`} onClick={() => { setTheme('system'); playUISound('click'); }}>
                <Monitor size={20} />
                <span>Hệ thống</span>
              </button>
            </div>
          </div>

          {/* Density Settings */}
          <div className="settings-section">
            <h4 className="settings-title">Mật độ hiển thị</h4>
            <div className="theme-grid">
              <button className={`theme-btn ${density === 'comfortable' ? 'active' : ''}`} onClick={() => { setDensity('comfortable'); playUISound('click'); }}>
                <Maximize size={20} />
                <span>Thoải mái</span>
              </button>
              <button className={`theme-btn ${density === 'compact' ? 'active' : ''}`} onClick={() => { setDensity('compact'); playUISound('click'); }}>
                <Minimize size={20} />
                <span>Thu gọn</span>
              </button>
            </div>
            <p className="settings-desc">Chế độ "Thu gọn" giúp hiển thị nhiều dữ liệu hơn trên màn hình (đặc biệt hữu ích cho Admin/Điều phối).</p>
          </div>

          {/* Other Settings */}
          <div className="settings-section">
            <h4 className="settings-title">Tùy chọn khác</h4>
            
            <div className="setting-toggle-row">
              <div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontWeight: 500, color: 'var(--text-primary)' }}><Activity size={16}/> Giảm hiệu ứng chuyển động</div>
                <div className="settings-desc" style={{ marginTop: 4 }}>Tắt các hiệu ứng hoạt hình để tiết kiệm tài nguyên.</div>
              </div>
              <label className="toggle-switch">
                <input type="checkbox" checked={reducedMotion} onChange={(e) => { setReducedMotion(e.target.checked); playUISound('click'); }} />
                <span className="slider round"></span>
              </label>
            </div>

            <div className="setting-toggle-row" style={{ marginTop: 16 }}>
              <div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontWeight: 500, color: 'var(--text-primary)' }}><Bell size={16}/> Âm thanh hệ thống</div>
                <div className="settings-desc" style={{ marginTop: 4 }}>Phát âm thanh khi click hoặc có thông báo mới.</div>
              </div>
              <label className="toggle-switch">
                <input type="checkbox" checked={soundEnabled} onChange={(e) => { setSoundEnabled(e.target.checked); if(e.target.checked) playUISound('success'); }} />
                <span className="slider round"></span>
              </label>
            </div>
          </div>

        </div>
        <div className="modal-footer">
          <button className="btn btn-primary" onClick={onClose}>Đóng</button>
        </div>
      </div>

      <style>{`
        .settings-section {
          margin-bottom: 24px;
        }
        .settings-section:last-child {
          margin-bottom: 0;
        }
        .settings-title {
          font-size: 14px;
          font-weight: 600;
          color: var(--text-muted);
          text-transform: uppercase;
          letter-spacing: 0.5px;
          margin-bottom: 12px;
        }
        .settings-desc {
          font-size: 13px;
          color: var(--text-muted);
          margin-top: 8px;
        }
        .theme-grid {
          display: grid;
          grid-template-columns: repeat(auto-fit, minmax(100px, 1fr));
          gap: 12px;
        }
        .theme-btn {
          display: flex;
          flex-direction: column;
          align-items: center;
          gap: 8px;
          padding: 16px;
          background: var(--card-bg2);
          border: 2px solid var(--card-border);
          border-radius: 12px;
          color: var(--text-secondary);
          cursor: pointer;
          transition: var(--transition-s);
        }
        .theme-btn:hover {
          border-color: var(--card-border2);
          background: var(--card-bg);
        }
        .theme-btn.active {
          border-color: var(--primary);
          color: var(--primary);
          background: rgba(99,102,241,0.05);
        }
        
        .setting-toggle-row {
          display: flex;
          justify-content: space-between;
          align-items: center;
          padding: 12px 16px;
          background: var(--card-bg2);
          border-radius: 12px;
          border: 1px solid var(--card-border);
        }

        /* Toggle Switch CSS */
        .toggle-switch {
          position: relative;
          display: inline-block;
          width: 44px;
          height: 24px;
        }
        .toggle-switch input {
          opacity: 0;
          width: 0;
          height: 0;
        }
        .slider {
          position: absolute;
          cursor: pointer;
          top: 0; left: 0; right: 0; bottom: 0;
          background-color: var(--card-border2);
          transition: .3s;
        }
        .slider:before {
          position: absolute;
          content: "";
          height: 18px;
          width: 18px;
          left: 3px;
          bottom: 3px;
          background-color: white;
          transition: .3s;
        }
        input:checked + .slider {
          background-color: var(--primary);
        }
        input:checked + .slider:before {
          transform: translateX(20px);
        }
        .slider.round {
          border-radius: 24px;
        }
        .slider.round:before {
          border-radius: 50%;
        }
      `}</style>
    </div>
  );
};

export default SettingsModal;
