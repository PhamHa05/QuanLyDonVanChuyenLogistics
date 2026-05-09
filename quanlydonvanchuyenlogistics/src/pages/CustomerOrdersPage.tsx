import React, { useEffect, useState, useCallback } from 'react';
import { useAuth } from '../context/AuthContext';
import { donVanChuyenApi } from '../api';
import { Package, Search, Plus, AlertCircle } from 'lucide-react';
import { useNavigate, useLocation } from 'react-router-dom';

const STATUS_OPTIONS = [
  { value: '',              label: 'Tất cả trạng thái' },
  { value: 'CHO_LAY_HANG', label: 'Chờ lấy hàng'      },
  { value: 'DANG_GIAO',    label: 'Đang vận chuyển'   },
  { value: 'HOAN_THANH',   label: 'Giao thành công'   },
  { value: 'THAT_BAI',     label: 'Giao thất bại'     },
];

const DICH_VU_LABEL: Record<string, string> = {
  'THONG_THUONG': 'Tiêu chuẩn',
  'NHANH':        'Nhanh',
  'HOA_TOC':      'Hỏa tốc',
};

function StatusBadge({ status }: { status: string }) {
  if (status === 'CHO_LAY_HANG') return <span className="badge badge-warning">⏳ Chờ lấy bưu kiện</span>;
  if (status === 'DANG_GIAO')    return <span className="badge badge-info">🚚 Đang vận chuyển</span>;
  if (status === 'HOAN_THANH')   return <span className="badge badge-success">✅ Đã giao an toàn</span>;
  if (status === 'THAT_BAI')     return <span className="badge badge-danger">❌ Giao thất bại</span>;
  return <span className="badge badge-default">{status}</span>;
}

const fmtMoney = (n: number) => new Intl.NumberFormat('vi-VN').format(n || 0) + ' ₫';

// Trang hiển thị danh sách đơn hàng mà khách hàng này đã gửi
export default function CustomerOrdersPage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const searchParams = new URLSearchParams(location.search);
  const initialSearch = searchParams.get('search') || '';

  const [data, setData]       = useState<any[]>([]); // Lưu danh sách đơn hàng của khách
  const [loading, setLoading] = useState(false); // Trạng thái đang tải dữ liệu
  const [search, setSearch]   = useState({ maVanDon: initialSearch, trangThai: '' }); // Lưu thông tin để tìm kiếm

  // Hàm lấy danh sách đơn hàng dựa trên số điện thoại của khách đang đăng nhập
  const fetchData = useCallback(async () => {
    if (!user?.soDienThoai) return;
    setLoading(true);
    try {
      const res = await donVanChuyenApi.search(1, 1000, search.maVanDon || undefined, search.trangThai || undefined);
      const items = res.data.data || [];
      // Lọc đơn của khách hàng này (người gửi hoặc người nhận)
      const myOrders = items.filter((d: any) =>
        d.sdtNguoiGui === user.soDienThoai || d.sdtNguoiNhan === user.soDienThoai
      );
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
            <h1><Package style={{ display: 'inline', color: 'var(--primary)', marginRight: 8 }} size={28}/> Đơn hàng của tôi</h1>
            <p>Theo dõi trạng thái các kiện hàng bạn đã gửi.</p>
          </div>
          <button className="btn btn-primary" style={{ display: 'flex', alignItems: 'center', gap: 6 }} onClick={() => navigate('/app/create-order')}>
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
              <button className="btn btn-primary" style={{ marginTop: 20 }} onClick={() => navigate('/app/create-order')}>
                LÊN ĐƠN GIAO HÀNG NGAY
              </button>
            </div>
          ) : (
            <table>
              <thead>
                <tr>
                  <th>Mã vận đơn</th>
                  <th>Giao đến (Người nhận)</th>
                  <th>Loại hàng hóa</th>
                  <th>Số KG</th>
                  <th>Cước phí Ship</th>
                  <th>Tiền COD (Thu hộ)</th>
                  <th>Gói dịch vụ</th>
                  <th>Trạng thái</th>
                </tr>
              </thead>
              <tbody>
                {data.map((item: any) => (
                  <tr key={item.id}>
                    <td>
                      <span className="cell-primary cell-mono" style={{ fontWeight: 700 }}>
                        {item.maVanDon || `#${item.id}`}
                      </span>
                    </td>
                    <td>
                      <div className="cell-bold">{item.tenNguoiNhan}</div>
                      <div className="cell-muted">{item.sdtNguoiNhan}</div>
                      <div style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 4, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', maxWidth: 220 }}>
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
                      {/* Cước phí = doanh thu công ty Logistics */}
                      <span style={{ color: 'var(--info)', fontWeight: 700 }}>
                        {fmtMoney(item.phiVanChuyen)}
                      </span>
                    </td>
                    <td>
                      {/* COD = tiền hàng công ty thu hộ rồi trả lại cho shop */}
                      {item.tienThuHo > 0
                        ? <span className="cell-money" style={{ color: 'var(--warning)', fontWeight: 600 }}>{fmtMoney(item.tienThuHo)}</span>
                        : <span style={{ color: 'var(--text-muted)' }}>Không có</span>}
                    </td>
                    <td>
                      <span className="badge badge-primary">
                        {DICH_VU_LABEL[item.loaiDichVu] || item.loaiDichVu || 'Tiêu chuẩn'}
                      </span>
                    </td>
                    <td>
                      <StatusBadge status={item.trangThai} />
                      {item.trangThai === 'THAT_BAI' && item.ghiChu && (
                        <div style={{ display: 'flex', alignItems: 'center', gap: 4, fontSize: 11, color: '#ef4444', marginTop: 4, fontStyle: 'italic' }}>
                          <AlertCircle size={10}/> {item.ghiChu}
                        </div>
                      )}
                    </td>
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
