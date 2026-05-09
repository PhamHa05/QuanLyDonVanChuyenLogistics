import React, { useEffect, useState, useCallback } from 'react';
import { nguoiDungApi, taiXeApi } from '../api';

const emptyForm = {
  maNguoiDung: 0,
  hoTen: '', tenDangNhap: '',
  matKhau: '', vaiTro: 'KHACH',
  email: '', soDienThoai: '',
  diaChi: '', trangThai: 'HOAT_DONG',
};

const ROLE_INFO: Record<string, { label: string; badgeCls: string; badgeText: string }> = {
  ADMIN:      { label: 'Quản trị viên',  badgeCls: 'accent',  badgeText: '👑 Admin'       },
  DIEU_PHOI:  { label: 'Điều phối viên', badgeCls: 'info',    badgeText: '📋 Điều phối'  },
  TAI_XE:     { label: 'Tài xế',         badgeCls: 'success', badgeText: '🚗 Tài xế'      },
  KHACH:      { label: 'Khách hàng',     badgeCls: 'default', badgeText: '👤 Khách hàng' },
};

// Ánh xạ các giá trị vai trò khác nhau (cũ và mới) về phím chuẩn trong ROLE_INFO
const NORMALIZE_ROLE = (r: string) => {
    if (r === 'ADMIN' || r === 'Admin') return 'ADMIN';
    if (r === 'DIEU_PHOI' || r === 'Dispatcher') return 'DIEU_PHOI';
    if (r === 'TAI_XE' || r === 'Driver') return 'TAI_XE';
    if (r === 'KHACH' || r === 'Customer') return 'KHACH';
    return r;
};

function RoleBadge({ role }: { role: string }) {
  const norm = NORMALIZE_ROLE(role);
  const info = ROLE_INFO[norm] || { label: role, badgeCls: 'default', badgeText: role };
  return <span className={`badge badge-${info.badgeCls}`}>{info.badgeText}</span>;
}

