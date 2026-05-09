import React, { useEffect, useState, useCallback } from 'react';
import { tuyenDuongApi, taiXeApi } from '../api';
import { MapContainer, TileLayer, Marker, Popup, Polyline } from 'react-leaflet';
// @ts-ignore
import 'leaflet/dist/leaflet.css';
import L from 'leaflet';
import { PREDEFINED_LOCATIONS } from '../utils/locations';

// Sửa lỗi icon Leaflet trong React
delete (L.Icon.Default.prototype as any)._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png',
  iconUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png',
  shadowUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png',
});

// Icon tùy chỉnh màu đỏ cho điểm cuối
const redIcon = new L.Icon({
  iconUrl: 'https://raw.githubusercontent.com/pointhi/leaflet-color-markers/master/img/marker-icon-2x-red.png',
  shadowUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png',
  iconSize: [25, 41], iconAnchor: [12, 41], popupAnchor: [1, -34],
});
const greenIcon = new L.Icon({
  iconUrl: 'https://raw.githubusercontent.com/pointhi/leaflet-color-markers/master/img/marker-icon-2x-green.png',
  shadowUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png',
  iconSize: [25, 41], iconAnchor: [12, 41], popupAnchor: [1, -34],
});

// Hàm hỗ trợ chuyển đổi địa danh sang tọa độ Lat/Lng dựa trên danh sách cấu hình
function getCoord(name: string): [number, number] | null {
  const loc = PREDEFINED_LOCATIONS.find(l => l.name === name);
  return loc ? [loc.lat, loc.lng] : null;
}

const STATUS_MAP: Record<string, string> = {
  CHO_XAC_NHAN: 'warning',
  DANG_THUC_HIEN: 'info',
  HOAN_THANH: 'success',
};

function StatusBadge({ status }: { status: string }) {
  const cls = STATUS_MAP[status] || 'default';
  const labels: Record<string, string> = {
    CHO_XAC_NHAN: '⏳ Chờ xác nhận',
    DANG_THUC_HIEN: '🚚 Đang thực hiện',
    HOAN_THANH: '✅ Hoàn thành',
  };
  return <span className={`badge badge-${cls}`}>{labels[status] || status}</span>;
}

const emptyForm = {
  id: 0, maTuyen: '', idTaiXe: '',
  ngayGiaoHang: '', trangThai: 'CHO_XAC_NHAN',
  tongSoDon: '', soDonHoanThanh: 0,
  diemDau: '', diemCuoi: '',
};

