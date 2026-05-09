import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Search, MapPin, Truck, CheckCircle, Package, ArrowRight, Activity, Calendar } from 'lucide-react';
import { donVanChuyenApi, suKienTrangThaiApi } from '../api';

const PublicTrackingPage = () => {
  const navigate = useNavigate();
  const [trackingCode, setTrackingCode] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [order, setOrder] = useState<any>(null);
  const [events, setEvents] = useState<any[]>([]);

  const handleSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!trackingCode.trim()) return;
    
    setLoading(true);
    setError('');
    setOrder(null);
    setEvents([]);

    try {
      // 1. Tìm đơn hàng mising maVanDon
      const res = await donVanChuyenApi.search(1, 10, trackingCode);
      const items = res.data?.data || [];
      
      // Lọc chính xác mã vận đơn
      const foundOrder = items.find((o: any) => o.maVanDon.toLowerCase() === trackingCode.toLowerCase());
      
      if (!foundOrder) {
        setError(`Không tìm thấy vận đơn mang mã "${trackingCode}". Vui lòng kiểm tra lại!`);
        return;
      }
      
      setOrder(foundOrder);
      
      // 2. Lấy lịch sử sự kiện
      try {
        const hRes = await suKienTrangThaiApi.getHistory(foundOrder.id);
        const evs = hRes.data || [];
        // Sắp xếp sự kiện mới nhất lên đầu
        evs.sort((a: any, b: any) => new Date(b.thoiGianSuKien).getTime() - new Date(a.thoiGianSuKien).getTime());
        setEvents(evs);
      } catch (err) {
        console.error('Lỗi khi tải lịch sử', err);
      }
      
    } catch (err) {
      setError('Lỗi kết nối máy chủ. Vui lòng thử lại sau!');
    } finally {
      setLoading(false);
    }
  };

  const getStatusIcon = (status: string) => {
    if (status?.includes('CHO_LAY_HANG')) return <Package size={24} color="#f59e0b" />;
    if (status?.includes('DANG_GIAO')) return <Truck size={24} color="#3b82f6" />;
    if (status?.includes('HOAN_THANH')) return <CheckCircle size={24} color="#10b981" />;
    if (status?.includes('THAT_BAI')) return <Activity size={24} color="#ef4444" />;
    return <Activity size={24} color="#9ca3af" />;
  };

  const statusLabel = (status: string) => {
    const s = status || '';
    if (s.includes('CHO_LAY_HANG')) return <span style={{ color: '#f59e0b', fontWeight: 600 }}>Chờ lầy hàng</span>;
    if (s.includes('DA_LAY_HANG')) return <span style={{ color: '#3b82f6', fontWeight: 600 }}>Đã lấy hàng</span>;
    if (s.includes('DANG_GIAO')) return <span style={{ color: '#3b82f6', fontWeight: 600 }}>Đang vận chuyển</span>;
    if (s.includes('HOAN_THANH') || s.includes('GIAO_THANH_CONG')) return <span style={{ color: '#10b981', fontWeight: 600 }}>Giao thành công</span>;
    if (s.includes('THAT_BAI')) return <span style={{ color: '#ef4444', fontWeight: 600 }}>Giao thất bại</span>;
    return <span>{status}</span>;
  };

  return (
    <div style={{ minHeight: '100vh', background: 'var(--dark-bg)', color: 'var(--text-primary)', fontFamily: 'Inter, sans-serif' }}>
      {/* Header */}
      <header style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '20px 6%', background: 'var(--card-bg)', borderBottom: '1px solid var(--card-border)' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <div style={{ background: 'linear-gradient(135deg, #3b82f6, #8b5cf6)', width: 40, height: 40, borderRadius: 10, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <Truck size={24} color="white" />
          </div>
          <h1 style={{ fontSize: 22, fontWeight: 700, margin: 0, letterSpacing: '-0.5px' }}>LogiTrack Express</h1>
        </div>
        <button 
          onClick={() => navigate('/app')}
          style={{ background: 'transparent', border: '1px solid var(--card-border2)', color: 'var(--text-secondary)', padding: '8px 16px', borderRadius: 6, cursor: 'pointer', transition: 'all 0.2s', display: 'flex', alignItems: 'center', gap: 8 }}
          onMouseOver={e => e.currentTarget.style.background = 'var(--card-bg2)'}
          onMouseOut={e => e.currentTarget.style.background = 'transparent'}
        >
          <Search size={16} /> Đăng nhập Quản trị
        </button>
      </header>

      {/* Hero Search Section */}
      <main style={{ padding: '60px 20px', display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
        <div style={{ textAlign: 'center', maxWidth: 640, marginBottom: 40 }}>
          <h2 style={{ fontSize: 42, fontWeight: 800, margin: '0 0 16px 0', background: 'linear-gradient(to right, #2563eb, #7c3aed)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent' }}>
            Tra cứu hành trình đơn hàng
          </h2>
          <p style={{ fontSize: 16, color: 'var(--text-secondary)', lineHeight: 1.6 }}>
            Nhập mã vận đơn của bạn (VD: WB001, LOGI123) để theo dõi trạng thái giao hàng mới nhất từ hệ thống của chúng tôi.
          </p>
        </div>

        <form onSubmit={handleSearch} style={{ width: '100%', maxWidth: 580, position: 'relative' }}>
          <input 
            type="text" 
            placeholder="Nhập mã vận đơn (VD: WB001)..."
            value={trackingCode}
            onChange={e => setTrackingCode(e.target.value)}
            style={{ 
               width: '100%', padding: '18px 24px', paddingRight: 160,
               fontSize: 18, background: 'var(--card-bg)', border: '2px solid var(--card-border2)', borderRadius: 16,
               color: 'var(--text-primary)', outline: 'none', transition: 'border-color 0.2s',
               boxShadow: '0 10px 25px -5px rgba(0, 0, 0, 0.05)'
            }}
            onFocus={e => e.currentTarget.style.borderColor = '#3b82f6'}
            onBlur={e => e.currentTarget.style.borderColor = 'var(--card-border2)'}
          />
          <button 
            type="submit"
            disabled={loading}
            style={{ 
              position: 'absolute', right: 8, top: 8, bottom: 8,
              background: '#3b82f6', color: '#fff', border: 'none', borderRadius: 10,
              padding: '0 24px', fontSize: 16, fontWeight: 600, cursor: 'pointer',
              display: 'flex', alignItems: 'center', gap: 8,
              transition: 'all 0.2s', opacity: loading ? 0.7 : 1
            }}
          >
            {loading ? <Activity className="spinner" size={18} style={{ animation: 'spin 1s linear infinite' }}/> : <Search size={18} />}
            TRA CỨU
          </button>
        </form>

        {error && (
          <div style={{ marginTop: 30, background: 'rgba(239, 68, 68, 0.1)', color: '#f87171', padding: '16px 24px', borderRadius: 12, border: '1px solid rgba(239, 68, 68, 0.2)', display: 'flex', alignItems: 'center', gap: 12 }}>
            <Activity size={20} />
            {error}
          </div>
        )}

        {/* Tracking Result */}
        {order && (
          <div style={{ marginTop: 50, width: '100%', maxWidth: 800, background: 'var(--card-bg)', borderRadius: 20, border: '1px solid var(--card-border)', overflow: 'hidden', boxShadow: '0 20px 40px -10px rgba(0,0,0,0.1)' }}>
            
            {/* Order Status Header */}
            <div style={{ padding: 30, background: 'var(--card-bg2)', borderBottom: '1px solid var(--card-border)', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 20 }}>
              <div>
                <div style={{ fontSize: 13, color: 'var(--text-muted)', marginBottom: 6, textTransform: 'uppercase', letterSpacing: 1 }}>Mã Vận Đơn</div>
                <div style={{ fontSize: 24, fontWeight: 700, display: 'flex', alignItems: 'center', gap: 10 }}>
                  {order.maVanDon} <span style={{ padding: '4px 10px', background: 'rgba(59, 130, 246, 0.1)', color: '#60a5fa', fontSize: 12, borderRadius: 20, fontWeight: 600 }}>Tuyến {order.tuyenDuongId || 'Chưa gán'}</span>
                </div>
              </div>
              <div style={{ textAlign: 'right' }}>
                <div style={{ fontSize: 13, color: 'var(--text-muted)', marginBottom: 6, textTransform: 'uppercase', letterSpacing: 1 }}>Trạng Thái Hiện Tại</div>
                <div style={{ fontSize: 22, display: 'flex', alignItems: 'center', gap: 8, justifyContent: 'flex-end' }}>
                  {getStatusIcon(order.trangThai)} {statusLabel(order.trangThai)}
                </div>
              </div>
            </div>

            {/* Address Info */}
            <div style={{ display: 'grid', gridTemplateColumns: '1fr auto 1fr', gap: 20, padding: 30, borderBottom: '1px solid var(--card-border)' }}>
              <div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, color: 'var(--text-muted)', marginBottom: 12 }}><MapPin size={18} /> Gửi từ</div>
                <div style={{ fontWeight: 600, fontSize: 16, marginBottom: 4 }}>{order.tenNguoiGui}</div>
                <div style={{ color: 'var(--text-secondary)', fontSize: 14, lineHeight: 1.5 }}>{order.diaChiLayHang}</div>
                <div style={{ color: 'var(--text-muted)', fontSize: 13, marginTop: 4 }}>SĐT: {order.sdtNguoiGui?.slice(0, -3) + '***'}</div>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', color: 'var(--text-muted)' }}>
                <ArrowRight size={32} />
              </div>
              <div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, color: 'var(--text-muted)', marginBottom: 12 }}><MapPin size={18} /> Giao đến</div>
                <div style={{ fontWeight: 600, fontSize: 16, marginBottom: 4 }}>{order.tenNguoiNhan}</div>
                <div style={{ color: 'var(--text-secondary)', fontSize: 14, lineHeight: 1.5 }}>{order.diaChiGiaoHang}</div>
                <div style={{ color: 'var(--text-muted)', fontSize: 13, marginTop: 4 }}>SĐT: {order.sdtNguoiNhan?.slice(0, -3) + '***'}</div>
              </div>
            </div>

            {/* Timeline */}
            <div style={{ padding: 40 }}>
              <h3 style={{ fontSize: 18, fontWeight: 600, marginBottom: 30, display: 'flex', alignItems: 'center', gap: 10 }}>
                <Activity size={20} color="#8b5cf6" /> Lịch sử hành trình
              </h3>
              
              <div style={{ position: 'relative' }}>
                {events.length === 0 ? (
                  <div style={{ color: 'var(--text-muted)', fontStyle: 'italic', textAlign: 'center', padding: 20 }}>Đơn hàng này chưa có sự kiện lịch sử nào.</div>
                ) : (
                  events.map((ev, idx) => {
                    const isLast = idx === events.length - 1;
                    const date = new Date(ev.thoiGianSuKien);
                    return (
                      <div key={ev.id} style={{ display: 'flex', gap: 24, position: 'relative', paddingBottom: isLast ? 0 : 36 }}>
                        {/* Timeline Line */}
                        {!isLast && <div style={{ position: 'absolute', left: 8, top: 24, bottom: -8, width: 2, background: idx === 0 ? '#3b82f6' : 'var(--card-border)' }} />}
                        
                        {/* Timeline Dot */}
                        <div style={{ position: 'relative', zIndex: 2, width: 18, height: 18, borderRadius: '50%', background: idx === 0 ? '#3b82f6' : 'var(--card-bg2)', border: `4px solid ${idx === 0 ? 'rgba(59, 130, 246, 0.3)' : 'var(--card-border)'}`, marginTop: 2, flexShrink: 0 }} />
                        
                        <div style={{ flex: 1 }}>
                          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 6 }}>
                            <div style={{ fontWeight: 600, color: idx === 0 ? 'var(--text-primary)' : 'var(--text-secondary)', fontSize: 15 }}>
                              {statusLabel(ev.trangThaiMoi)}
                            </div>
                            <div style={{ display: 'flex', alignItems: 'center', gap: 6, color: 'var(--text-muted)', fontSize: 13 }}>
                              <Calendar size={12} />
                              {date.toLocaleString('vi-VN')}
                            </div>
                          </div>
                          <div style={{ color: 'var(--text-muted)', fontSize: 14 }}>
                            {ev.ghiChu || 'Cập nhật hệ thống: Chuyển trạng thái'}
                          </div>
                          {ev.urlChuKy && (
                            <div style={{ marginTop: 12 }}>
                              <a href={ev.urlChuKy} target="_blank" rel="noreferrer" style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: 12, padding: '6px 12px', background: 'rgba(16, 185, 129, 0.1)', color: '#10b981', borderRadius: 6, textDecoration: 'none' }}>
                                <CheckCircle size={14} /> Xem chữ ký người nhận
                              </a>
                            </div>
                          )}
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            </div>

          </div>
        )}
      </main>
    </div>
  );
};

export default PublicTrackingPage;