const NguoiDungPage = () => {
  const [data, setData]                 = useState<any[]>([]);
  const [loading, setLoading]           = useState(false);
  const [search, setSearch]             = useState({ hoTen: '', tenDangNhap: '' });
  const [showModal, setShowModal]       = useState(false);
  const [showPwModal, setShowPwModal]   = useState(false);
  const [form, setForm]                 = useState<any>(emptyForm);
  const [isEdit, setIsEdit]             = useState(false);
  const [saving, setSaving]             = useState(false);
  const [pwForm, setPwForm]             = useState({ id: 0, matKhauMoi: '', confirm: '' });
  const [showPw, setShowPw]             = useState(false);

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const res = await nguoiDungApi.getAll(
        search.hoTen || undefined,
        search.tenDangNhap || undefined,
      );
      setData(res.data || []);
    } catch { setData([]); }
    finally { setLoading(false); }
  }, [search]);

  useEffect(() => { fetchData(); }, [fetchData]);

  const openCreate = () => { setForm(emptyForm); setIsEdit(false); setShowModal(true); };
  const openEdit   = (item: any) => {
    setForm({
      ...item,
      matKhau: '',  // Để trống nếu không muốn đổi mật khẩu
    });
    setIsEdit(true); setShowModal(true);
  };
  const openChangePassword = (item: any) => {
    setPwForm({ id: item.maNguoiDung, matKhauMoi: '', confirm: '' });
    setShowPwModal(true);
  };

  const handleSave = async () => {
    if (!form.hoTen || (!isEdit && !form.tenDangNhap)) {
      alert('Vui lòng nhập đầy đủ thông tin!'); return;
    }
    setSaving(true);
    try {
      const payload = { 
        ...form,
        email: form.email || "",
        soDienThoai: form.soDienThoai || "",
        diaChi: form.diaChi || "",
        trangThai: form.trangThai || "HOAT_DONG"
      };
      if (isEdit) await nguoiDungApi.update(payload);
      else        await nguoiDungApi.create(payload);
      setShowModal(false); fetchData();
    } catch { alert('Có lỗi xảy ra!'); }
    finally { setSaving(false); }
  };

  const handleDelete = async (id: number) => {
    if (!window.confirm('Xác nhận xóa người dùng này?')) return;
    try { await nguoiDungApi.delete(id); fetchData(); }
    catch { alert('Xóa thất bại!'); }
  };

  const handleChangeStatus = async (id: number, current: string) => {
    const newStatus = current === 'HOAT_DONG' ? 'NGUNG_HOAT_DONG' : 'HOAT_DONG';
    const msg = newStatus === 'HOAT_DONG' ? 'Kích hoạt' : 'Khóa';
    if (!window.confirm(`${msg} tài khoản này?`)) return;
    try { await nguoiDungApi.updateStatus(id, newStatus); fetchData(); }
    catch { alert('Cập nhật trạng thái thất bại!'); }
  };

  const handleChangePassword = async () => {
    if (!pwForm.matKhauMoi) { alert('Vui lòng nhập mật khẩu mới!'); return; }
    if (pwForm.matKhauMoi !== pwForm.confirm) { alert('Mật khẩu xác nhận không khớp!'); return; }
    setSaving(true);
    try {
      await nguoiDungApi.updatePassword(pwForm.id, pwForm.matKhauMoi);
      setShowPwModal(false);
      alert('Đổi mật khẩu thành công!');
    } catch { alert('Đổi mật khẩu thất bại!'); }
    finally { setSaving(false); }
  };

  const roleCount = (role: string) => {
    return data.filter(d => NORMALIZE_ROLE(d.vaiTro) === role).length;
  };

  // Đồng bộ tất cả user TAI_XE vào bảng Tài xế
  const [syncing, setSyncing] = useState(false);
  const handleSyncDrivers = async () => {
    if (!window.confirm('Hệ thống sẽ tự động thêm các tài khoản Tài xế chưa có trong danh sách Tài xế. Tiếp tục?')) return;
    setSyncing(true);
    try {
      // Lấy danh sách user TAI_XE
      const drivers = data.filter(d => NORMALIZE_ROLE(d.vaiTro) === 'TAI_XE');
      if (drivers.length === 0) { alert('Không có tài khoản Tài xế nào!'); return; }

      // Lấy danh sách tài xế hiện có
      const txRes = await taiXeApi.search(1, 200);
      const existingDrivers: any[] = txRes.data?.data || txRes.data || [];
      const existingPhones = new Set(existingDrivers.map((t: any) => t.soDienThoai?.trim()));

      // Tìm những tài xế chưa có
      const missing = drivers.filter(d => !existingPhones.has(d.soDienThoai?.trim()));

      if (missing.length === 0) {
        alert(`✔️ Tất cả ${drivers.length} tài xế đã được đồng bộ!`);
        return;
      }

      // Thêm từng tài xế còn thiếu
      let successCount = 0;
      for (const driver of missing) {
        try {
          await taiXeApi.create({
            hoTen: driver.hoTen,
            soDienThoai: driver.soDienThoai || '',
            loaiPhuongTien: 'Xe máy',
            bienSoXe: '',
            dangSanSang: true
          });
          successCount++;
        } catch (e) { console.error('Không thể tạo tài xế:', driver.hoTen, e); }
      }

      alert(`✔️ Đã đồng bộ thành công ${successCount}/${missing.length} tài xế mới!`);
    } catch (err) {
      alert('Lỗi khi đồng bộ tài xế!');
    } finally {
      setSyncing(false);
    }
  };

  return (
    <div>
      <div className="page-header">
        <div className="page-header-inner">
          <div>
            <div className="page-breadcrumb">Trang chủ / <span>Người dùng</span></div>
            <h1>👥 Quản lý người dùng</h1>
            <p>Quản lý tài khoản và phân quyền trong hệ thống</p>
          </div>
          <div style={{ display: 'flex', gap: 10 }}>
            <button
              className="btn btn-secondary"
              onClick={handleSyncDrivers}
              disabled={syncing}
              title="Tự động thêm tất cả tài khoản Tài xế chưa có trong danh sách Tài xế"
              style={{ background: 'rgba(52,211,153,0.15)', color: '#34d399', border: '1px solid rgba(52,211,153,0.4)' }}
            >
              {syncing ? '⏳ Đang đồng bộ...' : '🔄 Đồng bộ Tài xế'}
            </button>
            <button className="btn btn-primary" id="nguoidung-create-btn" onClick={openCreate}>
              ➕ Thêm người dùng
            </button>
          </div>
        </div>
      </div>

      <div className="page-content">
        {/* Role stats */}
        <div className="stats-grid" style={{ gridTemplateColumns: 'repeat(4, 1fr)', marginBottom: 20 }}>
          {Object.entries(ROLE_INFO).map(([role, info]) => (
            <div key={role} className="stat-card" style={{ padding: 16 }}>
              <div style={{ fontSize: 12, color: 'var(--text-muted)', marginBottom: 6 }}>{info.label}</div>
              <div style={{ fontSize: 26, fontWeight: 800 }}>{roleCount(role)}</div>
              <div style={{ marginTop: 6 }}><RoleBadge role={role} /></div>
            </div>
          ))}
        </div>

        <div className="table-container">
          <div className="table-header">
            <span className="table-title">
              Danh sách người dùng
              <span className="table-title-count">{data.length} tài khoản</span>
            </span>
            <div className="table-actions">
              <div className="search-input-wrap">
                <span className="icon">🔍</span>
                <input
                  className="search-input"
                  id="nguoidung-search-name"
                  placeholder="Tìm theo họ tên..."
                  value={search.hoTen}
                  onChange={e => setSearch(s => ({ ...s, hoTen: e.target.value }))}
                />
              </div>
              <div className="search-input-wrap">
                <span className="icon">@</span>
                <input
                  className="search-input"
                  id="nguoidung-search-username"
                  placeholder="Tên đăng nhập..."
                  value={search.tenDangNhap}
                  onChange={e => setSearch(s => ({ ...s, tenDangNhap: e.target.value }))}
                />
              </div>
              <button className="btn btn-secondary btn-icon" title="Tải lại" onClick={fetchData}>🔄</button>
            </div>
          </div>

          {loading ? (
            <div className="loading-wrap"><div className="spinner"/> Đang tải...</div>
          ) : data.length === 0 ? (
            <div className="empty-state">
              <span className="icon">👥</span>
              <h3>Chưa có người dùng nào</h3>
              <p>Nhấn "+ Thêm người dùng" để tạo tài khoản</p>
            </div>
          ) : (
            <table>
              <thead>
                <tr>
                  <th>#</th>
                  <th>Thông tin</th>
                  <th>Tên đăng nhập</th>
                  <th>Email</th>
                  <th>Số điện thoại</th>
                  <th>Vai trò</th>
                  <th>Trạng thái</th>
                  <th>Ngày tạo</th>
                  <th>Thao tác</th>
                </tr>
              </thead>
              <tbody>
                {data.map((item: any) => (
                  <tr key={item.maNguoiDung}>
                    <td><span style={{ color: 'var(--text-muted)', fontWeight: 600, fontSize: 12 }}>#{item.maNguoiDung}</span></td>
                    <td>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                        <div className="avatar" style={{ width: 34, height: 34, fontSize: 13, borderRadius: 8, flexShrink: 0 }}>
                          {item.hoTen?.[0]?.toUpperCase()}
                        </div>
                        <div>
                          <div className="cell-bold">{item.hoTen}</div>
                          <div className="cell-muted">{item.diaChi || 'Chưa cập nhật'}</div>
                        </div>
                      </div>
                    </td>
                    <td><span className="cell-primary">@{item.tenDangNhap}</span></td>
                    <td style={{ fontSize: 13, color: 'var(--text-secondary)' }}>{item.email || '—'}</td>
                    <td style={{ fontSize: 13 }}>{item.soDienThoai || '—'}</td>
                    <td>{ROLE_INFO[item.vaiTro] ? <RoleBadge role={item.vaiTro} /> : <span className="badge badge-default">{item.vaiTro}</span>}</td>
                    <td>
                      {item.trangThai === 'HOAT_DONG'
                        ? <span className="badge badge-success">🟢 Hoạt động</span>
                        : <span className="badge badge-danger">🔴 Đã khóa</span>}
                    </td>
                    <td style={{ color: 'var(--text-muted)', fontSize: 12.5 }}>
                      {item.ngayTao ? new Date(item.ngayTao).toLocaleDateString('vi-VN') : '—'}
                    </td>
                    <td>
                      <div style={{ display: 'flex', gap: 4 }}>
                        <button className="btn btn-secondary btn-xs btn-icon" title="Sửa" onClick={() => openEdit(item)}>✏️</button>
                        <button
                          className="btn btn-xs btn-icon"
                          title="Đổi mật khẩu"
                          style={{ background: 'rgba(14,165,233,0.12)', color: '#38bdf8', border: '1px solid rgba(14,165,233,0.2)' }}
                          onClick={() => openChangePassword(item)}
                        >🔒</button>
                        <button
                          className={`btn btn-xs btn-icon ${item.trangThai === 'HOAT_DONG' ? 'btn-warning' : 'btn-success'}`}
                          title={item.trangThai === 'HOAT_DONG' ? 'Khóa TK' : 'Kích hoạt'}
                          onClick={() => handleChangeStatus(item.maNguoiDung, item.trangThai)}
                        >
                          {item.trangThai === 'HOAT_DONG' ? '🔒' : '🔓'}
                        </button>
                        <button className="btn btn-danger btn-xs btn-icon" title="Xóa" onClick={() => handleDelete(item.maNguoiDung)}>🗑️</button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>

      {/* CREATE/EDIT MODAL */}
      {showModal && (
        <div className="modal-overlay" onClick={e => e.target === e.currentTarget && setShowModal(false)}>
          <div className="modal modal-lg">
            <div className="modal-header">
              <h3>{isEdit ? '✏️ Sửa người dùng' : '➕ Thêm người dùng mới'}</h3>
              <button className="modal-close" onClick={() => setShowModal(false)}>×</button>
            </div>
            <div className="modal-body">
              <div className="form-section-title">📋 Thông tin cơ bản</div>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">Họ và tên <span className="required">*</span></label>
                  <input className="form-control" placeholder="Nguyễn Văn A" value={form.hoTen}
                    onChange={e => setForm({ ...form, hoTen: e.target.value })} />
                </div>
                <div className="form-group">
                  <label className="form-label">Vai trò</label>
                  <select className="form-control" value={form.vaiTro}
                    onChange={e => setForm({ ...form, vaiTro: e.target.value })}>
                    <option value="ADMIN">👑 Quản trị viên</option>
                    <option value="DIEU_PHOI">📋 Điều phối viên</option>
                    <option value="TAI_XE">🚗 Tài xế</option>
                    <option value="KHACH">👤 Khách hàng</option>
                  </select>
                </div>
              </div>

              <div className="form-section-title">🔐 Thông tin đăng nhập</div>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">Tên đăng nhập <span className="required">*</span></label>
                  <input className="form-control" placeholder="nguyen.van.a" value={form.tenDangNhap}
                    onChange={e => setForm({ ...form, tenDangNhap: e.target.value })}
                    disabled={isEdit} />
                  {isEdit && <div className="form-hint">Không thể thay đổi tên đăng nhập</div>}
                </div>
                <div className="form-group">
                  <label className="form-label">{isEdit ? 'Mật khẩu mới' : 'Mật khẩu'} {!isEdit && <span className="required">*</span>}</label>
                  <input className="form-control" type={showPw ? 'text' : 'password'}
                    placeholder={isEdit ? "Để trống nếu không đổi" : "Nhập mật khẩu..."} value={form.matKhau}
                    onChange={e => setForm({ ...form, matKhau: e.target.value })} />
                  {isEdit && <div className="form-hint">Chỉ nhập nếu bạn muốn thay đổi mật khẩu cho người dùng này</div>}
                </div>
              </div>

              <div className="form-section-title">📞 Thông tin liên hệ</div>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">Email</label>
                  <input className="form-control" type="email" placeholder="email@example.com" value={form.email || ''}
                    onChange={e => setForm({ ...form, email: e.target.value })} />
                </div>
                <div className="form-group">
                  <label className="form-label">Số điện thoại</label>
                  <input className="form-control" placeholder="0912345678" value={form.soDienThoai || ''}
                    onChange={e => setForm({ ...form, soDienThoai: e.target.value })} />
                </div>
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">Địa chỉ</label>
                  <input className="form-control" placeholder="Số nhà, đường, tỉnh/thành" value={form.diaChi || ''}
                    onChange={e => setForm({ ...form, diaChi: e.target.value })} />
                </div>
                <div className="form-group">
                  <label className="form-label">Trạng thái</label>
                  <select className="form-control" value={form.trangThai}
                    onChange={e => setForm({ ...form, trangThai: e.target.value })}>
                    <option value="HOAT_DONG">🟢 Hoạt động</option>
                    <option value="NGUNG_HOAT_DONG">🔴 Ngừng hoạt động</option>
                  </select>
                </div>
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowModal(false)}>Huỷ</button>
              <button className="btn btn-primary" onClick={handleSave} disabled={saving}>
                {saving
                  ? <><span className="spinner" style={{ width: 16, height: 16, borderWidth: 2 }}/> Đang lưu...</>
                  : isEdit ? '💾 Cập nhật' : '✅ Tạo tài khoản'
                }
              </button>
            </div>
          </div>
        </div>
      )}

      {/* CHANGE PASSWORD MODAL */}
      {showPwModal && (
        <div className="modal-overlay" onClick={e => e.target === e.currentTarget && setShowPwModal(false)}>
          <div className="modal modal-sm">
            <div className="modal-header">
              <h3>🔐 Đổi mật khẩu</h3>
              <button className="modal-close" onClick={() => setShowPwModal(false)}>×</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label">Mật khẩu mới <span className="required">*</span></label>
                <input className="form-control" type={showPw ? 'text' : 'password'}
                  placeholder="Nhập mật khẩu mới..." value={pwForm.matKhauMoi}
                  onChange={e => setPwForm({ ...pwForm, matKhauMoi: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Xác nhận mật khẩu <span className="required">*</span></label>
                <input className="form-control" type={showPw ? 'text' : 'password'}
                  placeholder="Nhập lại mật khẩu..." value={pwForm.confirm}
                  onChange={e => setPwForm({ ...pwForm, confirm: e.target.value })} />
                {pwForm.confirm && pwForm.matKhauMoi !== pwForm.confirm && (
                  <div className="form-error">Mật khẩu xác nhận không khớp!</div>
                )}
              </div>
              <label style={{ display: 'flex', alignItems: 'center', gap: 8, cursor: 'pointer', fontSize: 13 }}>
                <input type="checkbox" checked={showPw} onChange={e => setShowPw(e.target.checked)}
                  style={{ accentColor: 'var(--primary)' }} />
                <span style={{ color: 'var(--text-muted)' }}>Hiện mật khẩu</span>
              </label>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowPwModal(false)}>Huỷ</button>
              <button className="btn btn-primary" onClick={handleChangePassword} disabled={saving}>
                {saving
                  ? <><span className="spinner" style={{ width: 16, height: 16, borderWidth: 2 }}/> Đang lưu...</>
                  : '🔐 Đổi mật khẩu'
                }
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default NguoiDungPage;
