import React, { useEffect, useState, useCallback } from 'react';
import { useAuth } from '../context/AuthContext';
import { donVanChuyenApi, taiXeApi } from '../api';
import { Network, User, Map, CheckCircle } from 'lucide-react';

const DispatcherDashboardPage = () => {
  const { user } = useAuth();
  const [allOrders, setAllOrders] = useState<any[]>([]);
  const [drivers, setDrivers] = useState<any[]>([]);
  const [selectedDrivers, setSelectedDrivers] = useState<Record<number, number>>({});
  const [loading, setLoading] = useState(false);

  // Hàm lấy dữ liệu tổng hợp cho việc điều phối (Đơn hàng và Tài xế)
  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      // Gọi đồng thời 2 API để lấy danh sách đơn và danh sách tài xế
      const [ordersRes, driversRes] = await Promise.all([
        donVanChuyenApi.search(1, 100),
        taiXeApi.search(1, 40)
      ]);

      const items = ordersRes.data?.data || ordersRes.data || [];
      const drvs = driversRes.data?.data || driversRes.data || [];

      setAllOrders(items);
      setDrivers(drvs);
    } catch { setAllOrders([]); }
    finally { setLoading(false); }
  }, []);

  // Logic lọc: Chỉ lấy những đơn hàng chưa có tài xế phụ trách
  const dangChoPhanCong = allOrders.filter((d: any) => !d.idTaiXe && (d.trangThai === 'CHO_LAY_HANG' || d.trangThai === 'DA_LAY_HANG'));

  // Hàm xây dựng gói dữ liệu chuẩn để cập nhật đơn hàng lên Server
  const buildPayload = (order: any, overrides: any) => ({
    id: order.id,
    maVanDon: order.maVanDon || '',
    tenNguoiGui: order.tenNguoiGui || '',
    sdtNguoiGui: order.sdtNguoiGui || '',
    diaChiLayHang: order.diaChiLayHang || '',
    tenNguoiNhan: order.tenNguoiNhan || '',
    sdtNguoiNhan: order.sdtNguoiNhan || '',
    diaChiGiaoHang: order.diaChiGiaoHang || '',
    loaiHang: order.loaiHang || '',
    khoiLuong: order.khoiLuong || 0,
    tienThuHo: order.tienThuHo || 0,
    phiVanChuyen: order.phiVanChuyen || 0,
    loaiDichVu: order.loaiDichVu || '',
    trangThai: order.trangThai || 'CHO_LAY_HANG',
    ghiChu: order.ghiChu || '',
    idTaiXe: order.idTaiXe,
    idTuyenDuong: order.idTuyenDuong,
    thoiGianTao: order.thoiGianTao,
    thoiGianCapNhat: order.thoiGianCapNhat,
    ...overrides
  });

  // Xử lý sự kiện phân công tài xế
  const handleAssign = async (order: any) => {
    const driverId = selectedDrivers[order.id]; // Lấy ID tài xế đã chọn từ dropdown
    if (!driverId) {
      alert("Vui lòng chọn tài xế");
      return;
    }
    try {
      // Cập nhật idTaiXe mới và chuyển trạng thái sang DANG_GIAO
      const payload = buildPayload(order, { 
        idTaiXe: driverId, 
        trangThai: 'DANG_GIAO' 
      });
      await donVanChuyenApi.update(payload);
      fetchData(); // Tải lại dữ liệu sau khi cập nhật thành công
      alert("Phân công tài xế thành công!");
    } catch (err: any) {
      console.error(err);
      const errorMsg = err.response?.data?.message || "Lỗi khi phân công";
      alert(errorMsg);
    }
  };

  useEffect(() => { fetchData(); }, [fetchData]);

  return (
    <div>
      <div className="page-header">
        <div className="page-header-inner">
          <div>
            <div className="page-breadcrumb">Điều phối / <span>Trạm điều hành</span></div>
            <h1><Network style={{ display: 'inline', color: '#38bdf8', marginRight: 10, verticalAlign: 'middle' }} size={28} /> Trung tâm điều phối</h1>
            <p>Chào ngày mới <b>{user?.hoTen}</b>! Có {dangChoPhanCong.length} đơn hàng đang chờ phân công hoặc đang trung chuyển.</p>
          </div>
          <button className="btn btn-secondary" onClick={fetchData}>
            Làm mới danh sách
          </button>
        </div>
      </div>

      <div className="page-content">
        <div className="stats-grid" style={{ marginBottom: 20 }}>
          <div className="stat-card info">
            <div className="stat-card-top">
              <div className="stat-icon blue"><Map size={20} /></div>
              <span className="stat-trend flat">Chờ xử lý</span>
            </div>
            <div className="stat-value" style={{ color: '#38bdf8' }}>{dangChoPhanCong.length}</div>
            <div className="stat-label">Đơn cần phân công hôm nay</div>
          </div>
          <div className="stat-card success">
            <div className="stat-card-top">
              <div className="stat-icon green"><User size={20} /></div>
              <span className="stat-trend up">Sẵn sàng</span>
            </div>
            <div className="stat-value" style={{ color: 'var(--success)' }}>{drivers.length}</div>
            <div className="stat-label">Tổng số tài xế trong hệ thống</div>
          </div>
        </div>

        {loading ? (
          <div className="loading-wrap"><div className="spinner" /> Đang tải dữ liệu điều phối...</div>
        ) : (
          <div className="table-container">
            <div className="table-header">
              <span className="table-title">Nhiệm vụ cần phân công <span className="table-title-count">{dangChoPhanCong.length} đơn</span></span>
            </div>

            {dangChoPhanCong.length === 0 ? (
              <div className="empty-state">
                <span className="icon"><CheckCircle size={48} color="#38bdf8" /></span>
                <h3>Tuyệt vời! Tuyến đường đã dọn sạch!</h3>
                <p>Mọi đơn hàng đều đã được phân công cho tài xế.</p>
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 10, padding: 16 }}>
                {dangChoPhanCong.map((d: any) => (
                  <div key={d.id} className="card" style={{ padding: 16, background: 'rgba(56, 189, 248, 0.05)', borderLeft: '4px solid #38bdf8', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <div>
                      <h4 style={{ margin: '0 0 6px' }}>{d.maVanDon} <span className="badge badge-info">{d.trangThai}</span></h4>
                      <p style={{ margin: 0, fontSize: 13, color: 'var(--text-muted)' }}>Từ: <b>{d.diaChiLayHang || 'Kho trung tâm'}</b></p>
                      <p style={{ margin: 0, fontSize: 13, color: 'var(--text-muted)' }}>Đến: <b>{d.diaChiGiaoHang}</b></p>
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                      {/* Ô chọn tài xế (Dropdown) để thực hiện phân công công việc */}
                      <select
                        className="form-control"
                        style={{ minWidth: '180px', padding: '8px 12px' }}
                        // Gắn giá trị đã chọn từ State dựa trên ID đơn hàng
                        value={selectedDrivers[d.id] || ''}
                        // Cập nhật State khi người dùng thay đổi lựa chọn tài xế
                        onChange={(e) => setSelectedDrivers({ ...selectedDrivers, [d.id]: Number(e.target.value) })}
                      >
                        <option value="">-- Chọn tài xế --</option>
                        {/* Duyệt danh sách tài xế từ API để tạo các mục lựa chọn động */}
                        {drivers.map(drv => (
                          <option key={drv.id} value={drv.id}>
                            {drv.hoTen}
                          </option>
                        ))}
                      </select>
                      <button className="btn btn-primary" style={{ padding: '8px 16px' }} onClick={() => handleAssign(d)}>Phân công</button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

export default DispatcherDashboardPage;
