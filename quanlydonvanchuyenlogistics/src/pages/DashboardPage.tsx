import React, { useEffect, useState } from 'react';
import { donVanChuyenApi, taiXeApi } from '../api';
import { useAuth } from '../context/AuthContext';
import { useNavigate } from 'react-router-dom';
import {
  PieChart, Pie, Cell, Tooltip
} from 'recharts';

const COLORS_PIE = ['#f59e0b', '#0ea5e9', '#10b981', '#ef4444'];

function getStatusBadge(status: string) {
  if (status === 'CHO_LAY_HANG') return <span className="badge badge-warning">⏳ Chờ lấy hàng</span>;
  if (status === 'DANG_GIAO')    return <span className="badge badge-info">🚚 Đang giao</span>;
  if (status === 'HOAN_THANH')   return <span className="badge badge-success">✅ Hoàn thành</span>;
  if (status === 'THAT_BAI')     return <span className="badge badge-danger">❌ Thất bại</span>;
  return <span className="badge badge-default">{status}</span>;
}

export default function DashboardPage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [stats, setStats] = useState({
    tongDon: 0, choLayHang: 0, dangGiao: 0, hoanThanh: 0, thatBai: 0,
    tongCOD: 0, tongTaiXe: 0, tongCuocPhi: 0,
  });
  const [recentOrders, setRecentOrders] = useState<any[]>([]);
  const [pieData, setPieData]           = useState<any[]>([]);
  const [loading, setLoading]           = useState(true);

  // Xử lý lấy dữ liệu tổng hợp cho trang Dashboard
  useEffect(() => {
    const fetchData = async () => {
      try {
        setLoading(true);
        // Lấy đồng thời dữ liệu Đơn hàng và Tài xế để tối ưu hiệu năng
        const [ordersRes, driversRes] = await Promise.all([
          donVanChuyenApi.search(1, 1000),
          taiXeApi.search(1, 100),
        ]);
        
        const orders: any[]  = ordersRes.data?.data || ordersRes.data || [];
        const drivers: any[] = driversRes.data?.data || driversRes.data || [];

        // Thống kê số lượng đơn hàng theo từng trạng thái
        const choLayHang  = orders.filter((o: any) => o.trangThai === 'CHO_LAY_HANG').length;
        const dangGiao    = orders.filter((o: any) => o.trangThai === 'DANG_GIAO' || o.trangThai === 'DA_LAY_HANG').length;
        const hoanThanh   = orders.filter((o: any) => o.trangThai === 'HOAN_THANH').length;
        const thatBai     = orders.filter((o: any) => o.trangThai === 'THAT_BAI').length;
        
        // Tính toán tổng tiền COD và cước phí vận chuyển (Doanh thu)
        const tongCOD     = orders.reduce((s: number, o: any) => s + (o.tienThuHo     || 0), 0);
        const tongCuocPhi = orders.reduce((s: number, o: any) => s + (o.phiVanChuyen  || 0), 0);

        // Đồng bộ hóa dữ liệu vào State để hiển thị lên UI
        setStats({ tongDon: orders.length, choLayHang, dangGiao, hoanThanh, thatBai, tongCOD, tongTaiXe: drivers.length, tongCuocPhi });
        setRecentOrders(orders.slice(0, 8)); 
        
        // Cấu trúc dữ liệu cho biểu đồ tròn (Pie Chart)
        setPieData([
          { name: 'Chờ lấy hàng', value: choLayHang },
          { name: 'Đang giao',    value: dangGiao    },
          { name: 'Hoàn thành',   value: hoanThanh   },
          { name: 'Thất bại',     value: thatBai     },
        ]);
      } catch (e) {
        console.error("Lỗi khi đồng bộ dữ liệu dashboard:", e);
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, []);

  const fmtShort = (n: number) => {
    if (n >= 1_000_000) return (n / 1_000_000).toFixed(1) + 'M ₫';
    if (n >= 1_000)     return (n / 1_000).toFixed(0)     + 'K ₫';
    return new Intl.NumberFormat('vi-VN').format(n) + ' ₫';
  };

  const now      = new Date();
  const hour     = now.getHours();
  const greeting = hour < 12 ? 'Chào buổi sáng' : hour < 18 ? 'Chào buổi chiều' : 'Chào buổi tối';

  if (loading) {
    return (
      <div>
        <div className="page-header"><h1>📊 Tổng quan</h1></div>
        <div className="page-content">
          <div className="loading-wrap"><div className="spinner" /> Đang tải dữ liệu...</div>
        </div>
      </div>
    );
  }

  const pct = (part: number) => stats.tongDon > 0 ? Math.round((part / stats.tongDon) * 100) : 0;

  // -1 = hiển thị tongCOD dạng tiền, -2 = tongCuocPhi, số thường = hiển thị nguyên
  const kpiCards = [
    { label: 'Tổng đơn hàng',   value: stats.tongDon,    icon: '📦', color: '#818cf8', cls: 'primary', badge: 'Tổng quan'  },
    { label: 'Chờ lấy hàng',    value: stats.choLayHang, icon: '⏳', color: '#fbbf24', cls: 'warning', badge: 'Cần chú ý'  },
    { label: 'Đang giao',        value: stats.dangGiao,   icon: '🚚', color: '#38bdf8', cls: 'info',    badge: 'Thông tin'  },
    { label: 'Hoàn thành',       value: stats.hoanThanh,  icon: '✅', color: '#34d399', cls: 'success', badge: 'Tốt'        },
    { label: 'Tổng COD (Thu hộ)',value: -1,               icon: '💰', color: '#f87171', cls: 'danger',  badge: 'Thu hộ'     },
    { label: 'Doanh thu Ship',   value: -2,               icon: '💵', color: '#10b981', cls: 'success', badge: 'Lợi nhuận'  },
    { label: 'Giao thất bại',    value: stats.thatBai,    icon: '❌', color: '#fb923c', cls: 'warning', badge: 'Sự cố'      },
    { label: 'Tổng tài xế',      value: stats.tongTaiXe,  icon: '🧑‍✈️', color: '#c084fc', cls: 'accent', badge: 'Nhân sự'    },
  ];

  return (
    <div>
      {/* Header */}
      <div className="page-header">
        <div className="page-header-inner">
          <div>
            <div className="page-breadcrumb">Trang chủ</div>
            <h1>👋 {greeting}, {user?.hoTen?.split(' ').pop()}!</h1>
            <p>Tổng quan logistics — {now.toLocaleDateString('vi-VN', { weekday: 'long', day: '2-digit', month: '2-digit', year: 'numeric' })}</p>
          </div>
          <button className="btn btn-primary" id="dashboard-create-btn" onClick={() => navigate('/don-van-chuyen')}>
            ➕ Tạo đơn mới
          </button>
        </div>
      </div>

      <div className="page-content">
        {/* KPI Stats — 8 thẻ, 4 cột */}
        <div className="stats-grid" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))' }}>
          {kpiCards.map((s, i) => (
            <div key={i} className={`stat-card ${s.cls}`}>
              <div className="stat-card-top">
                <div className="stat-icon" style={{ background: `${s.color}22` }}>{s.icon}</div>
                <span className="stat-trend flat">{s.badge}</span>
              </div>
              <div className="stat-value" style={{ color: s.color, fontSize: (s.value === -1 || s.value === -2) ? 20 : undefined }}>
                {s.value === -1 ? fmtShort(stats.tongCOD)
                  : s.value === -2 ? fmtShort(stats.tongCuocPhi)
                  : s.value}
              </div>
              <div className="stat-label">{s.label}</div>
            </div>
          ))}
        </div>

        {/* Box giải thích dòng tiền — ghi điểm nghiệp vụ */}
        <div style={{
          display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12, marginBottom: 20,
          background: 'var(--card-bg)', border: '1px solid var(--card-border)', borderRadius: 14, padding: '16px 20px'
        }}>
          <div>
            <div style={{ fontSize: 11, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: 1, marginBottom: 6 }}>
              💡 Tiền COD đi về đâu?
            </div>
            <div style={{ fontSize: 13, color: 'var(--text-secondary)', lineHeight: 1.7 }}>
              <span style={{ color: '#f87171', fontWeight: 600 }}>Tiền COD</span> = Giá trị hàng hóa của Shop. Tài xế thu từ khách → nộp về kế toán → công ty chuyển lại cho Shop.<br />
              <span style={{ color: '#10b981', fontWeight: 600 }}>Cước phí Ship</span> = Phí dịch vụ vận chuyển → <strong>Doanh thu</strong> của công ty Logistics.
            </div>
          </div>
          <div style={{ borderLeft: '1px solid var(--card-border)', paddingLeft: 20 }}>
            <div style={{ fontSize: 11, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: 1, marginBottom: 6 }}>
              📊 Tóm tắt tài chính hôm nay
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13 }}>
                <span style={{ color: 'var(--text-muted)' }}>Cần đối soát COD:</span>
                <span style={{ color: '#f87171', fontWeight: 700 }}>{fmtShort(stats.tongCOD)}</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13 }}>
                <span style={{ color: 'var(--text-muted)' }}>Doanh thu cước phí:</span>
                <span style={{ color: '#10b981', fontWeight: 700 }}>{fmtShort(stats.tongCuocPhi)}</span>
              </div>
              <div style={{ borderTop: '1px dashed var(--card-border)', paddingTop: 6, display: 'flex', justifyContent: 'space-between', fontSize: 13 }}>
                <span style={{ color: 'var(--text-muted)' }}>Đơn sự cố cần xử lý:</span>
                <span style={{ color: '#fb923c', fontWeight: 700 }}>{stats.thatBai} đơn</span>
              </div>
            </div>
          </div>
        </div>

        {/* Chart - chỉ Pie chart */}
        <div style={{ marginBottom: 20 }}>
          <div className="chart-card">
            <div className="chart-card-header">
              <div>
                <div className="chart-card-title">🥧 Phân bổ trạng thái đơn hàng</div>
                <div className="chart-card-sub">Tỷ lệ các trạng thái hiện tại ({stats.tongDon} đơn)</div>
              </div>
            </div>
            {pieData.every((d: any) => d.value === 0) ? (
              <div className="empty-state" style={{ padding: 30 }}>
                <span className="icon">📭</span><p>Chưa có dữ liệu</p>
              </div>
            ) : (
              <div style={{ display: 'flex', alignItems: 'center', gap: 24 }}>
                <PieChart width={200} height={200}>
                  <Pie data={pieData.filter((d: any) => d.value > 0)} cx="50%" cy="50%"
                    innerRadius={55} outerRadius={80} paddingAngle={3} dataKey="value">
                    {pieData.map((_: any, i: number) => (
                      <Cell key={`c-${i}`} fill={COLORS_PIE[i % COLORS_PIE.length]} />
                    ))}
                  </Pie>
                  <Tooltip contentStyle={{ background: '#1a2236', border: '1px solid #1e2d45', borderRadius: 8, fontSize: 12 }} />
                </PieChart>
                <div style={{ flex: 1, display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                  {pieData.map((d: any, i: number) => (
                    <div key={d.name} style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '10px 14px', background: 'var(--card-bg2)', borderRadius: 10, border: `1px solid ${COLORS_PIE[i]}33` }}>
                      <div style={{ width: 10, height: 10, borderRadius: '50%', background: COLORS_PIE[i], flexShrink: 0 }} />
                      <div>
                        <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>{d.name}</div>
                        <div style={{ fontSize: 22, fontWeight: 800, color: COLORS_PIE[i] }}>{d.value}</div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Bottom */}
        <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr', gap: 18 }}>
          {/* Recent Orders Table */}
          <div className="table-container">
            <div className="table-header">
              <span className="table-title">
                📋 Đơn hàng gần đây
                <span className="table-title-count">{recentOrders.length} đơn</span>
              </span>
              <button className="btn btn-secondary btn-sm" onClick={() => navigate('/don-van-chuyen')}>
                Xem tất cả →
              </button>
            </div>
            {recentOrders.length === 0 ? (
              <div className="empty-state">
                <span className="icon">📭</span>
                <h3>Chưa có đơn hàng nào</h3>
                <p>Tạo đơn ở mục Đơn vận chuyển</p>
              </div>
            ) : (
              <table>
                <thead>
                  <tr>
                    <th>Mã vận đơn</th>
                    <th>Người nhận</th>
                    <th>Cước phí</th>
                    <th>COD (Thu hộ)</th>
                    <th>Trạng thái</th>
                  </tr>
                </thead>
                <tbody>
                  {recentOrders.map((order: any) => (
                    <tr key={order.id}>
                      <td><span className="cell-primary cell-mono">{order.maVanDon || `#${order.id}`}</span></td>
                      <td>
                        <div className="cell-bold">{order.tenNguoiNhan || '—'}</div>
                        <div className="cell-muted">{order.sdtNguoiNhan}</div>
                      </td>
                      <td>
                        <span style={{ color: 'var(--info)', fontWeight: 600 }}>
                          {fmtShort(order.phiVanChuyen || 0)}
                        </span>
                      </td>
                      <td>
                        {order.tienThuHo > 0
                          ? <span className="cell-money">{fmtShort(order.tienThuHo)}</span>
                          : <span style={{ color: 'var(--text-muted)' }}>—</span>}
                      </td>
                      <td>
                        {getStatusBadge(order.trangThai)}
                        {order.trangThai === 'THAT_BAI' && order.ghiChu && (
                          <div style={{ fontSize: 10, color: '#ef4444', marginTop: 3, fontStyle: 'italic' }}>
                            ⚠ {order.ghiChu}
                          </div>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>

          {/* Right: Quick Actions + Progress */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            <div className="chart-card">
              <div className="chart-card-title" style={{ marginBottom: 14 }}>⚡ Thao tác nhanh</div>
              <div className="quick-actions">
                {[
                  { icon: '📦', label: 'Tạo đơn',    path: '/don-van-chuyen' },
                  { icon: '🚗', label: 'Thêm tài xế', path: '/tai-xe'        },
                  { icon: '🗺️', label: 'Lập tuyến',   path: '/tuyen-duong'   },
                  { icon: '💰', label: 'Đối soát',     path: '/cod'           },
                ].map(item => (
                  <button key={item.path} className="quick-action-btn" onClick={() => navigate(item.path)}>
                    <span className="qa-icon">{item.icon}</span>
                    <span className="qa-label">{item.label}</span>
                  </button>
                ))}
              </div>
            </div>

            <div className="chart-card">
              <div className="chart-card-title" style={{ marginBottom: 14 }}>📊 Tỷ lệ hoàn thành</div>
              {[
                { label: 'Hoàn thành',      value: pct(stats.hoanThanh),  cls: 'green'  },
                { label: 'Đang vận chuyển', value: pct(stats.dangGiao),   cls: 'blue'   },
                { label: 'Chờ xử lý',       value: pct(stats.choLayHang), cls: 'yellow' },
                { label: 'Thất bại / Sự cố',value: pct(stats.thatBai),    cls: 'red'    },
              ].map(item => (
                <div className="progress-wrap" key={item.label} style={{ marginBottom: 12 }}>
                  <div className="progress-label">
                    <span>{item.label}</span><span>{item.value}%</span>
                  </div>
                  <div className="progress-bar">
                    <div className={`progress-fill ${item.cls}`} style={{ width: `${item.value}%` }} />
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
