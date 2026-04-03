import React, { useEffect, useState, useCallback, useMemo } from 'react';
import { tuyenDuongApi, taiXeApi } from '../api';
import { MapContainer, TileLayer, Marker, Popup, Polyline, useMapEvents } from 'react-leaflet';
// @ts-ignore
import 'leaflet/dist/leaflet.css';
import L from 'leaflet';

// Sửa lỗi hiển thị icon của Leaflet trong React
delete (L.Icon.Default.prototype as any)._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png',
  iconUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png',
  shadowUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png',
});

const STATUS_MAP: Record<string, string> = {
  CHO_XAC_NHAN:   'warning',
  DANG_THUC_HIEN: 'info',
  HOAN_THANH:     'success',
};

function StatusBadge({ status }: { status: string }) {
  const cls = STATUS_MAP[status] || 'default';
  const labels: Record<string,string> = {
    CHO_XAC_NHAN:   '⏳ Chờ xác nhận',
    DANG_THUC_HIEN: '🚚 Đang thực hiện',
    HOAN_THANH:     '✅ Hoàn thành',
  };
  return <span className={`badge badge-${cls}`}>{labels[status] || status}</span>;
}

const emptyForm = {
  id: 0, maTuyen: '', idTaiXe: '',
  ngayGiaoHang: '', trangThai: 'CHO_XAC_NHAN',
  tongSoDon: '', soDonHoanThanh: 0,
};

// Map Event Component để bắt lượt click
const MapClickHandler = ({ onMapClick }: { onMapClick: (latlng: any) => void }) => {
  useMapEvents({
    click(e) { onMapClick(e.latlng); },
  });
  return null;
};

