import React, { useEffect, useState, useCallback } from 'react';
import { useAuth } from '../context/AuthContext';
import { donVanChuyenApi } from '../api';
import { Package, Search, Plus } from 'lucide-react';
import { useNavigate } from 'react-router-dom';

const STATUS_OPTIONS = [
  { value: '',              label: 'Tất cả trạng thái' },
  { value: 'CHO_LAY_HANG', label: 'Chờ lấy hàng'      },
  { value: 'DANG_GIAO',    label: 'Đang vận chuyển'   },
  { value: 'HOAN_THANH',   label: 'Giao thành công'   },
];

function StatusBadge({ status }: { status: string }) {
  if (status === 'CHO_LAY_HANG') return <span className="badge badge-warning">⏳ Chờ lấy bưu kiện</span>;
  if (status === 'DANG_GIAO')    return <span className="badge badge-info">🚚 Đang vận chuyển</span>;
  if (status === 'HOAN_THANH')   return <span className="badge badge-success">✅ Đã giao an toàn</span>;
  if (status === 'THAT_BAI')     return <span className="badge badge-danger">❌ Giao thất bại</span>;
  return <span className="badge badge-default">{status}</span>;
}

const fmtMoney = (n: number) => new Intl.NumberFormat('vi-VN').format(n) + ' ₫';

export default function CustomerOrdersPage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [data, setData]           = useState<any[]>([]);
  const [loading, setLoading]     = useState(false);
  const [search, setSearch]       = useState({ maVanDon: '', trangThai: '' });

  const fetchData = useCallback(async () => {
    if (!user?.soDienThoai) return;
    setLoading(true);
    try {
      // Vì API C# hiện tại không hỗ trợ phân trang theo SĐT khách, 
      // ta fetch danh sách lớn và lọc ở frontend để phục vụ UI.
      const res = await donVanChuyenApi.search(1, 1000, search.maVanDon || undefined, search.trangThai || undefined);
      const items = res.data.data || [];
      const myOrders = items.filter((d: any) => d.sdtNguoiGui === user.soDienThoai);
      setData(myOrders);
    } catch { setData([]); }
    finally { setLoading(false); }
  }, [search, user]);

  useEffect(() => { fetchData(); }, [fetchData]);

  return (
    <div>
      <div className="page-header">
        <div className="page-header-inner">
          <div>
            <div className="page-breadcrumb">Shop / <span>Đơn hàng của tôi</span></div>
            <h1><Package style={{ display: 'inline', color: 'var(--primary)', marginRight: 8 }} size={28}/> Quản lý vận đơn</h1>
            <p>Theo dõi tiến trình các đơn hàng bạn đã tạo gửi đi.</p>
          </div>
          <button className="btn btn-primary" style={{display: 'flex', alignItems: 'center', gap: 6}} onClick={() => navigate('/admin/create-order')}>
            <Plus size={18}/> Tạo đơn giao hàng
          </button>
        </div>
      </div>

      <div className="page-content">
        <div className="table-container">
          <div className="table-header">
            <span className="table-title">
              Danh sách bưu kiện của bạn
              <span className="table-title-count">{data.length} đơn vị</span>
            </span>
            <div className="table-actions">
              <div className="search-input-wrap">
                <span className="icon"><Search size={16}/></span>
                <input
                  className="search-input"
                  placeholder="Tìm mã vận đơn..."
                  value={search.maVanDon}
                  onChange={e => setSearch(s => ({ ...s, maVanDon: e.target.value }))}
                />
              </div>
              <select
                className="form-control"
                style={{ width: 180, padding: '9px 12px' }}
                value={search.trangThai}
                onChange={e => setSearch(s => ({ ...s, trangThai: e.target.value }))}
              >
                {STATUS_OPTIONS.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
              </select>
            </div>
          </div>

          {loading ? (
            <div className="loading-wrap"><div className="spinner" /> Đang tải dữ liệu...</div>
          ) : data.length === 0 ? (
            <div className="empty-state">
              <span className="icon"><Package size={48} color="var(--text-muted)" /></span>
              <h3>Bạn chưa tạo vận đơn nào</h3>
              <p>Hãy tạo đơn gửi để Shipper đến lấy hàng tận nhà cho bạn.</p>
              <button 
                className="btn btn-primary" 
                style={{ marginTop: 20 }}
                onClick={() => navigate('/admin/create-order')}
              >
                LÊN ĐƠN GIAO HÀNG NGAY
              </button>
            </div>
          ) : (
            <table>
              <thead>
                <tr>
                  <th>Mã vận đơn (Tra cứu)</th>
                  <th>Giao đến (Người nhận)</th>
                  <th>Loại hàng hóa</th>
                  <th>Số KG</th>
                  <th>Tiền Nhờ Thu (COD)</th>
                  <th>Gói cước</th>
                  <th>Trạng thái hiện tại</th>
                </tr>
              </thead>
              <tbody>
                {data.map((item: any) => (
                  <tr key={item.id}>
                    <td>
                      <a href="/" target="_blank" rel="noreferrer" title="Theo dõi lộ trình" className="cell-primary cell-mono" style={{ textDecoration: 'none', display: 'flex', alignItems: 'center', gap: 6 }}>
                        {item.maVanDon || `#${item.id}`} ↗
                      </a>
                    </td>
                    <td>
                      <div className="cell-bold">{item.tenNguoiNhan}</div>
                      <div className="cell-muted">{item.sdtNguoiNhan}</div>
                      <div style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 4, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', maxWidth: 250 }}>
                        {item.diaChiGiaoHang}
                      </div>
                    </td>
                    <td>
                      {item.loaiHang
                        ? <span className="badge badge-default">{item.loaiHang}</span>
                        : <span style={{ color: 'var(--text-muted)' }}>—</span>}
                    </td>
                    <td><span className="cell-muted">{item.khoiLuong ? `${item.khoiLuong} kg` : '—'}</span></td>
                    <td>
                      {item.tienThuHo > 0
                        ? <span className="cell-money" style={{ color: '#fbbf24', fontWeight: 600 }}>{fmtMoney(item.tienThuHo)}</span>
                        : <span style={{ color: 'var(--text-muted)' }}>0 ₫</span>}
                    </td>
                    <td>
                      <span className="badge badge-primary" style={{ background: 'rgba(56, 189, 248, 0.1)', color: '#38bdf8' }}>{item.loaiDichVu || 'Tiêu chuẩn'}</span>
                    </td>
                    <td><StatusBadge status={item.trangThai} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </div>
  );
}
