import React, { useEffect, useState, useCallback } from 'react';
import { donVanChuyenApi, taiXeApi } from '../api';

const STATUS_OPTIONS = [
  { value: '',              label: 'Tất cả trạng thái' },
  { value: 'CHO_LAY_HANG', label: 'Chờ lấy hàng'      },
  { value: 'DANG_GIAO',    label: 'Đang giao'          },
  { value: 'HOAN_THANH',   label: 'Hoàn thành'         },
];
const LOAI_HANG = ['Hàng điện tử', 'Quần áo', 'Thực phẩm', 'Hàng vỡ dễ bể', 'Tài liệu', 'Khác'];
const LOAI_DV   = ['Hỏa tốc', 'Nhanh', 'Tiêu chuẩn'];

const emptyForm = {
  id: 0, maVanDon: '', tenNguoiGui: '', sdtNguoiGui: '', diaChiLayHang: '',
  tenNguoiNhan: '', sdtNguoiNhan: '', diaChiGiaoHang: '',
  loaiHang: '', khoiLuong: '', tienThuHo: '', loaiDichVu: '',
  trangThai: 'CHO_LAY_HANG', idTaiXe: '', idTuyenDuong: '',
};

function StatusBadge({ status }: { status: string }) {
  if (status === 'CHO_LAY_HANG') return <span className="badge badge-warning">⏳ Chờ lấy hàng</span>;
  if (status === 'DANG_GIAO')    return <span className="badge badge-info">🚚 Đang giao</span>;
  if (status === 'HOAN_THANH')   return <span className="badge badge-success">✅ Hoàn thành</span>;
  return <span className="badge badge-default">{status}</span>;
}

const fmtMoney = (n: number) => new Intl.NumberFormat('vi-VN').format(n) + ' ₫';

export default function DonVanChuyenPage() {
  const [data, setData]           = useState<any[]>([]);
  const [total, setTotal]         = useState(0);
  const [loading, setLoading]     = useState(false);
  const [page, setPage]           = useState(1);
  const pageSize                  = 10;
  const [search, setSearch]       = useState({ maVanDon: '', trangThai: '' });
  const [showModal, setShowModal] = useState(false);
  const [form, setForm]           = useState<any>(emptyForm);
  const [isEdit, setIsEdit]       = useState(false);
  const [saving, setSaving]       = useState(false);
  const [taiXeList, setTaiXeList] = useState<any[]>([]);

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const res = await donVanChuyenApi.search(
        page, pageSize,
        search.maVanDon  || undefined,
        search.trangThai || undefined,
      );
      setData(res.data.data || []);
      setTotal(res.data.totalItems || 0);
    } catch { setData([]); }
    finally { setLoading(false); }
  }, [page, pageSize, search]);

  useEffect(() => { fetchData(); }, [fetchData]);
  useEffect(() => {
    taiXeApi.search(1, 100).then(r => setTaiXeList(r.data.data || [])).catch(() => {});
  }, []);

  const openCreate = () => { setForm(emptyForm); setIsEdit(false); setShowModal(true); };
  const openEdit   = (item: any) => {
    setForm({
      ...item,
      khoiLuong:    String(item.khoiLuong    ?? ''),
      tienThuHo:    String(item.tienThuHo    ?? ''),
      idTaiXe:      String(item.idTaiXe      ?? ''),
      idTuyenDuong: String(item.idTuyenDuong ?? ''),
    });
    setIsEdit(true); setShowModal(true);
  };

  const handleSave = async () => {
    if (!form.tenNguoiNhan || !form.diaChiGiaoHang) {
      alert('Vui lòng nhập tên người nhận và địa chỉ giao hàng!'); return;
    }
    setSaving(true);
    try {
      const payload = {
        ...form,
        khoiLuong:    parseFloat(form.khoiLuong)    || 0,
        tienThuHo:    parseFloat(form.tienThuHo)    || 0,
        idTaiXe:      form.idTaiXe      ? parseInt(form.idTaiXe)      : null,
        idTuyenDuong: form.idTuyenDuong ? parseInt(form.idTuyenDuong) : null,
      };
      if (isEdit) await donVanChuyenApi.update(payload);
      else        await donVanChuyenApi.create(payload);
      setShowModal(false); fetchData();
    } catch (e: any) {
      alert(e.response?.data?.message || 'Có lỗi xảy ra!');
    } finally { setSaving(false); }
  };

  const handleDelete = async (id: number) => {
    if (!window.confirm('Bạn có chắc muốn xóa đơn hàng này không?')) return;
    try { await donVanChuyenApi.delete(id); fetchData(); }
    catch { alert('Xóa thất bại!'); }
  };

  const totalPages = Math.ceil(total / pageSize);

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
                  <th>Loại hàng</th><th>KL (kg)</th><th>COD</th>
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
                      {item.tienThuHo > 0
                        ? <span className="cell-money">{fmtMoney(item.tienThuHo)}</span>
                        : <span style={{ color: 'var(--text-muted)' }}>—</span>}
                    </td>
                    <td>
                      {item.loaiDichVu
                        ? <span className="badge badge-primary">{item.loaiDichVu}</span>
                        : <span style={{ color: 'var(--text-muted)' }}>—</span>}
                    </td>
                    <td><StatusBadge status={item.trangThai} /></td>
                    <td>
                      <div style={{ display: 'flex', gap: 5 }}>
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
                <label className="form-label">Địa chỉ lấy hàng</label>
                <input className="form-control" placeholder="123 Đường ABC, Quận 1, TP.HCM" value={form.diaChiLayHang}
                  onChange={e => setForm({ ...form, diaChiLayHang: e.target.value })} />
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
                <label className="form-label">Địa chỉ giao hàng <span className="required">*</span></label>
                <input className="form-control" placeholder="456 Đường XYZ, Quận 3, TP.HCM" value={form.diaChiGiaoHang}
                  onChange={e => setForm({ ...form, diaChiGiaoHang: e.target.value })} />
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
                  <select className="form-control" value={form.loaiDichVu}
                    onChange={e => setForm({ ...form, loaiDichVu: e.target.value })}>
                    <option value="">-- Chọn dịch vụ --</option>
                    {LOAI_DV.map(l => <option key={l} value={l}>{l}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Trạng thái</label>
                  <select className="form-control" value={form.trangThai}
                    onChange={e => setForm({ ...form, trangThai: e.target.value })}>
                    {STATUS_OPTIONS.filter(o => o.value).map(o =>
                      <option key={o.value} value={o.value}>{o.label}</option>)}
                  </select>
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
    </div>
  );
}