// COMPONENT BẢN ĐỒ
const RouteMap = ({ data, taiXeList }: { data: any[], taiXeList: any[] }) => {
  const [routePoints, setRoutePoints] = useState<[number, number][]>([]);

  // Giả lập toạ độ thời gian thực cho Tuyến đường (Lấy trung tâm là Hưng Yên)
  const markers = useMemo(() => data.map((d: any) => ({
    ...d,
    lat: 20.8524 + (d.id % 5 - 2) * 0.05 + (Math.random() * 0.01),
    lng: 106.0718 + (d.id % 4 - 1.5) * 0.05 + (Math.random() * 0.01),
  })), [data]);

  const handleMapClick = (latlng: any) => {
    setRoutePoints(prev => {
      if (prev.length >= 2) return [[latlng.lat, latlng.lng]];
      return [...prev, [latlng.lat, latlng.lng]];
    });
  };

  return (
    <div className="chart-card" style={{ padding: 0, overflow: 'hidden', height: 400, marginBottom: 20 }}>
      <MapContainer center={[20.8524, 106.0718]} zoom={12} style={{ height: '100%', width: '100%', background: '#1e2d45' }}>
        <MapClickHandler onMapClick={handleMapClick} />
        <TileLayer
          url="https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png"
          attribution='&copy; OpenStreetMap'
        />
        {/* Điểm lộ trình click */}
        {routePoints.map((p, i) => (
          <Marker key={`p-${i}`} position={p}>
            <Popup>Trạm {i === 0 ? 'Xuất phát' : 'Đích đến'}</Popup>
          </Marker>
        ))}
        {routePoints.length === 2 && (
          <Polyline positions={routePoints} color="#ef4444" weight={4} dashArray="5, 10" />
        )}

        {/* Các đơn vị vận tải */}
        {markers.map((m: any) => {
          const tx = taiXeList.find((t:any) => t.id === m.idTaiXe);
          return (
            <Marker key={m.id} position={[m.lat, m.lng]}>
              <Popup>
                <div style={{ color: '#0f172a', fontFamily: 'Inter, sans-serif' }}>
                    <b style={{ color: '#6366f1', fontSize: 14 }}>Mã: {m.maTuyen}</b><br/>
                    Tài xế: {tx ? <b>{tx.hoTen}</b> : <i style={{color: '#ef4444'}}>Chưa phân công</i>}<br/>
                    Trạng thái: <b>{m.trangThai}</b><br/>
                    Tiến độ: <span style={{ color: '#10b981', fontWeight: 'bold' }}>{m.soDonHoanThanh}/{m.tongSoDon || 0}</span> đơn
                </div>
              </Popup>
            </Marker>
          );
        })}
      </MapContainer>
    </div>
  );
};
const TuyenDuongPage = () => {
  const [data, setData]           = useState<any[]>([]);
  const [total, setTotal]         = useState(0);
  const [loading, setLoading]     = useState(false);
  const [page, setPage]           = useState(1);
  const [search, setSearch]       = useState({ maTuyen: '' });
  const [showModal, setShowModal] = useState(false);
  const [form, setForm]           = useState<any>(emptyForm);
  const [isEdit, setIsEdit]       = useState(false);
  const [saving, setSaving]       = useState(false);
  const [taiXeList, setTaiXeList] = useState<any[]>([]);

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
    taiXeApi.search(1, 100)
      .then(r => setTaiXeList(r.data.data || []))
      .catch(() => {});
  }, []);

  const openCreate = () => { setForm(emptyForm); setIsEdit(false); setShowModal(true); };
  const openEdit   = (item: any) => {
    setForm({
      ...item,
      idTaiXe:      item.idTaiXe?.toString() || '',
      tongSoDon:    item.tongSoDon?.toString() || '',
      ngayGiaoHang: item.ngayGiaoHang?.slice(0, 10) || '',
    });
    setIsEdit(true); setShowModal(true);
  };

  const handleSave = async () => {
    if (!form.maTuyen || !form.ngayGiaoHang) {
      alert('Vui lòng nhập mã tuyến và ngày giao hàng!'); return;
    }
    setSaving(true);
    try {
      const payload = {
        ...form,
        idTaiXe:   form.idTaiXe   ? parseInt(form.idTaiXe)   : null,
        tongSoDon: form.tongSoDon ? parseInt(form.tongSoDon) : null,
      };
      if (isEdit) await tuyenDuongApi.update(payload);
      else        await tuyenDuongApi.create(payload);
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

  return (
    <div>
      <div className="page-header">
        <div className="page-header-inner">
          <div>
            <div className="page-breadcrumb">Trang chủ / <span>Tuyến đường</span></div>
            <h1>🗺️ Quản lý & Bản đồ Tuyến đường</h1>
            <p>Nhấp 2 điểm trên bản đồ để tạo hành trình (Tâm: Hưng Yên)</p>
          </div>
          <button className="btn btn-primary" id="tuyen-create-btn" onClick={openCreate}>
            ➕ Tạo tuyến mới
          </button>
        </div>
      </div>

      <div className="page-content">
        
        {/* KHÔNG GIAN BẢN ĐỒ THỜI GIAN THỰC */}
        <RouteMap data={data} taiXeList={taiXeList} />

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
            <div className="loading-wrap"><div className="spinner"/> Đang tải...</div>
          ) : data.length === 0 ? (
            <div className="empty-state">
              <span className="icon">🗺️</span>
              <h3>Chưa có tuyến đường nào</h3>
              <p>Nhấn "+ Tạo tuyến mới" để bắt đầu lập tuyến</p>
            </div>
          ) : (
            <table>
              <thead>
                <tr>
                  <th>Mã tuyến</th>
                  <th>Tài xế phụ trách</th>
                  <th>Ngày giao hàng</th>
                  <th>Tiến độ</th>
                  <th>Trạng thái</th>
                  <th>Thao tác</th>
                </tr>
              </thead>
              <tbody>
                {data.map((item: any) => {
                  const tx       = taiXeList.find((t: any) => t.id === item.idTaiXe);
                  const progress = item.tongSoDon > 0
                    ? Math.round((item.soDonHoanThanh / item.tongSoDon) * 100) : 0;
                  return (
                    <tr key={item.id}>
                      <td><span className="cell-primary cell-mono">{item.maTuyen || `#${item.id}`}</span></td>
                      <td>
                        {tx ? (
                          <div style={{ display: 'flex', alignItems: 'center', gap: 9 }}>
                            <div className="avatar" style={{ width: 30, height: 30, fontSize: 12, borderRadius: 7, flexShrink: 0 }}>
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
                        <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                          <span style={{ fontSize: 13, color: 'var(--text-muted)' }}>📅</span>
                          <span style={{ fontSize: 13 }}>{item.ngayGiaoHang?.slice(0, 10) || '—'}</span>
                        </div>
                      </td>
                      <td style={{ minWidth: 160 }}>
                        <div style={{ marginBottom: 4, fontSize: 12, color: 'var(--text-muted)' }}>
                          {item.soDonHoanThanh}/{item.tongSoDon || '?'} đơn
                        </div>
                        <div className="progress-bar">
                          <div
                            className={`progress-fill ${progress >= 100 ? 'green' : progress >= 50 ? 'blue' : 'yellow'}`}
                            style={{ width: `${progress}%` }}
                          />
                        </div>
                        <div style={{ fontSize: 11, color: 'var(--text-muted)', marginTop: 3 }}>{progress}%</div>
                      </td>
                      <td><StatusBadge status={item.trangThai} /></td>
                      <td>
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

      {/* MODAL */}
      {showModal && (
        <div className="modal-overlay" onClick={e => e.target === e.currentTarget && setShowModal(false)}>
          <div className="modal">
            <div className="modal-header">
              <h3>{isEdit ? '✏️ Sửa tuyến đường' : '🗺️ Tạo tuyến mới'}</h3>
              <button className="modal-close" onClick={() => setShowModal(false)}>×</button>
            </div>
            <div className="modal-body">
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">Mã tuyến <span className="required">*</span></label>
                  <input className="form-control" placeholder="VD: TUYEN-001" value={form.maTuyen}
                    onChange={e => setForm({ ...form, maTuyen: e.target.value })} />
                </div>
                <div className="form-group">
                  <label className="form-label">Ngày giao hàng <span className="required">*</span></label>
                  <input className="form-control" type="date" value={form.ngayGiaoHang}
                    onChange={e => setForm({ ...form, ngayGiaoHang: e.target.value })} />
                </div>
              </div>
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
                  ? <><span className="spinner" style={{ width: 16, height: 16, borderWidth: 2 }}/> Đang lưu...</>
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
