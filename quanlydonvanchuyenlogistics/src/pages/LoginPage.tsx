import React, { useState } from 'react';
import { nguoiDungApi } from '../api';
import { useAuth } from '../context/AuthContext';

const LoginPage = () => {
  const { login } = useAuth();
  const [form, setForm] = useState({ tenDangNhap: '', matKhau: '' });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [showPw, setShowPw] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.tenDangNhap || !form.matKhau) {
      setError('Vui lòng nhập đầy đủ tài khoản và mật khẩu!');
      return;
    }
    setLoading(true); setError('');
    try {
      const res = await nguoiDungApi.login(form.tenDangNhap, form.matKhau);
      login(res.data);
    } catch (err: any) {
      setError(err.response?.data?.message || 'Tài khoản hoặc mật khẩu không đúng!');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="login-page">
      <div className="login-card">
        {/* Logo */}
        <div className="login-logo">
          <div className="login-logo-icon">🚚</div>
          <h1>LogiTrack</h1>
          <p>Hệ thống quản lý đơn vận chuyển Logistics</p>
        </div>

        {/* Error */}
        {error && (
          <div className="login-error">
            <span>⚠️</span> {error}
          </div>
        )}

        {/* Form */}
        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label className="form-label">Tên đăng nhập</label>
            <div style={{ position: 'relative' }}>
              <span style={{
                position: 'absolute', left: 12, top: '50%',
                transform: 'translateY(-50%)', color: 'var(--text-muted)',
                fontSize: 16, pointerEvents: 'none'
              }}>👤</span>
              <input
                className="form-control"
                style={{ paddingLeft: 38 }}
                type="text"
                placeholder="Nhập tên đăng nhập..."
                value={form.tenDangNhap}
                id="login-username"
                autoComplete="username"
                onChange={e => setForm({ ...form, tenDangNhap: e.target.value })}
              />
            </div>
          </div>

          <div className="form-group">
            <label className="form-label">Mật khẩu</label>
            <div style={{ position: 'relative' }}>
              <span style={{
                position: 'absolute', left: 12, top: '50%',
                transform: 'translateY(-50%)', color: 'var(--text-muted)',
                fontSize: 15, pointerEvents: 'none'
              }}>🔒</span>
              <input
                className="form-control"
                style={{ paddingLeft: 38, paddingRight: 42 }}
                type={showPw ? 'text' : 'password'}
                placeholder="Nhập mật khẩu..."
                value={form.matKhau}
                id="login-password"
                autoComplete="current-password"
                onChange={e => setForm({ ...form, matKhau: e.target.value })}
              />
              <button
                type="button"
                onClick={() => setShowPw(!showPw)}
                style={{
                  position: 'absolute', right: 10, top: '50%',
                  transform: 'translateY(-50%)',
                  background: 'none', border: 'none', cursor: 'pointer',
                  color: 'var(--text-muted)', fontSize: 14, padding: 4,
                }}
              >
                {showPw ? '🙈' : '👁️'}
              </button>
            </div>
          </div>

          <button
            className="btn btn-primary btn-lg"
            type="submit"
            disabled={loading}
            id="login-submit-btn"
            style={{ width: '100%', justifyContent: 'center', marginTop: 8 }}
          >
            {loading
              ? <><span className="spinner" style={{ width: 18, height: 18, borderWidth: 2 }} /> Đang đăng nhập...</>
              : '🔐 Đăng nhập'
            }
          </button>
        </form>

        {/* Demo accounts */}
        <div style={{
          marginTop: 22,
          padding: '14px',
          background: 'rgba(99,102,241,0.06)',
          border: '1px solid rgba(99,102,241,0.18)',
          borderRadius: 'var(--radius-sm)',
        }}>
          <p style={{ fontSize: 11, color: 'var(--text-muted)', marginBottom: 8, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.5px' }}>
            📌 Tài khoản demo — nhấn để điền nhanh
          </p>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
            {[
              { role: '👑 Admin', user: 'admin', pw: '123456', color: '#c084fc' },
              { role: '📋 Điều phối', user: 'dieuphoi01', pw: 'dieuphoi123', color: '#38bdf8' },
            ].map(acc => (
              <button
                key={acc.user}
                type="button"
                id={`demo-${acc.user}`}
                onClick={() => setForm({ tenDangNhap: acc.user, matKhau: acc.pw })}
                style={{
                  background: 'var(--card-bg2)',
                  border: '1px solid var(--card-border2)',
                  borderRadius: 'var(--radius-xs)',
                  padding: '8px 10px',
                  cursor: 'pointer',
                  textAlign: 'left',
                  fontFamily: 'Inter, sans-serif',
                  transition: 'all 0.15s',
                }}
              >
                <div style={{ fontSize: 10.5, color: acc.color, marginBottom: 3, fontWeight: 600 }}>{acc.role}</div>
                <div style={{ fontSize: 12, color: 'var(--text-primary)', fontWeight: 600 }}>{acc.user}</div>
                <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>{acc.pw}</div>
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};

export default LoginPage;
