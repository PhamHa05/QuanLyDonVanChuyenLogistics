import React, { useEffect, useState, useCallback } from 'react';
import { useAuth } from '../context/AuthContext';
import { donVanChuyenApi } from '../api';
import { Package, DollarSign, Activity, CheckCircle, TrendingUp, Anchor } from 'lucide-react';
import { useNavigate } from 'react-router-dom';

const CustomerDashboardPage = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [data, setData] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);

  const fetchData = useCallback(async () => {
    if (!user?.soDienThoai) return;
    setLoading(true);
    try {
        const res = await donVanChuyenApi.search(1, 1000);
        const items = res.data.data || [];
        const myOrders = items.filter((d: any) => d.sdtNguoiGui === user.soDienThoai);
        setData(myOrders);
    } catch { setData([]); }
    finally { setLoading(false); }
  }, [user]);

  useEffect(() => { fetchData(); }, [fetchData]);

  const tongDonTao = data.length;
  const tongThanhCong = data.filter(d => d.trangThai === 'HOAN_THANH' || d.trangThai === 'DA_GIAO').length;
  const tongDangGiao = data.filter(d => d.trangThai === 'DANG_GIAO' || d.trangThai === 'CHO_LAY_HANG').length;
  
  const tongCODChoThanhToan = data
    .filter(d => d.trangThai !== 'THAT_BAI') // Giả định tính cả đơn đang giao
    .reduce((sum, item) => sum + (item.tienThuHo || 0), 0);

  const fmt = (n: number) => new Intl.NumberFormat('vi-VN').format(n || 0) + ' ₫';

  return (
    <div>
      <div className="page-header">
        <div className="page-header-inner">
          <div>
            <div className="page-breadcrumb">Trang chủ / <span>Shop Dashboard</span></div>
            <h1><Anchor style={{ display: 'inline', color: 'var(--primary)', marginRight: 10, verticalAlign: 'middle' }} size={28}/> Bảng tin kinh doanh</h1>
            <p>Xin chào Shop <b>{user?.hoTen}</b>! Dưới đây là thống kê tình hình gửi hàng của bạn.</p>
          </div>
          <button className="btn btn-primary" onClick={() => navigate('/admin/create-order')}>
             + LÊN ĐƠN MỚI
          </button>
        </div>
      </div>

      <div className="page-content">
        {loading ? (
           <div className="loading-wrap"><div className="spinner" /> Hãy chờ xíu, hệ thống đang tổng hợp dữ liệu...</div>
        ) : (
          <>
            <div className="stats-grid" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', marginBottom: 30 }}>
              <div className="stat-card primary">
                <div className="stat-card-top">
                  <div className="stat-icon blue"><Package size={20}/></div>
                  <span className="stat-trend up"><TrendingUp size={12}/> Đều tay</span>
                </div>
                <div className="stat-value">{tongDonTao}</div>
                <div className="stat-label">Tổng vận đơn của Shop</div>
              </div>
              
              <div className="stat-card success">
                <div className="stat-card-top">
                  <div className="stat-icon green"><CheckCircle size={20}/></div>
                  <span className="stat-trend up">Tích cực</span>
                </div>
                <div className="stat-value" style={{ color: '#34d399' }}>{tongThanhCong}</div>
                <div className="stat-label">Đơn giao thành công khách nhận</div>
              </div>
              
              <div className="stat-card warning">
                <div className="stat-card-top">
                  <div className="stat-icon yellow"><Activity size={20}/></div>
                  <span className="stat-trend flat">Đang chạy</span>
                </div>
                <div className="stat-value" style={{ color: '#fbbf24' }}>{tongDangGiao}</div>
                <div className="stat-label">Đơn hàng đang trung chuyển</div>
              </div>
              
              <div className="stat-card accent">
                <div className="stat-card-top">
                  <div className="stat-icon purple"><DollarSign size={20}/></div>
                  <span className="stat-trend up">Tiền bưu tá thu giùm</span>
                </div>
                <div className="stat-value" style={{ color: '#c084fc', fontSize: 24 }}>{fmt(tongCODChoThanhToan)}</div>
                <div className="stat-label">Tổng định mức COD (Thu hộ)</div>
              </div>
            </div>

            <div className="card" style={{ padding: 40, textAlign: 'center', background: 'linear-gradient(135deg, rgba(30, 41, 59, 0.4), rgba(51, 65, 85, 0.6))', borderRadius: 20 }}>
               <img src="https://cdn3d.iconscout.com/3d/premium/thumb/delivery-truck-4996229-4159676.png" width="160" alt="Truck" style={{opacity: 0.8, marginBottom: 20, animation: 'float 3s ease-in-out infinite'}} />
               <h2 style={{ fontSize: 28, fontWeight: 700, color: '#f1f5f9', marginBottom: 12 }}>Sẵn sàng mở rộng quy mô kinh doanh?</h2>
               <p style={{ color: '#94a3b8', fontSize: 16, lineHeight: 1.6, maxWidth: 600, margin: '0 auto 30px' }}>
                 LogiTrack luôn sát cánh hỗ trợ chủ Shop! Từ việc tra cứu hành trình tự động, lấy hàng tận nơi miễn phí, đến kiểm tra dòng tiền COD thu hộ một cách minh bạch, an toàn tuyệt đối.
               </p>
               <button className="btn btn-primary btn-lg" onClick={() => navigate('/admin/create-order')} style={{ padding: '0 32px', height: 48, borderRadius: 24, fontSize: 16 }}>
                 Tạo Vận Đơn Đầu Tiên Khởi Nghiệp
               </button>
            </div>
          </>
        )}
      </div>
      <style>{`
        @keyframes float {
          0% { transform: translateY(0px) }
          50% { transform: translateY(-10px) }
          100% { transform: translateY(0px) }
        }
      `}</style>
    </div>
  );
};

export default CustomerDashboardPage;
