import React, { useEffect, useState, useCallback } from 'react';
import { useAuth } from '../context/AuthContext';
import { donVanChuyenApi } from '../api';
import { Package, Search, MapPin, Truck, ChevronRight } from 'lucide-react';
import { useNavigate } from 'react-router-dom';

const CustomerDashboardPage = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [data, setData] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');

  const fetchData = useCallback(async () => {
    if (!user?.soDienThoai) return;
    setLoading(true);
    try {
        // Lấy danh sách đơn hàng từ API
        const res = await donVanChuyenApi.search(1, 100);
        const items = res.data.data || [];
        // Lọc dữ liệu theo phân quyền: Chỉ hiển thị đơn hàng liên quan đến số điện thoại user
        const myOrders = items.filter((d: any) => d.sdtNguoiGui === user.soDienThoai || d.sdtNguoiNhan === user.soDienThoai);
        setData(myOrders.sort((a: any, b: any) => b.id - a.id));
    } catch { setData([]); }
    finally { setLoading(false); }
  }, [user]);

  useEffect(() => { fetchData(); }, [fetchData]);

  const recentOrders = data.slice(0, 3);
  const activeOrdersCount = data.filter(d => d.trangThai === 'DANG_GIAO' || d.trangThai === 'CHO_LAY_HANG').length;

  return (
    <div className="customer-dashboard">
      {/* Hero Section */}
      <div className="hero-section">
        <div className="hero-content">
          <h1>Giao hàng nhanh chóng,<br />An tâm mọi nẻo đường.</h1>
          <p>Xin chào <b>{user?.hoTen}</b>! Trải nghiệm dịch vụ vận chuyển chuyên nghiệp và theo dõi đơn hàng của bạn theo thời gian thực.</p>

          <div className="hero-search">
            <div className="search-input-wrap large-search">
              <span className="icon"><Search size={20} /></span>
              <input
                className="search-input"
                placeholder="Nhập mã vận đơn (VD: LOGI-123)..."
                value={searchTerm}
                onChange={e => setSearchTerm(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && navigate(`/app/my-orders${searchTerm ? `?search=${searchTerm}` : ''}`)}
              />
              <button className="btn btn-primary" onClick={() => navigate(`/app/my-orders${searchTerm ? `?search=${searchTerm}` : ''}`)}>Tra cứu</button>
            </div>
          </div>
        </div>
        <div className="hero-image">
          <img src="https://cdn3d.iconscout.com/3d/premium/thumb/delivery-truck-4996229-4159676.png" alt="Delivery Truck" />
        </div>
      </div>

      {/* Main Content Area */}
      <div className="dashboard-grid">

        {/* Left Column: Quick Actions & Stats */}
        <div className="grid-left">
          <div className="action-card create-order-card" onClick={() => navigate('/app/create-order')}>
            <div className="card-icon"><Package size={32} /></div>
            <div className="card-info">
              <h3>Tạo đơn vận chuyển mới</h3>
              <p>Gửi hàng đi toàn quốc với cước phí tối ưu và dịch vụ lấy hàng tận nơi.</p>
            </div>
            <div className="card-arrow"><ChevronRight size={24} /></div>
          </div>

          <div className="stats-row">
            <div className="stat-box">
              <div className="stat-box-icon active"><Truck size={24} /></div>
              <div className="stat-box-data">
                <span className="value">{activeOrdersCount}</span>
                <span className="label">Đơn đang giao</span>
              </div>
            </div>
            <div className="stat-box">
              <div className="stat-box-icon total"><Package size={24} /></div>
              <div className="stat-box-data">
                <span className="value">{data.length}</span>
                <span className="label">Tổng đơn hàng</span>
              </div>
            </div>
          </div>
        </div>

        {/* Right Column: Recent Orders */}
        <div className="grid-right">
          <div className="recent-orders-card">
            <div className="card-header">
              <h3>Đơn hàng gần đây</h3>
              <button className="btn-link" onClick={() => navigate('/app/my-orders')}>Xem tất cả</button>
            </div>

            <div className="recent-orders-list">
              {loading ? (
                <div className="loading-state">
                  <div className="spinner"></div>
                  <span>Đang tải đơn hàng...</span>
                </div>
              ) : recentOrders.length === 0 ? (
                <div className="empty-state">
                  <Package size={40} className="empty-icon" />
                  <p>Bạn chưa có đơn hàng nào.</p>
                  <button className="btn btn-primary btn-sm" onClick={() => navigate('/app/create-order')}>Tạo đơn đầu tiên</button>
                </div>
              ) : (
                recentOrders.map(order => (
                  <div key={order.id} className="order-item" onClick={() => navigate(`/app/my-orders?search=${order.maVanDon}`)}>
                    <div className="order-item-icon">
                      <Truck size={20} />
                    </div>
                    <div className="order-item-details">
                      <div className="order-id">{order.maVanDon || `#${order.id}`}</div>
                      <div className="order-route">
                        <MapPin size={12} /> {order.diaChiGiaoHang}
                      </div>
                    </div>
                    <div className="order-item-status">
                      <span className={`badge ${order.trangThai === 'HOAN_THANH' ? 'badge-success' : order.trangThai === 'DANG_GIAO' ? 'badge-info' : 'badge-warning'}`}>
                        {order.trangThai === 'CHO_LAY_HANG' ? 'Chờ lấy' : order.trangThai === 'DANG_GIAO' ? 'Đang giao' : order.trangThai === 'HOAN_THANH' ? 'Thành công' : order.trangThai}
                      </span>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>

      </div>

      <style>{`
        .customer-dashboard {
          animation: fadeIn 0.3s ease;
        }

        .hero-section {
          background: linear-gradient(135deg, #e0e7ff 0%, #ede9fe 100%);
          border-radius: 24px;
          padding: 48px 48px;
          display: flex;
          align-items: center;
          justify-content: space-between;
          margin-bottom: 32px;
          box-shadow: 0 10px 30px rgba(99, 102, 241, 0.1);
          position: relative;
          overflow: hidden;
        }

        .hero-content {
          flex: 1;
          max-width: 600px;
          z-index: 2;
        }

        .hero-content h1 {
          font-size: 36px;
          font-weight: 800;
          color: #1e293b;
          line-height: 1.2;
          margin-bottom: 16px;
        }

        .hero-content p {
          font-size: 16px;
          color: #475569;
          margin-bottom: 32px;
          line-height: 1.6;
        }

        .hero-search {
          background: #ffffff;
          padding: 8px;
          border-radius: 16px;
          box-shadow: 0 10px 25px rgba(0,0,0,0.05);
        }

        .large-search {
          display: flex;
          align-items: center;
          width: 100%;
        }

        .large-search .icon {
          left: 16px;
          color: #94a3b8;
        }

        .large-search .search-input {
          flex: 1;
          width: auto;
          background: transparent;
          border: none;
          padding: 12px 16px 12px 48px;
          font-size: 15px;
        }

        .large-search .search-input:focus {
          box-shadow: none;
        }

        .large-search .btn {
          border-radius: 12px;
          padding: 12px 24px;
        }

        .hero-image {
          flex: 1;
          display: flex;
          justify-content: center;
          z-index: 2;
        }

        .hero-image img {
          width: 280px;
          animation: float 3s ease-in-out infinite;
          filter: drop-shadow(0 20px 20px rgba(0,0,0,0.15));
        }

        .dashboard-grid {
          display: grid;
          grid-template-columns: 1fr 1fr;
          gap: 24px;
        }

        .action-card {
          background: #ffffff;
          border-radius: 20px;
          padding: 28px;
          display: flex;
          align-items: center;
          gap: 20px;
          cursor: pointer;
          transition: all 0.2s ease;
          border: 1px solid #e2e8f0;
          box-shadow: 0 4px 15px rgba(0,0,0,0.02);
          margin-bottom: 24px;
        }

        .action-card:hover {
          transform: translateY(-4px);
          box-shadow: 0 12px 25px rgba(99, 102, 241, 0.1);
          border-color: #c7d2fe;
        }

        .card-icon {
          width: 64px;
          height: 64px;
          background: #e0e7ff;
          color: #6366f1;
          border-radius: 16px;
          display: flex;
          align-items: center;
          justify-content: center;
          flex-shrink: 0;
        }

        .card-info h3 {
          font-size: 18px;
          font-weight: 700;
          color: #1e293b;
          margin-bottom: 4px;
        }

        .card-info p {
          font-size: 14px;
          color: #64748b;
          margin: 0;
        }

        .card-arrow {
          margin-left: auto;
          color: #cbd5e1;
          transition: transform 0.2s;
        }

        .action-card:hover .card-arrow {
          transform: translateX(5px);
          color: #6366f1;
        }

        .stats-row {
          display: grid;
          grid-template-columns: 1fr 1fr;
          gap: 20px;
        }

        .stat-box {
          background: #ffffff;
          border-radius: 20px;
          padding: 24px;
          display: flex;
          align-items: center;
          gap: 16px;
          border: 1px solid #e2e8f0;
          box-shadow: 0 4px 15px rgba(0,0,0,0.02);
        }

        .stat-box-icon {
          width: 54px;
          height: 54px;
          border-radius: 14px;
          display: flex;
          align-items: center;
          justify-content: center;
        }

        .stat-box-icon.active { background: #dcfce7; color: #22c55e; }
        .stat-box-icon.total { background: #f1f5f9; color: #64748b; }

        .stat-box-data .value {
          display: block;
          font-size: 28px;
          font-weight: 800;
          color: #0f172a;
          line-height: 1.1;
        }

        .stat-box-data .label {
          font-size: 13px;
          color: #64748b;
          font-weight: 500;
        }

        .recent-orders-card {
          background: #ffffff;
          border-radius: 20px;
          padding: 24px;
          border: 1px solid #e2e8f0;
          box-shadow: 0 4px 15px rgba(0,0,0,0.02);
          height: 100%;
          display: flex;
          flex-direction: column;
        }

        .card-header {
          display: flex;
          justify-content: space-between;
          align-items: center;
          margin-bottom: 20px;
        }

        .card-header h3 {
          font-size: 18px;
          font-weight: 700;
          color: #1e293b;
          margin: 0;
        }

        .btn-link {
          background: none;
          border: none;
          color: #6366f1;
          font-weight: 600;
          font-size: 14px;
          cursor: pointer;
        }

        .btn-link:hover { text-decoration: underline; }

        .recent-orders-list {
          flex: 1;
          display: flex;
          flex-direction: column;
          gap: 12px;
        }

        .order-item {
          display: flex;
          align-items: center;
          gap: 16px;
          padding: 16px;
          border-radius: 16px;
          border: 1px solid #f1f5f9;
          background: #f8fafc;
          cursor: pointer;
          transition: all 0.2s;
        }

        .order-item:hover {
          background: #ffffff;
          border-color: #e2e8f0;
          box-shadow: 0 4px 12px rgba(0,0,0,0.03);
          transform: translateY(-2px);
        }

        .order-item-icon {
          width: 42px;
          height: 42px;
          background: #ffffff;
          border: 1px solid #e2e8f0;
          border-radius: 12px;
          display: flex;
          align-items: center;
          justify-content: center;
          color: #64748b;
        }

        .order-item-details {
          flex: 1;
        }

        .order-id {
          font-weight: 700;
          color: #0f172a;
          font-size: 15px;
          margin-bottom: 4px;
        }

        .order-route {
          font-size: 12px;
          color: #64748b;
          display: flex;
          align-items: center;
          gap: 4px;
        }

        .loading-state, .empty-state {
          flex: 1;
          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: center;
          color: #94a3b8;
          padding: 40px 0;
        }

        .empty-icon {
          opacity: 0.2;
          margin-bottom: 16px;
        }

        @keyframes float {
          0% { transform: translateY(0px) }
          50% { transform: translateY(-10px) }
          100% { transform: translateY(0px) }
        }

        @media (max-width: 900px) {
          .hero-section { flex-direction: column; padding: 32px; text-align: center; }
          .hero-image { margin-top: 32px; }
          .dashboard-grid { grid-template-columns: 1fr; }
        }
      `}</style>
    </div>
  );
};

export default CustomerDashboardPage;
