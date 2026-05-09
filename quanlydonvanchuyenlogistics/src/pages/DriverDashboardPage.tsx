import React, { useEffect, useState, useCallback } from 'react';
import { useAuth } from '../context/AuthContext';
import { donVanChuyenApi, taiXeApi } from '../api';
import { Truck, MapPin, CheckCircle, Map as MapIcon, Navigation } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { MapContainer, TileLayer, Marker, Popup, Polyline } from 'react-leaflet';
import L from 'leaflet';
import { getCoordinatesByName } from '../utils/locations';

// Cấu hình icon Leaflet
delete (L.Icon.Default.prototype as any)._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png',
  iconUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png',
  shadowUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png',
});

// Custom icon cho người nhận
const receiverIcon = new L.Icon({
  iconUrl: 'https://raw.githubusercontent.com/pointhi/leaflet-color-markers/master/img/marker-icon-2x-red.png',
  shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/0.7.7/images/marker-shadow.png',
  iconSize: [25, 41],
  iconAnchor: [12, 41],
  popupAnchor: [1, -34],
  shadowSize: [41, 41]
});

// Custom icon cho tài xế
const driverIcon = new L.Icon({
  iconUrl: 'https://raw.githubusercontent.com/pointhi/leaflet-color-markers/master/img/marker-icon-2x-green.png',
  shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/0.7.7/images/marker-shadow.png',
  iconSize: [25, 41],
  iconAnchor: [12, 41],
  popupAnchor: [1, -34],
  shadowSize: [41, 41]
});

//Tìm trong danh sách trạm có sẵn
const geocode = async (address: string): Promise<[number, number] | null> => {
  const predef = getCoordinatesByName(address);
  if (predef) return predef;

  try {
    const res = await fetch(`https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(address + ', Vietnam')}&limit=1`);
    const data = await res.json();
    if (data && data.length > 0) return [parseFloat(data[0].lat), parseFloat(data[0].lon)];
  } catch (e) { }
  return null;
};