// ——— BẢN ĐỒ ———
const RouteMap = ({ data, taiXeList, selectedId, onSelect }: {
  data: any[], taiXeList: any[], selectedId: number | null, onSelect: (id: number) => void
}) => {
  // Trung tâm: Hưng Yên (trung điểm địa lý các trạm)
  const center: [number, number] = [16.5, 106.5];

  // Khởi tạo danh sách tuyến đường kèm tọa độ để hiển thị trên bản đồ
  const routes = data
    .map(d => ({
      ...d,
      startCoord: getCoord(d.diemDau),
      endCoord: getCoord(d.diemCuoi),
    }))
    .filter(d => d.startCoord && d.endCoord);

  return (
    <div className="chart-card" style={{ padding: 0, overflow: 'hidden', height: 420, marginBottom: 20 }}>
      <MapContainer center={center} zoom={6} style={{ height: '100%', width: '100%' }}>
        <TileLayer
          url="https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png"
          attribution="&copy; OpenStreetMap"
        />

        {/* Vẽ tất cả các trạm */}
        {PREDEFINED_LOCATIONS.map(loc => (
          <Marker key={loc.name} position={[loc.lat, loc.lng]}>
            <Popup>
              <div style={{ color: '#0f172a', fontSize: 13 }}>
                <b>📍 {loc.name}</b>
              </div>
            </Popup>
          </Marker>
        ))}

        {/* Vẽ từng tuyến đường */}
        {routes.map(route => {
          const tx = taiXeList.find((t: any) => t.id === route.idTaiXe);
          const isSelected = route.id === selectedId;
          const color = isSelected ? '#f59e0b' :
            route.trangThai === 'HOAN_THANH' ? '#10b981' :
              route.trangThai === 'DANG_THUC_HIEN' ? '#38bdf8' : '#818cf8';
          const progress = route.tongSoDon > 0
            ? Math.round((route.soDonHoanThanh / route.tongSoDon) * 100) : 0;

          return (
            <React.Fragment key={route.id}>
              {/* Điểm xuất phát */}
              <Marker position={route.startCoord} icon={greenIcon}>
                <Popup>
                  <div style={{ color: '#0f172a', fontSize: 12 }}>
                    <b style={{ color: '#10b981' }}>🟢 Xuất phát</b><br />
                    <b>{route.maTuyen}</b><br />
                    {route.diemDau}
                  </div>
                </Popup>
              </Marker>
              {/* Điểm đích */}
              <Marker position={route.endCoord} icon={redIcon}>
                <Popup>
                  <div style={{ color: '#0f172a', fontSize: 12 }}>
                    <b style={{ color: '#ef4444' }}>🔴 Đích đến</b><br />
                    <b>{route.maTuyen}</b><br />
                    {route.diemCuoi}
                  </div>
                </Popup>
              </Marker>
              {/* Vẽ đường Polyline nối các điểm ghim trên bản đồ */}
              <Polyline
                positions={[route.startCoord, route.endCoord]}
                color={color}
                weight={isSelected ? 5 : 3}
                opacity={isSelected ? 1 : 0.7}
                dashArray={route.trangThai === 'HOAN_THANH' ? undefined : '8, 6'}
                eventHandlers={{ click: () => onSelect(route.id) }}
              >
                <Popup>
                  <div style={{ color: '#0f172a', fontFamily: 'Inter, sans-serif', minWidth: 180 }}>
                    <b style={{ color: '#6366f1', fontSize: 14 }}>🗺️ {route.maTuyen}</b><br />
                    <span>📍 {route.diemDau}</span><br />
                    <span>🏁 {route.diemCuoi}</span><br />
                    Tài xế: {tx ? <b>{tx.hoTen}</b> : <i style={{ color: '#ef4444' }}>Chưa phân công</i>}<br />
                    Tiến độ: <b style={{ color: '#10b981' }}>{progress}%</b> ({route.soDonHoanThanh}/{route.tongSoDon || '?'} đơn)<br />
                    <StatusBadge status={route.trangThai} />
                  </div>
                </Popup>
              </Polyline>
            </React.Fragment>
          );
        })}

        {/* Thông báo nếu chưa có tuyến nào có tọa độ */}
        {routes.length === 0 && data.length > 0 && (
          <Marker position={center}>
            <Popup>Các tuyến chưa có điểm đầu/cuối. Hãy chỉnh sửa từng tuyến.</Popup>
          </Marker>
        )}
      </MapContainer>
    </div>
  );
};

