import React, { useEffect, useState, useCallback } from 'react';
import { useAuth } from '../context/AuthContext';
import { donVanChuyenApi } from '../api';
import { Truck, MapPin, CheckCircle, Smartphone } from 'lucide-react';
import { useNavigate } from 'react-router-dom';

const DriverDashboardPage = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [data, setData] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);

  const fetchData = useCallback(async () => {
    if (!user?.maNguoiDung) return;
    setLoading(true);
    try {
        // Tạm lấy danh sách mọi đơn do driver được giao
        const res = await donVanChuyenApi.search(1, 100);
        // Ta giả lập: Tài xế có id = user.id sẽ lấy theo idTaiXe = user.id
        const items = res.data.data || [];
        const myTasks = items.filter((d: any) => d.idTaiXe === user.maNguoiDung);
        setData(myTasks);
    } catch { setData([]); }
    finally { setLoading(false); }
  }, [user]);

  useEffect(() => { fetchData(); }, [fetchData]);

  const dangGiao = data.filter(d => d.trangThai === 'DANG_GIAO' || d.trangThai === 'CHO_LAY_HANG');

  return (
    <div>
      <div className="page-header">
        <div className="page-header-inner">
          <div>
            <div className="page-breadcrumb">Tài xế / <span>Trạm điều khiển</span></div>
            <h1><Truck style={{ display: 'inline', color: '#34d399', marginRight: 10, verticalAlign: 'middle' }} size={28}/> Lộ trình hôm nay</h1>
            <p>Xin chào Bác tài <b>{user?.hoTen}</b>! Đi an toàn, về bình an nhé.</p>
          </div>
          <button className="btn btn-secondary" onClick={fetchData}>
             Làm mới danh sách
          </button>
        </div>
      </div>

      <div className="page-content">
        {loading ? (
           <div className="loading-wrap"><div className="spinner" /> Đang tải lịch trình chở hàng...</div>
        ) : dangGiao.length === 0 ? (
           <div className="empty-state">
              <span className="icon"><CheckCircle size={48} color="#34d399"/></span>
              <h3>Tuyệt vời! Tuyến đường đã dọn sạch!</h3>
              <p>Bạn đã hoàn tất mọi đơn phân công hiện tại. Có thể nghỉ ngơi.</p>
           </div>
        ) : (
           <div className="table-container">
             <div className="table-header">
               <span className="table-title">Nhiệm vụ cần xử lý <span className="table-title-count">{dangGiao.length} đơn</span></span>
             </div>
             <div style={{ display: 'flex', flexDirection: 'column', gap: 10, padding: 16 }}>
               {dangGiao.map((d: any) => (
                 <div key={d.id} className="card" style={{ padding: 16, background: 'rgba(52, 211, 153, 0.05)', borderLeft: '4px solid #34d399', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                   <div>
                     <h4 style={{ margin: '0 0 6px' }}>{d.maVanDon} <span className="badge badge-info">{d.trangThai}</span></h4>
                     <p style={{ margin: 0, fontSize: 13, color: 'var(--text-muted)' }}><MapPin size={12}/> {d.diaChiGiaoHang}</p>
                     <p style={{ margin: 0, fontSize: 13, color: 'var(--text-muted)' }}><Smartphone size={12}/> {d.sdtNguoiNhan} - {d.tenNguoiNhan}</p>
                   </div>
                   <div style={{ textAlign: 'right' }}>
                       <span style={{ fontSize: 14, fontWeight: 'bold', color: '#fbbf24' }}>Thu hộ: {new Intl.NumberFormat('vi-VN').format(d.tienThuHo || 0)}đ</span>
                       <br/><button className="btn btn-primary btn-sm" style={{ marginTop: 8 }} onClick={() => navigate('/admin/tuyen-duong')}>Báo Giao Thành Công</button>
                   </div>
                 </div>
               ))}
             </div>
           </div>
        )}
      </div>
    </div>
  );
};

export default DriverDashboardPage;
