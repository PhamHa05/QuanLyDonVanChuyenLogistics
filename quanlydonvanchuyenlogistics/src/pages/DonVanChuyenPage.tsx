import React, { useEffect, useState, useCallback } from 'react';
import { donVanChuyenApi, taiXeApi } from '../api';
import { MapContainer, TileLayer, Marker, Popup, Polyline } from 'react-leaflet';
import L from 'leaflet';
import { Map as MapIcon, Navigation, Truck, MapPin } from 'lucide-react';
import { PREDEFINED_LOCATIONS, getCoordinatesByName } from '../utils/locations';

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
});

// Custom icon cho tài xế
const driverIcon = new L.Icon({
  iconUrl: 'https://raw.githubusercontent.com/pointhi/leaflet-color-markers/master/img/marker-icon-2x-green.png',
  shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/0.7.7/images/marker-shadow.png',
  iconSize: [25, 41],
  iconAnchor: [12, 41],
  popupAnchor: [1, -34],
});

// Chuyển đổi địa chỉ văn bản sang tọa độ GPS (Geocoding)
const geocode = async (address: string): Promise<[number, number] | null> => {
  const predef = getCoordinatesByName(address); // Ưu tiên tìm trong danh sách trạm cố định
  if (predef) return predef;
  try {
    // Gọi API OpenStreetMap để tìm tọa độ địa chỉ tự do
    const res = await fetch(`https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(address + ', Vietnam')}&limit=1`);
    const data = await res.json();
    if (data && data.length > 0) return [parseFloat(data[0].lat), parseFloat(data[0].lon)];
  } catch (e) { }
  return null;
};

// Lấy dữ liệu đường đi thực tế giữa 2 điểm từ máy chủ OSRM (Routing)
const getRoute = async (start: [number, number], end: [number, number]): Promise<[number, number][]> => {
  try {
    const res = await fetch(`https://router.project-osrm.org/route/v1/driving/${start[1]},${start[0]};${end[1]},${end[0]}?overview=full&geometries=geojson`);
    const data = await res.json();
    if (data.routes && data.routes.length > 0) {
      // Chuyển đổi định dạng tọa độ [lng, lat] từ API sang [lat, lng] cho Leaflet
      return data.routes[0].geometry.coordinates.map((c: any) => [c[1], c[0]]);
    }
  } catch (e) { }
  return [start, end]; // Mặc định trả về đường thẳng nếu API lỗi
};

// Danh mục cấu hình trạng thái vận đơn để đồng bộ dữ liệu với Backend
const STATUS_OPTIONS = [
  { value: '', label: 'Tất cả trạng thái' },
  { value: 'CHO_LAY_HANG', label: 'Chờ lấy hàng' },
  { value: 'DANG_GIAO', label: 'Đang giao' },
  { value: 'HOAN_THANH', label: 'Hoàn thành' },
  { value: 'THAT_BAI', label: 'Giao thất bại' },
];

// Danh sách các phân loại hàng hóa thông dụng
const LOAI_HANG = ['Hàng điện tử', 'Quần áo', 'Thực phẩm', 'Hàng vỡ dễ bể', 'Tài liệu', 'Khác'];

// Cấu hình các gói dịch vụ vận chuyển và tên hiển thị tương ứng
const LOAI_DV = [
  { label: 'Tiêu Chuẩn', value: 'THONG_THUONG' },
  { label: 'Nhanh', value: 'NHANH' },
  { label: 'Hỏa Tốc', value: 'HOA_TOC' }
];

const emptyForm = {
  id: 0, maVanDon: '', tenNguoiGui: '', sdtNguoiGui: '', diaChiLayHang: '',
  tenNguoiNhan: '', sdtNguoiNhan: '', diaChiGiaoHang: '',
  loaiHang: '', khoiLuong: '', tienThuHo: '', loaiDichVu: '',
  trangThai: 'CHO_LAY_HANG', idTaiXe: '', idTuyenDuong: '',
  phiVanChuyen: 0, ghiChu: '',
};

