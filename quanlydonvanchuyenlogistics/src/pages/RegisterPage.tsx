import React, { useState } from 'react';
import { nguoiDungApi } from '../api';
import { useNavigate } from 'react-router-dom';

const RegisterPage = () => {
  const navigate = useNavigate();
  const [form, setForm] = useState({
    hoTen: '', tenDangNhap: '', matKhau: '', confirmMatKhau: '',
    email: '', soDienThoai: '', diaChi: '',
  });
  const [loading, setLoading] = useState(false);
  const [error, setError]     = useState('');
  const [showPw, setShowPw]   = useState(false);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setForm(f => ({ ...f, [e.target.name]: e.target.value }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (!form.hoTen || !form.tenDangNhap || !form.matKhau) {
      setError('Vui lòng nhập đầy đủ thông tin bắt buộc!'); return;
    }
    if (form.matKhau !== form.confirmMatKhau) {
      setError('Mật khẩu xác nhận không khớp!'); return;
    }
    if (form.matKhau.length < 6) {
      setError('Mật khẩu phải có ít nhất 6 ký tự!'); return;
    }

    setLoading(true);
    try {
      await nguoiDungApi.create({
        hoTen:       form.hoTen,
        tenDangNhap: form.tenDangNhap,
        matKhau:     form.matKhau,
        email:       form.email       || '',
        soDienThoai: form.soDienThoai || '',
        diaChi:      form.diaChi      || '',
        vaiTro:      'KHACH',
        trangThai:   'HOAT_DONG',
      });
      alert('🎉 Đăng ký thành công! Hãy đăng nhập để bắt đầu.');
      navigate('/login');
    } catch (err: any) {
      setError(err?.response?.data?.message || 'Tên đăng nhập đã tồn tại hoặc có lỗi xảy ra!');
    } finally {
      setLoading(false);
    }
  };

  const Field = ({ label, name, type = 'text', placeholder, required = false }: any) => (
    <div className="form-group">
      <label className="form-label">{label}{required && <span className="required"> *</span>}</label>
      <input
        className="form-control"
        name={name}
        type={name === 'matKhau' || name === 'confirmMatKhau' ? (showPw ? 'text' : 'password') : type}
        placeholder={placeholder}
        value={(form as any)[name]}
        onChange={handleChange}
        autoComplete={name === 'matKhau' ? 'new-password' : name === 'confirmMatKhau' ? 'new-password' : undefined}
      />
    </div>
  );

  return (
    <div className="login-page">
      <div className="login-card" style={{ maxWidth: 480 }}>
        {/* Logo */}
        <div className="login-logo">
          <div className="login-logo-icon">📝</div>
          <h1>Đăng ký tài khoản</h1>
          <p>Tạo tài khoản khách hàng để sử dụng dịch vụ LogiTrack</p>
        </div>

        {/* Error */}
        {error && (
          <div className="login-error">
            <span>⚠️</span> {error}
          </div>
        )}

        <form onSubmit={handleSubmit}>
          {/* Thông tin cơ bản */}
          <div style={{ fontSize: 11, color: 'var(--text-muted)', fontWeight: 700, textTransform: 'uppercase', letterSpacing: 1, marginBottom: 10 }}>
            👤 Thông tin cá nhân
          </div>

          <Field label="Họ và tên"         name="hoTen"        placeholder="Nguyễn Văn A"     required />
          <Field label="Số điện thoại"      name="soDienThoai"  placeholder="0912345678" />
          <Field label="Email"              name="email"        placeholder="example@email.com" type="email" />
          <Field label="Địa chỉ"            name="diaChi"       placeholder="Số nhà, đường, quận..." />

          <div style={{ fontSize: 11, color: 'var(--text-muted)', fontWeight: 700, textTransform: 'uppercase', letterSpacing: 1, margin: '16px 0 10px' }}>
            🔐 Thông tin đăng nhập
          </div>

          <Field label="Tên đăng nhập" name="tenDangNhap" placeholder="vd: nguyenvana2024" required />

          <div className="form-group">
            <label className="form-label">Mật khẩu <span className="required">*</span></label>
            <div style={{ position: 'relative' }}>
              <input
                className="form-control"
                style={{ paddingRight: 42 }}
                name="matKhau"
                type={showPw ? 'text' : 'password'}
                placeholder="Ít nhất 6 ký tự..."
                value={form.matKhau}
                onChange={handleChange}
                autoComplete="new-password"
              />
              <button type="button" onClick={() => setShowPw(!showPw)}
                style={{ position: 'absolute', right: 10, top: '50%', transform: 'translateY(-50%)', background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text-muted)', fontSize: 14, padding: 4 }}>
                {showPw ? '🙈' : '👁️'}
              </button>
            </div>
          </div>

          <div className="form-group">
            <label className="form-label">Xác nhận mật khẩu <span className="required">*</span></label>
            <input
              className="form-control"
              name="confirmMatKhau"
              type={showPw ? 'text' : 'password'}
              placeholder="Nhập lại mật khẩu..."
              value={form.confirmMatKhau}
              onChange={handleChange}
              autoComplete="new-password"
              style={{ borderColor: form.confirmMatKhau && form.confirmMatKhau !== form.matKhau ? '#ef4444' : undefined }}
            />
            {form.confirmMatKhau && form.confirmMatKhau !== form.matKhau && (
              <div style={{ fontSize: 12, color: '#ef4444', marginTop: 4 }}>⚠ Mật khẩu không khớp</div>
            )}
          </div>

          <button
            className="btn btn-primary btn-lg"
            type="submit"
            disabled={loading}
            id="register-submit-btn"
            style={{ width: '100%', justifyContent: 'center', marginTop: 8 }}
          >
            {loading
              ? <><span className="spinner" style={{ width: 18, height: 18, borderWidth: 2 }} /> Đang tạo tài khoản...</>
              : '✅ Tạo tài khoản ngay'
            }
          </button>
        </form>

        {/* Back to login */}
        <div style={{ textAlign: 'center', marginTop: 16, paddingTop: 14, borderTop: '1px solid var(--card-border)' }}>
          <span style={{ fontSize: 13, color: 'var(--text-muted)' }}>Đã có tài khoản? </span>
          <button
            type="button"
            id="goto-login-btn"
            onClick={() => navigate('/login')}
            style={{
              background: 'none', border: 'none', cursor: 'pointer',
              color: 'var(--primary)', fontWeight: 700, fontSize: 13,
              textDecoration: 'underline', fontFamily: 'inherit',
            }}
          >
            Đăng nhập →
          </button>
        </div>
      </div>
    </div>
  );
};

export default RegisterPage;
