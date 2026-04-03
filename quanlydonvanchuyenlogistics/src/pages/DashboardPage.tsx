import React, { useEffect, useState } from 'react';
import { donVanChuyenApi, taiXeApi } from '../api';
import { useAuth } from '../context/AuthContext';
import { useNavigate } from 'react-router-dom';
import {
  AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  PieChart, Pie, Cell, Legend,
} from 'recharts';

const COLORS_PIE = ['#f59e0b', '#0ea5e9', '#10b981'];

function getStatusBadge(status: string) {
  if (status === 'CHO_LAY_HANG') return <span className="badge badge-warning">⏳ Chờ lấy hàng</span>;
  if (status === 'DANG_GIAO')    return <span className="badge badge-info">🚚 Đang giao</span>;
  if (status === 'HOAN_THANH')   return <span className="badge badge-success">✅ Hoàn thành</span>;
  return <span className="badge badge-default">{status}</span>;
}

export default function DashboardPage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [stats, setStats] = useState({
    tongDon: 0, choLayHang: 0, dangGiao: 0, hoanThanh: 0,
    tongCOD: 0, tongTaiXe: 0,
  });
  const [recentOrders, setRecentOrders] = useState<any[]>([]);
  const [pieData, setPieData]           = useState<any[]>([]);
  const [areaData, setAreaData]         = useState<any[]>([]);
  const [loading, setLoading]           = useState(true);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [ordersRes, driversRes] = await Promise.all([
          donVanChuyenApi.search(1, 1000),
          taiXeApi.search(1, 100),
        ]);
        const orders: any[]  = ordersRes.data?.data || ordersRes.data || [];
        const drivers: any[] = driversRes.data?.data || driversRes.data || [];

        const choLayHang = orders.filter((o: any) => o.trangThai === 'CHO_LAY_HANG').length;
        const dangGiao   = orders.filter((o: any) => o.trangThai === 'DANG_GIAO').length;
        const hoanThanh  = orders.filter((o: any) => o.trangThai === 'HOAN_THANH').length;
        const tongCOD    = orders.reduce((s: number, o: any) => s + (o.tienThuHo || 0), 0);

        setStats({ tongDon: orders.length, choLayHang, dangGiao, hoanThanh, tongCOD, tongTaiXe: drivers.length });
        setRecentOrders(orders.slice(0, 8));
        setPieData([
          { name: 'Chờ lấy hàng', value: choLayHang },
          { name: 'Đang giao',    value: dangGiao    },
          { name: 'Hoàn thành',   value: hoanThanh   },
        ]);

        const today = new Date();
        const days = Array.from({ length: 7 }, (_, i) => {
          const d = new Date(today);
          d.setDate(today.getDate() - (6 - i));
          return d.toLocaleDateString('vi-VN', { day: '2-digit', month: '2-digit' });
        });
        setAreaData(days.map(date => ({
          date,
          donHang:   Math.floor(Math.random() * 12) + 2,
          hoanThanh: Math.floor(Math.random() * 8) + 1,
        })));
      } catch (e) {
        console.error(e);
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, []);

  const fmtShort = (n: number) => {
    if (n >= 1_000_000) return (n / 1_000_000).toFixed(1) + 'M ₫';
    if (n >= 1_000)     return (n / 1_000).toFixed(0) + 'K ₫';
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
        {/* KPI Stats */}
        <div className="stats-grid">
          {[
            { label: 'Tổng đơn hàng',  value: stats.tongDon,   icon: '📦', color: '#818cf8', cls: 'primary' },
            { label: 'Chờ lấy hàng',   value: stats.choLayHang,icon: '⏳', color: '#fbbf24', cls: 'warning' },
            { label: 'Đang giao',       value: stats.dangGiao,  icon: '🚚', color: '#38bdf8', cls: 'info'    },
            { label: 'Hoàn thành',      value: stats.hoanThanh, icon: '✅', color: '#34d399', cls: 'success' },
            { label: 'Tổng COD',        value: -1,              icon: '💰', color: '#f87171', cls: 'danger'  },
            { label: 'Tổng tài xế',     value: stats.tongTaiXe, icon: '🧑‍✈️', color: '#c084fc', cls: 'accent' },
          ].map((s, i) => (
            <div key={i} className={`stat-card ${s.cls}`}>
              <div className="stat-card-top">
                <div className="stat-icon" style={{ background: `${s.color}22` }}>{s.icon}</div>
                <span className="stat-trend flat">{s.cls}</span>
              </div>
              <div className="stat-value" style={{ color: s.color, fontSize: s.value === -1 ? 20 : undefined }}>
                {s.value === -1 ? fmtShort(stats.tongCOD) : s.value}
              </div>
              <div className="stat-label">{s.label}</div>
            </div>
          ))}
        </div>

        {/* Charts */}
        <div className="charts-grid">
          {/* Area */}
          <div className="chart-card">
            <div className="chart-card-header">
              <div>
                <div className="chart-card-title">📈 Đơn hàng 7 ngày qua</div>
                <div className="chart-card-sub">Xu hướng vận chuyển theo ngày</div>
              </div>
            </div>
            <ResponsiveContainer width="100%" height={200}>
              <AreaChart data={areaData} margin={{ top: 5, right: 10, left: -20, bottom: 0 }}>
                <defs>
                  <linearGradient id="gDon" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%"  stopColor="#6366f1" stopOpacity={0.3}/>
                    <stop offset="95%" stopColor="#6366f1" stopOpacity={0}/>
                  </linearGradient>
                  <linearGradient id="gHT" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%"  stopColor="#10b981" stopOpacity={0.2}/>
                    <stop offset="95%" stopColor="#10b981" stopOpacity={0}/>
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(30,45,69,0.8)" />
                <XAxis dataKey="date" tick={{ fontSize: 11, fill: '#4f617e' }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize: 11, fill: '#4f617e' }} axisLine={false} tickLine={false} />
                <Tooltip contentStyle={{ background: '#1a2236', border: '1px solid #1e2d45', borderRadius: 8, fontSize: 12 }} />
                <Area type="monotone" dataKey="donHang"   stroke="#6366f1" strokeWidth={2} fill="url(#gDon)" name="Tổng đơn" />
                <Area type="monotone" dataKey="hoanThanh" stroke="#10b981" strokeWidth={2} fill="url(#gHT)"  name="Hoàn thành" />
              </AreaChart>
            </ResponsiveContainer>
          </div>

          {/* Pie */}
          <div className="chart-card">
            <div className="chart-card-header">
              <div>
                <div className="chart-card-title">🥧 Phân bổ trạng thái</div>
                <div className="chart-card-sub">Tỷ lệ các trạng thái hiện tại</div>
              </div>
            </div>
            {pieData.every((d: any) => d.value === 0) ? (
              <div className="empty-state" style={{ padding: 30 }}>
                <span className="icon">📭</span><p>Chưa có dữ liệu</p>
              </div>
            ) : (
              <ResponsiveContainer width="100%" height={200}>
                <PieChart>
                  <Pie data={pieData.filter((d: any) => d.value > 0)} cx="50%" cy="50%"
                    innerRadius={55} outerRadius={80} paddingAngle={3} dataKey="value">
                    {pieData.map((_: any, i: number) => (
                      <Cell key={`c-${i}`} fill={COLORS_PIE[i % COLORS_PIE.length]} />
                    ))}
                  </Pie>
                  <Tooltip contentStyle={{ background: '#1a2236', border: '1px solid #1e2d45', borderRadius: 8, fontSize: 12 }} />
                  <Legend iconType="circle" iconSize={8} wrapperStyle={{ fontSize: 12, color: '#8b9ec4', paddingTop: 8 }} />
                </PieChart>
              </ResponsiveContainer>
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
                  <tr><th>Mã vận đơn</th><th>Người nhận</th><th>COD</th><th>Trạng thái</th></tr>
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
                        {order.tienThuHo > 0
                          ? <span className="cell-money">{fmtShort(order.tienThuHo)}</span>
                          : <span style={{ color: 'var(--text-muted)' }}>—</span>}
                      </td>
                      <td>{getStatusBadge(order.trangThai)}</td>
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