function StatusBadge({ status }: { status: string }) {
  if (status === 'CHO_LAY_HANG') return <span className="badge badge-warning">⏳ Chờ lấy hàng</span>;
  if (status === 'DANG_GIAO') return <span className="badge badge-info">🚚 Đang giao</span>;
  if (status === 'HOAN_THANH') return <span className="badge badge-success">✅ Hoàn thành</span>;
  if (status === 'THAT_BAI') return <span className="badge badge-danger">❌ Thất bại</span>;
  return <span className="badge badge-default">{status}</span>;
}

const fmtMoney = (n: number) => new Intl.NumberFormat('vi-VN').format(n) + ' ₫';

export default function DonVanChuyenPage() {
  const [data, setData] = useState<any[]>([]); // Lưu danh sách đơn hàng để hiển thị lên bảng
  const [total, setTotal] = useState(0); // Tổng số đơn hàng có trong hệ thống (để phân trang)
  const [loading, setLoading] = useState(false); // Trạng thái đang tải dữ liệu (hiện vòng xoay)
  const [page, setPage] = useState(1); // Số trang hiện tại người dùng đang xem
  const pageSize = 10; // Quy định hiển thị 10 đơn hàng trên mỗi trang
  const [search, setSearch] = useState({ maVanDon: '', trangThai: '' }); // Lưu thông tin người dùng nhập để tìm kiếm
  const [showModal, setShowModal] = useState(false); // Ẩn hoặc Hiện bảng nhập liệu (Modal)
  const [form, setForm] = useState<any>(emptyForm); // Lưu toàn bộ dữ liệu đang nhập trên Form
  const [isEdit, setIsEdit] = useState(false); // Đánh dấu là đang "Sửa" hay "Thêm mới"
  const [saving, setSaving] = useState(false); // Trạng thái đang đợi máy chủ lưu dữ liệu
  const [taiXeList, setTaiXeList] = useState<any[]>([]); // Lưu danh sách tài xế để chọn trong Dropdown

  // Các biến phục vụ hiển thị Bản đồ lộ trình
  const [showRouteModal, setShowRouteModal] = useState(false); // Ẩn/Hiện cửa sổ bản đồ
  const [selectedOrder, setSelectedOrder] = useState<any>(null); // Đơn hàng đang được chọn để xem map
  const [routePoints, setRoutePoints] = useState<[number, number][]>([]); // Mảng các tọa độ để vẽ đường đi thực tế

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const res = await donVanChuyenApi.search(
        page, pageSize,
        search.maVanDon || undefined,
        search.trangThai || undefined,
      );
      setData(res.data.data || []);
      setTotal(res.data.totalItems || 0);
    } catch { setData([]); }
    finally { setLoading(false); }
  }, [page, pageSize, search]);

  useEffect(() => { fetchData(); }, [fetchData]);
  useEffect(() => {
    taiXeApi.search(1, 100).then(r => setTaiXeList(r.data.data || [])).catch(() => { });
  }, []);

  const openCreate = () => { setForm(emptyForm); setIsEdit(false); setShowModal(true); };
  const openEdit = (item: any) => {
    setForm({
      ...item,
      khoiLuong: String(item.khoiLuong ?? ''),
      tienThuHo: String(item.tienThuHo ?? ''),
      idTaiXe: String(item.idTaiXe ?? ''),
      idTuyenDuong: String(item.idTuyenDuong ?? ''),
      phiVanChuyen: item.phiVanChuyen || 0,
      ghiChu: item.ghiChu || '',
    });
    setIsEdit(true); setShowModal(true);
  };

  // Hàm tự động tính toán cước phí dựa trên Khối lượng và Loại dịch vụ
  const calculateFee = (khoiLuong: number, loaiDichVu: string): number => {
    let base = 15000; // Giá sàn tối thiểu
    const kg = parseFloat(String(khoiLuong)) || 0;
    if (kg > 0.5) base += (kg - 0.5) * 5000; // Cứ mỗi 0.5kg tiếp theo thì cộng thêm tiền
    if (loaiDichVu === 'NHANH') base *= 1.5; // Giao nhanh thì nhân hệ số 1.5
    if (loaiDichVu === 'HOA_TOC') base *= 2.5; // Hỏa tốc thì nhân hệ số 2.5
    return Math.round(base); // Trả về số tiền đã làm tròn
  };

  // Hàm xử lý khi nhấn nút "Lưu" trên Form (Thêm mới hoặc Cập nhật)
  const handleSave = async () => {
    if (!form.tenNguoiNhan || !form.diaChiGiaoHang) {
      alert('Vui lòng nhập tên người nhận và địa chỉ giao hàng!'); return;
    }
    setSaving(true); // Bật trạng thái đang lưu
    try {
      const khoiLuong = parseFloat(form.khoiLuong) || 0;
      const phiVanChuyen = calculateFee(khoiLuong, form.loaiDichVu); // Tính lại tiền lần cuối trước khi lưu
      const payload = {
        ...form,
        khoiLuong,
        tienThuHo: parseFloat(form.tienThuHo) || 0,
        phiVanChuyen, // Ghi đè phí vận chuyển mới tính
        idTaiXe: form.idTaiXe ? parseInt(form.idTaiXe) : null,
        idTuyenDuong: form.idTuyenDuong ? parseInt(form.idTuyenDuong) : null,
      };

      // Nếu đang ở chế độ Sửa thì gọi API Update, ngược lại gọi API Create
      if (isEdit) await donVanChuyenApi.update(payload);
      else await donVanChuyenApi.create(payload);

      setShowModal(false); // Đóng bảng nhập liệu
      fetchData(); // Tải lại danh sách mới từ Server
    } catch (e: any) {
      alert(e.response?.data?.message || 'Có lỗi xảy ra!');
    } finally {
      setSaving(false); // Tắt trạng thái lưu
    }
  };

  const handleDelete = async (id: number) => {
    const order = data.find(d => d.id === id);
    if (!order) return;

    // Cảnh báo nếu đơn đang hoạt động
    if (order.trangThai === 'DANG_GIAO' || order.trangThai === 'DA_LAY_HANG') {
      alert(`Không thể xóa đơn "${order.maVanDon}" đang trong quá trình giao hàng!\nHãy cập nhật trạng thái thành Hoàn thành hoặc Thất bại trước.`);
      return;
    }

    if (!window.confirm(`Xác nhận xóa đơn hàng "${order.maVanDon}"?\nHành động này không thể hoàn tác!`)) return;

    try {
      await donVanChuyenApi.delete(id);
      fetchData();
      alert('Đã xóa đơn hàng thành công!');
    } catch (err: any) {
      const msg = err?.response?.data?.message || err?.response?.data || '';
      if (err?.response?.status === 404) {
        alert('Đơn hàng không tồn tại hoặc đã bị xóa trước đó.');
        fetchData();
      } else {
        alert('Xóa thất bại: ' + (msg || 'Lỗi không xác định. Vui lòng thử lại.'));
      }
    }
  };

  const totalPages = Math.ceil(total / pageSize);

  //Xem tuyến đường
  const handleViewRoute = async (order: any) => {
    setSelectedOrder(order); //Lưu thông tin của đơn hàng
    setShowRouteModal(true); //hiển thị một cửa sổ chứa bản đồ
    setRoutePoints([]); // Clear đường cũ

    let startCoord = await geocode(order.diaChiLayHang);
    let endCoord = await geocode(order.diaChiGiaoHang);

    if (!startCoord) startCoord = [20.8524 + (Math.random() - 0.5) * 0.02, 106.0718 + (Math.random() - 0.5) * 0.02];
    if (!endCoord) endCoord = [startCoord[0] + (Math.random() > 0.5 ? 1 : -1) * (0.02 + Math.random() * 0.05), startCoord[1] + (Math.random() > 0.5 ? 1 : -1) * (0.02 + Math.random() * 0.05)];

    const route = await getRoute(startCoord, endCoord);
    setRoutePoints(route);
  };

  return (
    <div>
      {/* Header */}
      <div className="page-header">
        <div className="page-header-inner">
          <div>
            <div className="page-breadcrumb">Trang chủ / <span>Đơn vận chuyển</span></div>
            <h1>📦 Quản lý đơn vận chuyển</h1>
            <p>Tạo, theo dõi và quản lý toàn bộ đơn hàng trong hệ thống</p>
          </div>
          <button className="btn btn-primary" id="don-vanchuyen-create-btn" onClick={openCreate}>
            ➕ Tạo đơn mới
          </button>
        </div>
      </div>

      <div className="page-content">
        <div className="table-container">
          {/* Table header */}
          <div className="table-header">
            <span className="table-title">
              Danh sách đơn hàng
              <span className="table-title-count">{total} đơn</span>
            </span>
            <div className="table-actions">
              <div className="search-input-wrap">
                <span className="icon">🔍</span>
                <input
                  className="search-input"
                  id="don-search-input"
                  placeholder="Tìm mã vận đơn..."
                  value={search.maVanDon}
                  onChange={e => { setSearch(s => ({ ...s, maVanDon: e.target.value })); setPage(1); }}
                />
              </div>
              <select
                className="form-control"
                style={{ width: 180, padding: '9px 12px' }}
                value={search.trangThai}
                onChange={e => { setSearch(s => ({ ...s, trangThai: e.target.value })); setPage(1); }}
              >
                {STATUS_OPTIONS.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
              </select>
              <button className="btn btn-secondary btn-icon" title="Tải lại" onClick={fetchData}>🔄</button>
            </div>
          </div>

          {/* Content */}
          {loading ? (
            <div className="loading-wrap"><div className="spinner" /> Đang tải...</div>
          ) : data.length === 0 ? (
            <div className="empty-state">
              <span className="icon">📭</span>
              <h3>Không có đơn hàng nào</h3>
              <p>Thử tạo đơn mới hoặc thay đổi bộ lọc</p>
            </div>
          ) : (
            <table>
              <thead>
                <tr>
                  <th>Mã vận đơn</th><th>Người gửi</th><th>Người nhận</th>
                  <th>Loại hàng</th><th>KL (kg)</th><th>Cước phí</th><th>COD</th>
                  <th>Dịch vụ</th><th>Trạng thái</th><th>Thao tác</th>
                </tr>
              </thead>
              <tbody>
                {data.map((item: any) => (
                  <tr key={item.id}>
                    <td><span className="cell-primary cell-mono">{item.maVanDon || `#${item.id}`}</span></td>
                    <td>
                      <div className="cell-bold">{item.tenNguoiGui || '—'}</div>
                      <div className="cell-muted">{item.sdtNguoiGui}</div>
                    </td>
                    <td>
                      <div className="cell-bold">{item.tenNguoiNhan}</div>
                      <div className="cell-muted">{item.sdtNguoiNhan}</div>
                    </td>
                    <td>
                      {item.loaiHang
                        ? <span className="badge badge-default">{item.loaiHang}</span>
                        : <span style={{ color: 'var(--text-muted)' }}>—</span>}
                    </td>
                    <td>{item.khoiLuong ? `${item.khoiLuong}` : '—'}</td>
                    <td>
                      <span className="cell-money" style={{ color: 'var(--info)' }}>{fmtMoney(item.phiVanChuyen || 0)}</span>
                    </td>
                    <td>
                      {item.tienThuHo > 0
                        ? <span className="cell-money">{fmtMoney(item.tienThuHo)}</span>
                        : <span style={{ color: 'var(--text-muted)' }}>—</span>}
                    </td>
                    <td>
                      {item.loaiDichVu
                        ? <span className="badge badge-primary">{LOAI_DV.find(l => l.value === item.loaiDichVu)?.label || item.loaiDichVu}</span>
                        : <span style={{ color: 'var(--text-muted)' }}>—</span>}
                    </td>
                    <td>
                      <StatusBadge status={item.trangThai} />
                      {item.trangThai === 'THAT_BAI' && item.ghiChu && (
                        <div style={{ fontSize: 10, color: '#ef4444', marginTop: 3, fontStyle: 'italic', maxWidth: 120 }}>
                          ⚠ {item.ghiChu}
                        </div>
                      )}
                    </td>
                    <td>
                      <div style={{ display: 'flex', gap: 5 }}>
                        <button className="btn btn-secondary btn-sm btn-icon" title="Xem tuyến đường" onClick={() => handleViewRoute(item)} style={{ background: 'rgba(56, 189, 248, 0.1)', color: '#38bdf8', border: 'none' }}><MapIcon size={14} /></button>
                        <button className="btn btn-secondary btn-sm btn-icon" title="Sửa" onClick={() => openEdit(item)}>✏️</button>
                        <button className="btn btn-danger btn-sm btn-icon" title="Xóa" onClick={() => handleDelete(item.id)}>🗑️</button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}

          {/* Pagination */}
          {totalPages > 1 && (
            <div className="pagination">
              <span className="pagination-info">Trang {page}/{totalPages} — Tổng {total} đơn</span>
              <div className="pagination-btns">
                <button className="page-btn" disabled={page === 1} onClick={() => setPage(1)}>«</button>
                <button className="page-btn" disabled={page === 1} onClick={() => setPage(p => p - 1)}>‹</button>
                {Array.from({ length: Math.min(5, totalPages) }, (_, i) => {
                  const s = Math.max(1, Math.min(page - 2, totalPages - 4));
                  return s + i;
                }).map(p => (
                  <button key={p} className={`page-btn${p === page ? ' active' : ''}`} onClick={() => setPage(p)}>{p}</button>
                ))}
                <button className="page-btn" disabled={page === totalPages} onClick={() => setPage(p => p + 1)}>›</button>
                <button className="page-btn" disabled={page === totalPages} onClick={() => setPage(totalPages)}>»</button>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* MODAL */}
      {showModal && (
        <div className="modal-overlay" onClick={e => { if (e.target === e.currentTarget) setShowModal(false); }}>
          <div className="modal modal-lg">
            <div className="modal-header">
              <h3>{isEdit ? '✏️ Sửa đơn vận chuyển' : '📦 Tạo đơn vận chuyển mới'}</h3>
              <button className="modal-close" onClick={() => setShowModal(false)}>×</button>
            </div>
            <div className="modal-body">
              <div className="form-section-title">📋 Thông tin đơn hàng</div>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">Mã vận đơn</label>
                  <input className="form-control" placeholder="VD: LOGI-2024001" value={form.maVanDon}
                    onChange={e => setForm({ ...form, maVanDon: e.target.value })} />
                </div>
                <div className="form-group">
                  <label className="form-label">Loại hàng</label>
                  <select className="form-control" value={form.loaiHang}
                    onChange={e => setForm({ ...form, loaiHang: e.target.value })}>
                    <option value="">-- Chọn loại hàng --</option>
                    {LOAI_HANG.map(l => <option key={l} value={l}>{l}</option>)}
                  </select>
                </div>
              </div>

              <div className="form-section-title">📤 Thông tin người gửi</div>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">Tên người gửi</label>
                  <input className="form-control" placeholder="Nguyễn Văn A" value={form.tenNguoiGui}
                    onChange={e => setForm({ ...form, tenNguoiGui: e.target.value })} />
                </div>
                <div className="form-group">
                  <label className="form-label">Số điện thoại</label>
                  <input className="form-control" placeholder="0912345678" value={form.sdtNguoiGui}
                    onChange={e => setForm({ ...form, sdtNguoiGui: e.target.value })} />
                </div>
              </div>
              <div className="form-group">
                <label className="form-label">Điểm lấy hàng <span className="required">*</span></label>
                <select className="form-control" value={form.diaChiLayHang}
                  onChange={e => setForm({ ...form, diaChiLayHang: e.target.value })}>
                  <option value="">-- Chọn điểm lấy hàng --</option>
                  {PREDEFINED_LOCATIONS.map(l => <option key={l.name} value={l.name}>{l.name}</option>)}
                </select>
              </div>

              <div className="form-section-title">📥 Thông tin người nhận</div>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">Tên người nhận <span className="required">*</span></label>
                  <input className="form-control" placeholder="Trần Thị B" value={form.tenNguoiNhan}
                    onChange={e => setForm({ ...form, tenNguoiNhan: e.target.value })} />
                </div>
                <div className="form-group">
                  <label className="form-label">Số điện thoại</label>
                  <input className="form-control" placeholder="0987654321" value={form.sdtNguoiNhan}
                    onChange={e => setForm({ ...form, sdtNguoiNhan: e.target.value })} />
                </div>
              </div>
              <div className="form-group">
                <label className="form-label">Điểm giao hàng đích <span className="required">*</span></label>
                <select className="form-control" value={form.diaChiGiaoHang}
                  onChange={e => setForm({ ...form, diaChiGiaoHang: e.target.value })}>
                  <option value="">-- Chọn điểm giao hàng --</option>
                  {PREDEFINED_LOCATIONS.map(l => <option key={l.name} value={l.name}>{l.name}</option>)}
                </select>
              </div>

              <div className="form-section-title">⚙️ Thông tin vận chuyển</div>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">Khối lượng (kg)</label>
                  <input className="form-control" type="number" placeholder="0.5" value={form.khoiLuong}
                    onChange={e => setForm({ ...form, khoiLuong: e.target.value })} />
                </div>
                <div className="form-group">
                  <label className="form-label">Tiền thu hộ COD (₫)</label>
                  <input className="form-control" type="number" placeholder="0" value={form.tienThuHo}
                    onChange={e => setForm({ ...form, tienThuHo: e.target.value })} />
                </div>
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">Loại dịch vụ</label>
                  {/* Lựa chọn loại hình dịch vụ vận chuyển để hệ thống tính toán cước phí */}
                  <select className="form-control" value={form.loaiDichVu}
                    onChange={e => setForm({ ...form, loaiDichVu: e.target.value })}>
                    <option value="">-- Chọn dịch vụ --</option>
                    {LOAI_DV.map(l => <option key={l.value} value={l.value}>{l.label}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Trạng thái</label>
                  {/* Cập nhật trạng thái vận hành hiện tại của đơn hàng trong hệ thống */}
                  <select className="form-control" value={form.trangThai}
                    onChange={e => setForm({ ...form, trangThai: e.target.value })}>
                    {STATUS_OPTIONS.filter(o => o.value).map(o =>
                      <option key={o.value} value={o.value}>{o.label}</option>)}
                  </select>
                </div>
              </div>

              {/* Preview cước phí tự động */}
              <div style={{
                background: 'linear-gradient(135deg, rgba(99,102,241,0.08) 0%, rgba(56,189,248,0.08) 100%)',
                border: '1px solid rgba(99,102,241,0.25)',
                borderRadius: 10, padding: '12px 16px',
                display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12
              }}>
                <div>
                  <div style={{ fontSize: 12, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: 1 }}>Cước phí vận chuyển</div>
                  <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>Tự động tính theo KL & dịch vụ</div>
                </div>
                <div style={{ textAlign: 'right' }}>
                  <div style={{ fontSize: 20, fontWeight: 800, color: 'var(--info)' }}>
                    {new Intl.NumberFormat('vi-VN').format(
                      form.phiVanChuyen > 0
                        ? form.phiVanChuyen
                        : calculateFee(parseFloat(form.khoiLuong) || 0.5, form.loaiDichVu)
                    )} ₫
                  </div>
                </div>
              </div>

              {form.trangThai === 'THAT_BAI' && (
                <div className="form-group" style={{ background: 'rgba(239, 68, 68, 0.05)', padding: 15, borderRadius: 8, border: '1px solid rgba(239, 68, 68, 0.2)' }}>
                  <label className="form-label" style={{ color: '#ef4444', fontWeight: 'bold' }}>⚠️ Lý do giao hàng thất bại (Nghiệp vụ sự cố)</label>
                  <textarea
                    className="form-control"
                    placeholder="Nhập chi tiết lý do: Khách từ chối nhận, không liên lạc được, sai địa chỉ..."
                    value={form.ghiChu}
                    onChange={e => setForm({ ...form, ghiChu: e.target.value })}
                    rows={2}
                  />
                </div>
              )}

              <div className="form-group">
                <label className="form-label">Phân công tài xế</label>
                <select className="form-control" value={form.idTaiXe}
                  onChange={e => setForm({ ...form, idTaiXe: e.target.value })}>
                  <option value="">-- Chưa phân công --</option>
                  {taiXeList.map((tx: any) => (
                    <option key={tx.id} value={tx.id}>
                      {tx.hoTen} — {tx.bienSoXe} {tx.dangSanSang ? '🟢' : '🔴'}
                    </option>
                  ))}
                </select>
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowModal(false)}>Huỷ</button>
              <button className="btn btn-primary" onClick={handleSave} disabled={saving}>
                {saving
                  ? <><span className="spinner" style={{ width: 16, height: 16, borderWidth: 2 }} /> Đang lưu...</>
                  : isEdit ? '💾 Cập nhật đơn' : '✅ Tạo đơn mới'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL HIỂN THỊ LỘ TRÌNH CHUYÊN NGHIỆP DÀNH CHO QUẢN TRỊ */}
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
                    <div style={{ fontSize: '11px', color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.5px' }}>Vị trí xuất phát</div>
                    <div style={{ fontSize: '13px', color: 'var(--text-primary)', fontWeight: 500 }}>Vị trí tài xế/bưu cục hiện tại</div>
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
              <div style={{ height: '400px', width: '100%', position: 'relative', background: '#f8fafc' }}>
                {routePoints.length === 0 ? (
                  <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '100%', color: 'var(--text-muted)' }}>
                    <span className="spinner" style={{ marginRight: '10px' }} /> Đang tính toán lộ trình thực tế...
                  </div>
                ) : (
                  <MapContainer
                    center={routePoints[Math.floor(routePoints.length / 2)]} // Tâm là điểm giữa
                    zoom={14}
                    style={{ height: '100%', width: '100%', background: '#1e293b' }}
                  >
                    <TileLayer
                      url="https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png"
                    />

                    {/* Tuyến đường nối */}
                    <Polyline
                      positions={routePoints}
                      color="#3b82f6"
                      weight={5}
                      opacity={0.8}
                      lineJoin="round"
                    />

                    {/* Marker Tài xế */}
                    <Marker position={routePoints[0]} icon={driverIcon}>
                      <Popup>
                        <b>Vị trí xuất phát</b><br />{selectedOrder.diaChiLayHang}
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

                <div style={{ position: 'absolute', bottom: '20px', left: '20px', zIndex: 400, background: 'var(--glass-bg)', padding: '12px 16px', borderRadius: '12px', border: '1px solid var(--card-border)', boxShadow: 'var(--shadow)', display: 'flex', gap: '20px' }}>
                  <div>
                    <div style={{ fontSize: '11px', color: 'var(--text-muted)', marginBottom: '4px' }}>Ước tính khoảng cách</div>
                    <div style={{ color: 'var(--text-primary)', fontWeight: 'bold', fontSize: '18px' }}>
                      {routePoints.length > 0 ? Math.round(Math.abs(routePoints[routePoints.length - 1][0] - routePoints[0][0]) * 100 + Math.abs(routePoints[routePoints.length - 1][1] - routePoints[0][1]) * 100) : 0} km
                    </div>
                  </div>
                </div>
              </div>
            </div>

            <div className="modal-footer">
              <button className="btn btn-primary" onClick={() => setShowRouteModal(false)}>Đóng Bản Đồ</button>
            </div>
          </div>
        </div>
      )}

      <style>{`
        .animated-route {
            stroke-dashoffset: 100;
            animation: dash 5s linear infinite;
        }
        @keyframes dash {
            to { stroke-dashoffset: 0; }
        }
      `}</style>
    </div>
  );
}