// Hệ thống tìm đường đi theo các con đường
const getRoute = async (start: [number, number], end: [number, number]): Promise<[number, number][]> => {
  try {
    const res = await fetch(`https://router.project-osrm.org/route/v1/driving/${start[1]},${start[0]};${end[1]},${end[0]}?overview=full&geometries=geojson`);
    const data = await res.json();
    if (data.routes && data.routes.length > 0) {
      return data.routes[0].geometry.coordinates.map((c: any) => [c[1], c[0]]);
    }
  } catch (e) { }
  return [start, end];
};
// Dashboard của tài xế
const DriverDashboardPage = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [data, setData] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [taiXeProfile, setTaiXeProfile] = useState<any>(null); // Thông tin tài xế thực tế

  // State quản lý Modal Lộ trình và Chi tiết
  const [showRouteModal, setShowRouteModal] = useState(false);
  const [showDetailModal, setShowDetailModal] = useState(false);
  const [selectedOrder, setSelectedOrder] = useState<any>(null);
  const [routePoints, setRoutePoints] = useState<[number, number][]>([]);

  // Lấy thông tin tài xế thực tế dựa trên Số điện thoại (chính xác hơn tên)
  useEffect(() => {
    const fetchTaiXeInfo = async () => {
      if (user?.soDienThoai) {
        try {
          const res = await taiXeApi.search(1, 10, undefined, user.soDienThoai);
          const list = res.data.data || res.data || [];
          if (list.length > 0) {
            // Lấy đúng tài xế có SĐT khớp
            const match = list.find((t: any) => t.soDienThoai === user.soDienThoai);
            if (match) setTaiXeProfile(match);
          }
        } catch (e) { console.error("Lỗi lấy profile tài xế", e); }
      }
    };
    fetchTaiXeInfo();
  }, [user]);

  // Hàm tải danh sách đơn từ Server (Lấy dữ liệu từ CSDL)
  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const res = await donVanChuyenApi.search(1, 100);
      const items = res.data.data || res.data || [];
      setData(items);
    } catch { setData([]); }
    finally { setLoading(false); }
  }, []);

  useEffect(() => { fetchData(); }, [fetchData]);

  // Lọc đơn: Tài xế thấy đơn đã phân công cho mình
  const dangGiao = data.filter(d =>
    taiXeProfile && Number(d.idTaiXe) === Number(taiXeProfile.id) &&
    (d.trangThai === 'DANG_GIAO' || d.trangThai === 'DA_LAY_HANG' || d.trangThai === 'CHO_LAY_HANG' || d.trangThai === 'CHO_XU_LY')
  );

  const chuaPhanCong = data.filter(d => !d.idTaiXe && d.trangThai === 'CHO_LAY_HANG');

  // Hàm tạo payload sạch sẽ để gửi lên Server - KHÔNG spread toàn bộ order để tránh key trùng lặp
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
    ghiChu: order.ghiChu || '',    // ← Bắt buộc phải có chuỗi, không được null
    idTaiXe: order.idTaiXe,
    idTuyenDuong: order.idTuyenDuong,
    thoiGianTao: order.thoiGianTao,
    thoiGianCapNhat: order.thoiGianCapNhat,
    ...overrides
  });

  const handleNhanDon = async (id: number) => {
    if (!taiXeProfile) {
      alert('Hệ thống đang xác thực thông tin tài xế, vui lòng đợi giây lát rồi thử lại...');
      return;
    }
    try {
      const order = data.find(d => d.id === id);
      if (order) {
        const payload = buildPayload(order, {
          idTaiXe: taiXeProfile.id,
          trangThai: 'DANG_GIAO'
        });
        await donVanChuyenApi.update(payload);
        fetchData();
        alert('Nhận đơn thành công!');
      }
    } catch (err: any) {
      alert(err.response?.data?.message || 'Lỗi khi nhận đơn');
    }
  };

  const handleHoanThanh = async (id: number) => {
    if (!window.confirm('Xác nhận đã giao hàng thành công?')) return;
    try {
      const order = data.find(d => d.id === id);
      if (order) {
        const payload = buildPayload(order, { trangThai: 'HOAN_THANH' });
        await donVanChuyenApi.update(payload);
        fetchData();
        alert('Đã cập nhật hoàn thành!');
      }
    } catch (err: any) {
      alert(err.response?.data?.message || 'Lỗi cập nhật');
    }
  };

  const handleHuyDon = async (id: number) => {
    const reason = window.prompt('Nhập lý do hủy đơn:');
    if (!reason) return;
    try {
      const order = data.find(d => d.id === id);
      if (order) {
        const payload = buildPayload(order, {
          idTaiXe: null,
          trangThai: 'CHO_LAY_HANG',
          ghiChu: (order.ghiChu || '') + ` | Lý do hủy: ${reason}`
        });
        await donVanChuyenApi.update(payload);
        fetchData();
        alert('Đã hủy đơn hàng');
      }
    } catch (err: any) {
      alert(err.response?.data?.message || 'Lỗi khi hủy đơn');
    }
  };

  // Xử lý mở lộ trình chuyên nghiệp
  const handleViewRoute = async (order: any) => {
    setSelectedOrder(order); // Lưu thông tin đơn hàng được chọn 
    setShowRouteModal(true); // Mở Modal 
    setRoutePoints([]); // Clear route cũ

    let startCoord = await geocode(order.diaChiLayHang);
    let endCoord = await geocode(order.diaChiGiaoHang);

    if (!startCoord) startCoord = [20.8524 + (Math.random() - 0.5) * 0.02, 106.0718 + (Math.random() - 0.5) * 0.02];
    if (!endCoord) endCoord = [startCoord[0] + (Math.random() > 0.5 ? 1 : -1) * (0.02 + Math.random() * 0.05), startCoord[1] + (Math.random() > 0.5 ? 1 : -1) * (0.02 + Math.random() * 0.05)];

    const route = await getRoute(startCoord, endCoord);
    setRoutePoints(route);
  };

  // Xử lý mở Modal hiển thị chi tiết đơn hàng
  const handleViewDetails = (order: any) => {
    setSelectedOrder(order); // Lưu thông tin đơn hàng được chọn 
    setShowDetailModal(true); // Mở Modal Chi tiết
  };

  return (
    <div>
      <div className="page-header">
        <div className="page-header-inner">
          <div>
            <div className="page-breadcrumb">Tài xế / <span>Trạm điều khiển</span></div>
            <h1><Truck style={{ display: 'inline', color: '#34d399', marginRight: 10, verticalAlign: 'middle' }} size={28} /> Lộ trình hôm nay</h1>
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
        ) : (
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '24px' }}>
            {/* CỘT 1: ĐƠN CHƯA PHÂN CÔNG */}
            <div className="table-container">
              <div className="table-header">
                <span className="table-title">Đơn mới quanh đây <span className="table-title-count">{chuaPhanCong.length} đơn</span></span>
              </div>
              {chuaPhanCong.length === 0 ? (
                <div style={{ padding: 20, textAlign: 'center', color: 'var(--text-muted)' }}>Không có đơn chờ lấy.</div>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 10, padding: 16 }}>
                  {chuaPhanCong.map((d: any) => (
                    <div key={d.id} className="card" style={{ padding: 16, background: 'rgba(251, 191, 36, 0.05)', borderLeft: '4px solid #fbbf24', display: 'flex', justifyContent: 'space-between', alignItems: 'center', cursor: 'pointer' }} onClick={(e) => { if ((e.target as any).tagName !== 'BUTTON') handleViewDetails(d); }}>
                      <div>
                        <h4 style={{ margin: '0 0 6px' }}>{d.maVanDon} <span className="badge badge-warning">Chờ nhận</span></h4>
                        <p style={{ margin: 0, fontSize: 13, color: 'var(--text-muted)', marginBottom: '4px' }}><span style={{ color: '#fbbf24', fontWeight: 'bold' }}>Lấy:</span> {d.diaChiLayHang}</p>
                        <p style={{ margin: 0, fontSize: 13, color: 'var(--text-muted)' }}><span style={{ color: '#34d399', fontWeight: 'bold' }}>Giao:</span> {d.diaChiGiaoHang}</p>
                      </div>
                      <div>
                        <button className="btn btn-primary btn-sm" style={{ background: '#fbbf24', color: '#000', borderColor: '#fbbf24' }} onClick={() => handleNhanDon(d.id)}>Nhận đơn ngay</button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* CỘT 2: ĐƠN ĐANG GIAO */}
            <div className="table-container">
              <div className="table-header">
                <span className="table-title">Nhiệm vụ của bạn <span className="table-title-count">{dangGiao.length} đơn</span></span>
              </div>
              {dangGiao.length === 0 ? (
                <div style={{ padding: 40, textAlign: 'center' }}>
                  <CheckCircle size={48} color="#34d399" style={{ margin: '0 auto 16px' }} />
                  <h3 style={{ margin: '0 0 8px' }}>Tuyến đường đã dọn sạch!</h3>
                  <p style={{ margin: 0, color: 'var(--text-muted)' }}>Bạn đã hoàn tất mọi đơn hiện tại.</p>
                </div>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 10, padding: 16 }}>
                  {dangGiao.map((d: any) => (
                    <div key={d.id} className="card" style={{ padding: 16, background: 'rgba(52, 211, 153, 0.05)', borderLeft: '4px solid #34d399', display: 'flex', justifyContent: 'space-between', alignItems: 'center', cursor: 'pointer' }} onClick={(e) => { if ((e.target as any).tagName !== 'BUTTON' && (e.target as any).tagName !== 'path' && (e.target as any).tagName !== 'svg') handleViewDetails(d); }}>
                      <div>
                        <h4 style={{ margin: '0 0 6px' }}>{d.maVanDon} <span className="badge badge-info">{d.trangThai}</span></h4>
                        <p style={{ margin: 0, fontSize: 13, color: 'var(--text-muted)', marginBottom: '4px' }}><span style={{ color: '#fbbf24', fontWeight: 'bold' }}>Lấy:</span> {d.diaChiLayHang} <br /><span style={{ fontSize: 12, opacity: 0.8 }}>({d.tenNguoiGui} - {d.sdtNguoiGui})</span></p>
                        <p style={{ margin: 0, fontSize: 13, color: 'var(--text-muted)' }}><span style={{ color: '#34d399', fontWeight: 'bold' }}>Giao:</span> {d.diaChiGiaoHang} <br /><span style={{ fontSize: 12, opacity: 0.8 }}>({d.tenNguoiNhan} - {d.sdtNguoiNhan})</span></p>
                      </div>
                      <div style={{ textAlign: 'right', display: 'flex', flexDirection: 'column', gap: '8px' }}>
                        <span style={{ fontSize: 14, fontWeight: 'bold', color: '#fbbf24' }}>Thu hộ: {new Intl.NumberFormat('vi-VN').format(d.tienThuHo || 0)}đ</span>
                        <div style={{ display: 'flex', gap: '8px' }}>
                          <button className="btn btn-secondary btn-sm" onClick={(e) => { e.stopPropagation(); handleHuyDon(d.id); }} style={{ display: 'flex', alignItems: 'center', gap: '4px', background: 'rgba(239, 68, 68, 0.1)', color: '#ef4444', border: '1px solid rgba(239, 68, 68, 0.3)' }}>
                            Hủy Đơn
                          </button>
                          <button className="btn btn-secondary btn-sm" onClick={(e) => { e.stopPropagation(); handleViewRoute(d); }} style={{ display: 'flex', alignItems: 'center', gap: '4px', background: 'rgba(56, 189, 248, 0.1)', color: '#38bdf8', border: '1px solid rgba(56, 189, 248, 0.3)' }}>
                            <MapIcon size={14} /> Lộ Trình
                          </button>
                          <button className="btn btn-primary btn-sm" style={{ background: '#34d399', borderColor: '#34d399' }} onClick={(e) => { e.stopPropagation(); handleHoanThanh(d.id); }}>Hoàn Thành</button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}
      </div>

      {/* MODAL HIỂN THỊ LỘ TRÌNH CHUYÊN NGHIỆP */}
      {showRouteModal && selectedOrder && (
        <div className="modal-overlay" onClick={(e) => { if (e.target === e.currentTarget) setShowRouteModal(false); }}>
          <div className="modal modal-lg" style={{ maxWidth: '900px' }}>
            <div className="modal-header">
              <h3 style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                <Navigation size={22} color="var(--info)" fill="var(--info)" /> ĐIỀU HƯỚNG LỘ TRÌNH THỰC TẾ
              </h3>
              <button className="modal-close" onClick={() => setShowRouteModal(false)}>×</button>
            </div>
            <div className="modal-body" style={{ padding: 0 }}>
              {/* Box thông tin lộ trình nhanh */}
              <div style={{ padding: '16px 24px', background: 'var(--card-bg2)', display: 'flex', gap: '24px', borderBottom: '1px solid var(--card-border)' }}>
                <div style={{ flex: 1, display: 'flex', alignItems: 'center', gap: '12px' }}>
                  <div style={{ padding: '8px', background: 'rgba(34, 197, 94, 0.1)', borderRadius: '8px' }}>
                    <Truck size={20} color="#22c55e" />
                  </div>
                  <div>
                    <div style={{ fontSize: '11px', color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.5px' }}>Điểm lấy hàng (Người gửi)</div>
                    <div style={{ fontSize: '13px', color: 'var(--text-primary)', fontWeight: 500 }}>{selectedOrder.diaChiLayHang}</div>
                    <div style={{ fontSize: '12px', color: 'var(--text-muted)' }}>Người gửi: {selectedOrder.tenNguoiGui} - {selectedOrder.sdtNguoiGui}</div>
                  </div>
                </div>

                <div style={{ display: 'flex', alignItems: 'center', color: 'var(--text-muted)' }}>{'→'}</div>

                <div style={{ flex: 1, display: 'flex', alignItems: 'center', gap: '12px' }}>
                  <div style={{ padding: '8px', background: 'rgba(239, 68, 68, 0.1)', borderRadius: '8px' }}>
                    <MapPin size={20} color="#ef4444" />
                  </div>
                  <div>
                    <div style={{ fontSize: '11px', color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.5px' }}>Điểm giao hàng đích</div>
                    <div style={{ fontSize: '13px', color: 'var(--text-primary)', fontWeight: 500 }}>{selectedOrder.diaChiGiaoHang}</div>
                    <div style={{ fontSize: '12px', color: 'var(--text-muted)' }}>Người nhận: {selectedOrder.tenNguoiNhan} - {selectedOrder.sdtNguoiNhan}</div>
                  </div>
                </div>
              </div>

              {/* Bản Đồ */}
              <div style={{ height: '400px', width: '100%', position: 'relative', background: 'var(--card-bg)' }}>
                {routePoints.length === 0 ? (
                  <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '100%', color: 'var(--text-muted)' }}>
                    <span className="spinner" style={{ marginRight: '10px' }} /> Đang tính toán lộ trình thực tế...
                  </div>
                ) : (
                  <MapContainer
                    center={routePoints[Math.floor(routePoints.length / 2)]}
                    zoom={14}
                    style={{ height: '100%', width: '100%', background: '#1e293b' }}
                  >
                    <TileLayer
                      url="https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png"
                    />

                    {/* Tuyến đường nối và Vẽ lên bản đồ */}
                    <Polyline
                      positions={routePoints}
                      color="#3b82f6"
                      weight={5}
                      opacity={0.8}
                      lineJoin="round"
                    />

                    {/* Marker Người gửi */}
                    <Marker position={routePoints[0]} icon={driverIcon}>
                      <Popup>
                        <b>Điểm lấy hàng:</b> <br /> {selectedOrder.diaChiLayHang}
                        <br /><b>Người gửi:</b> {selectedOrder.tenNguoiGui} - {selectedOrder.sdtNguoiGui}
                      </Popup>
                    </Marker>

                    {/* Marker Đích */}
                    <Marker position={routePoints[routePoints.length - 1]} icon={receiverIcon}>
                      <Popup>
                        <b>Điểm giao:</b> <br /> {selectedOrder.diaChiGiaoHang}
                        <br /><b>Mã đơn:</b> {selectedOrder.maVanDon}
                      </Popup>
                    </Marker>
                  </MapContainer>
                )}

                {/* Overlays / Widgets trên map biểu diễn quãng đường ước tính */}
                <div style={{ position: 'absolute', bottom: '20px', left: '20px', zIndex: 400, background: 'var(--glass-bg)', padding: '12px 16px', borderRadius: '12px', border: '1px solid var(--card-border)', boxShadow: 'var(--shadow)', display: 'flex', gap: '20px' }}>
                  <div>
                    <div style={{ fontSize: '11px', color: 'var(--text-muted)', marginBottom: '4px' }}>Ước tính khoảng cách</div>
                    <div style={{ color: 'var(--text-primary)', fontWeight: 'bold', fontSize: '18px' }}>
                      {routePoints.length > 0 ? Math.round(Math.abs(routePoints[routePoints.length - 1][0] - routePoints[0][0]) * 100 + Math.abs(routePoints[routePoints.length - 1][1] - routePoints[0][1]) * 100) : 0} km
                    </div>
                  </div>
                  <div style={{ width: '1px', background: 'var(--card-border)' }}></div>
                  <div>
                    <div style={{ fontSize: '11px', color: 'var(--text-muted)', marginBottom: '4px' }}>Thời gian dự kiến</div>
                    <div style={{ color: 'var(--text-primary)', fontWeight: 'bold', fontSize: '18px' }}>
                      {routePoints.length > 0 ? Math.round(Math.abs(routePoints[routePoints.length - 1][0] - routePoints[0][0]) * 300 + 10) : 0} phút
                    </div>
                  </div>
                </div>
              </div>
            </div>

            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowRouteModal(false)}>Đóng Bản Đồ</button>
              <button className="btn btn-primary" onClick={() => {
                setShowRouteModal(false);
                navigate('/app/tuyen-duong');
              }}>
                Mở Google Maps Điều Hướng Báo Cáo
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL CHI TIẾT ĐƠN HÀNG */}
      {showDetailModal && selectedOrder && (
        <div className="modal-overlay" onClick={(e) => { if (e.target === e.currentTarget) setShowDetailModal(false); }}>
          <div className="modal">
            <div className="modal-header">
              <h3>📦 Chi tiết đơn hàng {selectedOrder.maVanDon}</h3>
              <button className="modal-close" onClick={() => setShowDetailModal(false)}>×</button>
            </div>
            <div className="modal-body">
              <div style={{ marginBottom: 15 }}>
                <b style={{ color: 'var(--text-muted)', fontSize: 12, textTransform: 'uppercase' }}>Thông tin lấy hàng</b>
                <div style={{ marginTop: 5, padding: 10, background: 'rgba(251, 191, 36, 0.1)', borderRadius: 8, borderLeft: '3px solid #fbbf24' }}>
                  <p style={{ margin: '0 0 5px' }}><b>{selectedOrder.tenNguoiGui}</b> - {selectedOrder.sdtNguoiGui}</p>
                  <p style={{ margin: 0, fontSize: 14, color: 'var(--text-primary)' }}>{selectedOrder.diaChiLayHang}</p>
                </div>
              </div>

              <div style={{ marginBottom: 15 }}>
                <b style={{ color: 'var(--text-muted)', fontSize: 12, textTransform: 'uppercase' }}>Thông tin giao hàng</b>
                <div style={{ marginTop: 5, padding: 10, background: 'rgba(52, 211, 153, 0.1)', borderRadius: 8, borderLeft: '3px solid #34d399' }}>
                  <p style={{ margin: '0 0 5px' }}><b>{selectedOrder.tenNguoiNhan}</b> - {selectedOrder.sdtNguoiNhan}</p>
                  <p style={{ margin: 0, fontSize: 14, color: 'var(--text-primary)' }}>{selectedOrder.diaChiGiaoHang}</p>
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 15 }}>
                <div>
                  <b style={{ color: 'var(--text-muted)', fontSize: 12 }}>Loại hàng:</b>
                  <p style={{ margin: 0 }}>{selectedOrder.loaiHang || 'Chưa cập nhật'}</p>
                </div>
                <div>
                  <b style={{ color: 'var(--text-muted)', fontSize: 12 }}>Khối lượng:</b>
                  <p style={{ margin: 0 }}>{selectedOrder.khoiLuong ? `${selectedOrder.khoiLuong} kg` : '—'}</p>
                </div>
                <div>
                  <b style={{ color: 'var(--text-muted)', fontSize: 12 }}>Dịch vụ:</b>
                  <p style={{ margin: 0 }}>{selectedOrder.loaiDichVu || 'Tiêu chuẩn'}</p>
                </div>
                <div>
                  <b style={{ color: 'var(--text-muted)', fontSize: 12 }}>Tiền thu hộ COD:</b>
                  <p style={{ margin: 0, color: 'var(--warning)', fontWeight: 'bold' }}>{new Intl.NumberFormat('vi-VN').format(selectedOrder.tienThuHo || 0)}đ</p>
                </div>
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowDetailModal(false)}>Đóng</button>
              {selectedOrder.idTaiXe && (
                <button className="btn btn-secondary" onClick={() => { setShowDetailModal(false); handleViewRoute(selectedOrder); }} style={{ background: 'rgba(56, 189, 248, 0.1)', color: '#38bdf8', border: '1px solid rgba(56, 189, 248, 0.3)' }}>
                  <MapIcon size={14} style={{ marginRight: 5 }} /> Xem lộ trình
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      <style>{`
        /* CSS cho chuyển động chấm đứt trên tuyến đường */
        .animated-route {
            stroke-dashoffset: 100;
            animation: dash 5s linear infinite;
        }
        @keyframes dash {
            to {
                stroke-dashoffset: 0;
            }
        }
      `}</style>
    </div>
  );
};

export default DriverDashboardPage;