// ——— TRANG CHÍNH ———
const TuyenDuongPage = () => {
  const [data, setData] = useState<any[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(false);
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState({ maTuyen: '' });
  const [showModal, setShowModal] = useState(false);
  const [form, setForm] = useState<any>(emptyForm);
  const [isEdit, setIsEdit] = useState(false);
  const [saving, setSaving] = useState(false);
  const [taiXeList, setTaiXeList] = useState<any[]>([]);
  const [selectedId, setSelectedId] = useState<number | null>(null);

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const res = await tuyenDuongApi.search(page, 10, search.maTuyen || undefined);
      setData(res.data.data || []);
      setTotal(res.data.totalItems || 0);
    } catch { setData([]); }
    finally { setLoading(false); }
  }, [page, search]);

  useEffect(() => { fetchData(); }, [fetchData]);
  useEffect(() => {
    taiXeApi.search(1, 100).then(r => setTaiXeList(r.data.data || [])).catch(() => { });
  }, []);

  const openCreate = () => { setForm(emptyForm); setIsEdit(false); setShowModal(true); };
  const openEdit = (item: any) => {
    setForm({
      ...item,
      idTaiXe: item.idTaiXe?.toString() || '',
      tongSoDon: item.tongSoDon?.toString() || '',
      ngayGiaoHang: item.ngayGiaoHang?.slice(0, 10) || '',
      diemDau: item.diemDau || '',
      diemCuoi: item.diemCuoi || '',
    });
    setIsEdit(true); setShowModal(true);
  };

  const handleSave = async () => {
    if (!form.maTuyen || !form.ngayGiaoHang) {
      alert('Vui lòng nhập mã tuyến và ngày giao hàng!'); return;
    }
    if (!form.diemDau || !form.diemCuoi) {
      alert('Vui lòng chọn điểm xuất phát và điểm đích!'); return;
    }
    if (form.diemDau === form.diemCuoi) {
      alert('Điểm xuất phát và điểm đích không được trùng nhau!'); return;
    }
    setSaving(true);
    try {
      const payload = {
        ...form,
        idTaiXe: form.idTaiXe ? parseInt(form.idTaiXe) : null,
        tongSoDon: form.tongSoDon ? parseInt(form.tongSoDon) : null,
      };
      if (isEdit) await tuyenDuongApi.update(payload);
      else await tuyenDuongApi.create(payload);
      setShowModal(false); fetchData();
    } catch { alert('Có lỗi xảy ra!'); }
    finally { setSaving(false); }
  };

  const handleDelete = async (id: number) => {
    if (!window.confirm('Xác nhận xóa tuyến đường này?')) return;
    try { await tuyenDuongApi.delete(id); fetchData(); }
    catch { alert('Xóa thất bại!'); }
  };

  const totalPages = Math.ceil(total / 10);

  // Preview tọa độ trong modal
  const previewStart = getCoord(form.diemDau);
  const previewEnd = getCoord(form.diemCuoi);

  return (
    <div>
      <div className="page-header">
        <div className="page-header-inner">
          <div>
            <div className="page-breadcrumb">Trang chủ / <span>Tuyến đường</span></div>
            <h1>🗺️ Quản lý & Bản đồ Tuyến đường</h1>
            <p>Các tuyến đường giữa các trạm được hiển thị trực tiếp trên bản đồ</p>
          </div>
          <button className="btn btn-primary" id="tuyen-create-btn" onClick={openCreate}>
            ➕ Tạo tuyến mới
          </button>
        </div>
      </div>

      <div className="page-content">
        {/* BẢN ĐỒ THỰC TẾ */}
        <RouteMap
          data={data}
          taiXeList={taiXeList}
          selectedId={selectedId}
          onSelect={id => setSelectedId(prev => prev === id ? null : id)}
        />

        {/* Chú thích bản đồ */}
        <div style={{ display: 'flex', gap: 16, marginBottom: 16, flexWrap: 'wrap' }}>
          {[
            { color: '#818cf8', label: 'Chờ xác nhận', dash: true },
            { color: '#38bdf8', label: 'Đang thực hiện', dash: true },
            { color: '#10b981', label: 'Hoàn thành', dash: false },
            { color: '#f59e0b', label: 'Đang chọn', dash: false },
          ].map(l => (
            <div key={l.label} style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 12, color: 'var(--text-secondary)' }}>
              <div style={{
                width: 24, height: 3, borderRadius: 2,
                background: l.dash ? 'transparent' : l.color,
                border: l.dash ? `2px dashed ${l.color}` : 'none',
              }} />
              {l.label}
            </div>
          ))}
          <div style={{ fontSize: 12, color: 'var(--text-muted)', marginLeft: 'auto' }}>
            💡 Click vào đường nối trên bản đồ để xem chi tiết tuyến
          </div>
        </div>

        <div className="table-container">
          <div className="table-header">
            <span className="table-title">
              Danh sách tuyến đường
              <span className="table-title-count">{total} tuyến</span>
            </span>
            <div className="table-actions">
              <div className="search-input-wrap">
                <span className="icon">🔍</span>
                <input
                  className="search-input"
                  id="tuyen-search-input"
                  placeholder="Tìm mã tuyến..."
                  value={search.maTuyen}
                  onChange={e => { setSearch({ maTuyen: e.target.value }); setPage(1); }}
                />
              </div>
              <button className="btn btn-secondary btn-icon" title="Tải lại" onClick={fetchData}>🔄</button>
            </div>
          </div>

          {loading ? (
            <div className="loading-wrap"><div className="spinner" /> Đang tải...</div>
          ) : data.length === 0 ? (
            <div className="empty-state">
              <span className="icon">🗺️</span>
              <h3>Chưa có tuyến đường nào</h3>
              <p>Nhấn "➕ Tạo tuyến mới" để lập tuyến giữa các trạm</p>
            </div>
          ) : (
            <table>
              <thead>
                <tr>
                  <th>Mã tuyến</th>
                  <th>Điểm xuất phát</th>
                  <th>Điểm đích</th>
                  <th>Tài xế phụ trách</th>
                  <th>Ngày giao</th>
                  <th>Tiến độ</th>
                  <th>Trạng thái</th>
                  <th>Thao tác</th>
                </tr>
              </thead>
              <tbody>
                {data.map((item: any) => {
                  const tx = taiXeList.find((t: any) => t.id === item.idTaiXe);
                  const progress = item.tongSoDon > 0
                    ? Math.round((item.soDonHoanThanh / item.tongSoDon) * 100) : 0;
                  const isSelected = item.id === selectedId;
                  return (
                    <tr
                      key={item.id}
                      style={{ cursor: 'pointer', background: isSelected ? 'rgba(245,158,11,0.07)' : undefined }}
                      onClick={() => setSelectedId(prev => prev === item.id ? null : item.id)}
                    >
                      <td><span className="cell-primary cell-mono">{item.maTuyen || `#${item.id}`}</span></td>
                      <td>
                        {item.diemDau
                          ? <span style={{ color: '#10b981', fontSize: 13 }}>🟢 {item.diemDau}</span>
                          : <span style={{ color: 'var(--text-muted)' }}>—</span>}
                      </td>
                      <td>
                        {item.diemCuoi
                          ? <span style={{ color: '#ef4444', fontSize: 13 }}>🔴 {item.diemCuoi}</span>
                          : <span style={{ color: 'var(--text-muted)' }}>—</span>}
                      </td>
                      <td>
                        {tx ? (
                          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                            <div className="avatar" style={{ width: 28, height: 28, fontSize: 11, borderRadius: 6, flexShrink: 0 }}>
                              {tx.hoTen?.[0]?.toUpperCase()}
                            </div>
                            <div>
                              <div className="cell-bold">{tx.hoTen}</div>
                              <div className="cell-muted">{tx.bienSoXe}</div>
                            </div>
                          </div>
                        ) : (
                          <span className="badge badge-default">Chưa phân công</span>
                        )}
                      </td>
                      <td>
                        <span style={{ fontSize: 13 }}>📅 {item.ngayGiaoHang?.slice(0, 10) || '—'}</span>
                      </td>
                      <td style={{ minWidth: 140 }}>
                        <div style={{ marginBottom: 3, fontSize: 12, color: 'var(--text-muted)' }}>
                          {item.soDonHoanThanh}/{item.tongSoDon || '?'} đơn
                        </div>
                        <div className="progress-bar">
                          <div
                            className={`progress-fill ${progress >= 100 ? 'green' : progress >= 50 ? 'blue' : 'yellow'}`}
                            style={{ width: `${progress}%` }}
                          />
                        </div>
                        <div style={{ fontSize: 11, color: 'var(--text-muted)', marginTop: 2 }}>{progress}%</div>
                      </td>
                      <td><StatusBadge status={item.trangThai} /></td>
                      <td onClick={e => e.stopPropagation()}>
                        <div style={{ display: 'flex', gap: 5 }}>
                          <button className="btn btn-secondary btn-sm btn-icon" title="Sửa" onClick={() => openEdit(item)}>✏️</button>
                          <button className="btn btn-danger btn-sm btn-icon" title="Xóa" onClick={() => handleDelete(item.id)}>🗑️</button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}

          {totalPages > 1 && (
            <div className="pagination">
              <span className="pagination-info">Trang {page}/{totalPages} — {total} tuyến</span>
              <div className="pagination-btns">
                <button className="page-btn" disabled={page === 1} onClick={() => setPage(1)}>«</button>
                <button className="page-btn" disabled={page === 1} onClick={() => setPage(p => p - 1)}>‹</button>
                {Array.from({ length: Math.min(5, totalPages) }, (_, i) => i + 1).map(p => (
                  <button key={p} className={`page-btn${p === page ? ' active' : ''}`} onClick={() => setPage(p)}>{p}</button>
                ))}
                <button className="page-btn" disabled={page === totalPages} onClick={() => setPage(p => p + 1)}>›</button>
                <button className="page-btn" disabled={page === totalPages} onClick={() => setPage(totalPages)}>»</button>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* MODAL TẠO/SỬA TUYẾN */}
      {showModal && (
        <div className="modal-overlay" onClick={e => e.target === e.currentTarget && setShowModal(false)}>
          <div className="modal" style={{ maxWidth: 560 }}>
            <div className="modal-header">
              <h3>{isEdit ? '✏️ Sửa tuyến đường' : '🗺️ Tạo tuyến mới'}</h3>
              <button className="modal-close" onClick={() => setShowModal(false)}>×</button>
            </div>
            <div className="modal-body">
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">Mã tuyến <span className="required">*</span></label>
                  <input className="form-control" placeholder="VD: HN-HY-001" value={form.maTuyen}
                    onChange={e => setForm({ ...form, maTuyen: e.target.value })} />
                </div>
                <div className="form-group">
                  <label className="form-label">Ngày giao hàng <span className="required">*</span></label>
                  <input className="form-control" type="date" value={form.ngayGiaoHang}
                    onChange={e => setForm({ ...form, ngayGiaoHang: e.target.value })} />
                </div>
              </div>

              {/* CHỌN ĐIỂM ĐẦU / CUỐI — CỐT LÕI NGHIỆP VỤ */}
              <div className="form-section-title" style={{ color: 'var(--primary)', marginBottom: 8, fontWeight: 600 }}>
                📍 Lộ trình tuyến đường
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">🟢 Điểm xuất phát <span className="required">*</span></label>
                  <select className="form-control" value={form.diemDau}
                    onChange={e => setForm({ ...form, diemDau: e.target.value })}>
                    <option value="">-- Chọn trạm xuất phát --</option>
                    {PREDEFINED_LOCATIONS.map(l => (
                      <option key={l.name} value={l.name} disabled={l.name === form.diemCuoi}>
                        {l.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">🔴 Điểm đích <span className="required">*</span></label>
                  <select className="form-control" value={form.diemCuoi}
                    onChange={e => setForm({ ...form, diemCuoi: e.target.value })}>
                    <option value="">-- Chọn trạm đích --</option>
                    {PREDEFINED_LOCATIONS.map(l => (
                      <option key={l.name} value={l.name} disabled={l.name === form.diemDau}>
                        {l.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Preview khi đã chọn đủ 2 điểm */}
              {previewStart && previewEnd && (
                <div style={{
                  background: 'rgba(16,185,129,0.07)', border: '1px solid rgba(16,185,129,0.25)',
                  borderRadius: 10, padding: '10px 16px', marginBottom: 12,
                  fontSize: 13, display: 'flex', alignItems: 'center', gap: 10
                }}>
                  <span style={{ color: '#10b981' }}>✅</span>
                  <span>Tuyến: <b style={{ color: '#10b981' }}>{form.diemDau}</b></span>
                  <span style={{ color: 'var(--text-muted)' }}>→</span>
                  <span><b style={{ color: '#ef4444' }}>{form.diemCuoi}</b></span>
                  <span style={{ marginLeft: 'auto', color: 'var(--text-muted)', fontSize: 11 }}>
                    sẽ hiển thị trên bản đồ
                  </span>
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

              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">Tổng số đơn</label>
                  <input className="form-control" type="number" placeholder="0" value={form.tongSoDon}
                    onChange={e => setForm({ ...form, tongSoDon: e.target.value })} />
                </div>
                <div className="form-group">
                  <label className="form-label">Trạng thái</label>
                  <select className="form-control" value={form.trangThai}
                    onChange={e => setForm({ ...form, trangThai: e.target.value })}>
                    <option value="CHO_XAC_NHAN">⏳ Chờ xác nhận</option>
                    <option value="DANG_THUC_HIEN">🚚 Đang thực hiện</option>
                    <option value="HOAN_THANH">✅ Hoàn thành</option>
                  </select>
                </div>
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowModal(false)}>Huỷ</button>
              <button className="btn btn-primary" onClick={handleSave} disabled={saving}>
                {saving
                  ? <><span className="spinner" style={{ width: 16, height: 16, borderWidth: 2 }} /> Đang lưu...</>
                  : isEdit ? '💾 Cập nhật' : '✅ Tạo tuyến'
                }
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default TuyenDuongPage;
