import React, { useEffect, useState } from 'react';
import { giaoDichCODApi } from '../api';
import { toast } from 'react-toastify';
import { CreditCard, Edit, RefreshCw, Loader2, CheckCircle, Clock, Search, ExternalLink } from 'lucide-react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';

function PaymentBadge({ status }: { status: string }) {
  const s = (status || '').toUpperCase();
  if (s.includes('CHUA_THU') || s.includes('CHO_')) return <span className="badge badge-warning"><Clock size={12}/> Chờ thanh toán</span>;
  if (s.includes('DA_THANH_TOAN')) return <span className="badge badge-success"><CheckCircle size={12}/> Đã thanh toán</span>;
  if (s.includes('DA_THU'))       return <span className="badge badge-info"><CheckCircle size={12}/> Đã thu</span>;
  if (s.includes('CHUA_NOP'))     return <span className="badge badge-danger"><Clock size={12}/> Chưa nộp về kho</span>;
  if (s.includes('DA_NOP'))       return <span className="badge badge-success"><CheckCircle size={12}/> Đã nộp</span>;
  if (s.includes('HOAN'))         return <span className="badge badge-accent">Hoàn tiền</span>;
  return <span className="badge badge-default">{status || '—'}</span>;
}

// 1. Zod Schema Validation cho Cập nhật COD
const schema = z.object({
  id: z.number(),
  idDonVanChuyen: z.number(),
  soTienDuKien: z.number(),
  soTienThucTe: z.number().nullable().optional(),
  thoiGianThuTien: z.string().nullable().optional(),
  daDoiSoat: z.boolean().default(false),
  trangThaiThanhToan: z.string().min(1, 'Vui lòng chọn trạng thái thanh toán'),
});

type CODFormValues = z.infer<typeof schema>;

const GiaoDichCODPage = () => {
  const [data, setData] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [showModal, setShowModal] = useState(false);
  const [filterStatus, setFilterStatus] = useState('');
  const [searchTerm, setSearchTerm] = useState('');

  const { register, handleSubmit, reset, watch, formState: { errors, isSubmitting } } = useForm<CODFormValues>({
    resolver: zodResolver(schema) as any,
  });

  const daDoiSoat = watch('daDoiSoat');
  const watchSoTienDuKien = watch('soTienDuKien');

  const fetchData = async () => {
    setLoading(true);
    try {
      const res = await giaoDichCODApi.getAll();
      setData(res.data || []);
    } catch { 
      toast.error('Lỗi khi tải dữ liệu đối soát COD!');
      setData([]); 
    }
    finally { setLoading(false); }
  };

  useEffect(() => { fetchData(); }, []);

  const openEdit = (item: any) => { 
    reset({
      id: item.id,
      idDonVanChuyen: item.idDonVanChuyen,
      soTienDuKien: item.soTienDuKien || 0,
      soTienThucTe: item.soTienThucTe,
      thoiGianThuTien: item.thoiGianThuTien ? item.thoiGianThuTien.slice(0, 16) : null,
      daDoiSoat: item.daDoiSoat || false,
      trangThaiThanhToan: item.trangThaiThanhToan || '',
    });
    setShowModal(true); 
  };

  const onSubmit = async (values: CODFormValues) => {
    try {
      // Đảm bảo kiểu dữ liệu an toàn khi gửi lên C# model
      const payload = {
        ...values,
        thoiGianThuTien: values.thoiGianThuTien ? new Date(values.thoiGianThuTien).toISOString() : null,
      };
      await giaoDichCODApi.update(payload);
      toast.success(`Cập nhật thành công COD Đơn #${values.idDonVanChuyen}`);
      setShowModal(false); 
      fetchData();
    } catch (err: any) { 
      toast.error(err?.response?.data?.message || 'Cập nhật thất bại!'); 
    }
  };

  const fmt = (n: number) => new Intl.NumberFormat('vi-VN').format(n || 0) + ' ₫';
  const fmtShort = (n: number) => {
    if (n >= 1_000_000) return (n/1_000_000).toFixed(1) + 'M ₫';
    if (n >= 1_000) return (n/1_000).toFixed(0) + 'K ₫';
    return fmt(n);
  };

  // Lọc dữ liệu
  let filtered = data;
  if (filterStatus) {
    filtered = filtered.filter(d => d.trangThaiThanhToan === filterStatus);
  }
  if (searchTerm) {
    filtered = filtered.filter(d => d.idDonVanChuyen.toString().includes(searchTerm));
  }

  const tongChua = data.filter(d => !d.daDoiSoat).reduce((s, d) => s + (d.soTienDuKien || 0), 0);
  const tongDa   = data.filter(d => d.daDoiSoat).reduce((s, d) => s + (d.soTienThucTe || 0), 0);
  const tyLeDoiSoat = data.length > 0
    ? Math.round((data.filter(d => d.daDoiSoat).length / data.length) * 100) : 0;

  return (
    <div>
      <div className="page-header">
        <div className="page-header-inner">
          <div>
            <div className="page-breadcrumb">Trang chủ / <span>Đối soát COD</span></div>
            <h1><CreditCard style={{ display: 'inline', verticalAlign: 'middle', marginRight: 8, color: 'var(--primary)' }} size={28}/> Quản lý COD & Đối soát</h1>
            <p>Theo dõi thu hộ tiền mặt và kiểm soát thanh toán từ hình ảnh Database</p>
          </div>
          <button className="btn btn-secondary btn-icon" title="Tải lại" onClick={fetchData}>
            <RefreshCw size={18} />
          </button>
        </div>
      </div>

      <div className="page-content">
        {/* Stats */}
        <div className="stats-grid" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', marginBottom: 20 }}>
          <div className="stat-card warning">
            <div className="stat-card-top">
              <div className="stat-icon yellow"><Clock size={20}/></div>
              <span className="stat-trend flat">Chưa xong</span>
            </div>
            <div className="stat-value" style={{ fontSize: 20, color: '#fbbf24' }}>{fmtShort(tongChua)}</div>
            <div className="stat-label">Chưa đối soát ({data.filter(d => !d.daDoiSoat).length})</div>
          </div>
          <div className="stat-card success">
            <div className="stat-card-top">
              <div className="stat-icon green"><CheckCircle size={20}/></div>
              <span className="stat-trend up">Đã thu</span>
            </div>
            <div className="stat-value" style={{ fontSize: 20, color: '#34d399' }}>{fmtShort(tongDa)}</div>
            <div className="stat-label">Đã đối soát ({data.filter(d => d.daDoiSoat).length})</div>
          </div>
          <div className="stat-card primary">
            <div className="stat-card-top">
              <div className="stat-icon blue"><CreditCard size={20}/></div>
              <span className="stat-trend flat">Tổng HD</span>
            </div>
            <div className="stat-value">{data.length}</div>
            <div className="stat-label">Tổng số giao dịch COD</div>
          </div>
          <div className="stat-card accent">
            <div className="stat-card-top">
              <div className="stat-icon purple"><ExternalLink size={20}/></div>
              <span className="stat-trend up">Hiệu quả</span>
            </div>
            <div className="stat-value" style={{ color: '#c084fc' }}>{tyLeDoiSoat}%</div>
            <div className="stat-label">Tỷ lệ hoàn thành</div>
          </div>
        </div>

        {/* Progress */}
        <div className="card" style={{ marginBottom: 20 }}>
          <div className="progress-label">
            <span style={{ fontWeight: 600, fontSize: 13 }}>Tiến độ dòng tiền lưu thông</span>
            <span style={{ color: 'var(--text-muted)', fontSize: 12 }}>
              {data.filter(d => d.daDoiSoat).length} / {data.length} giao dịch đã đối soát
            </span>
          </div>
          <div className="progress-bar" style={{ height: 10, marginTop: 8 }}>
            <div className="progress-fill green" style={{ width: `${tyLeDoiSoat}%` }} />
          </div>
        </div>

        {/* Table */}
        <div className="table-container">
          <div className="table-header">
            <span className="table-title">
              Danh sách chi tiết giao dịch
              <span className="table-title-count">{filtered.length} kết quả</span>
            </span>
            <div className="table-actions">
              <div className="search-input-wrap">
                <span className="icon"><Search size={16} /></span>
                <input
                  className="search-input"
                  placeholder="Mã Đơn..."
                  value={searchTerm}
                  onChange={e => setSearchTerm(e.target.value)}
                  style={{ width: 120 }}
                />
              </div>
              <select
                className="form-control"
                style={{ width: 180, padding: '9px 12px' }}
                value={filterStatus}
                onChange={e => setFilterStatus(e.target.value)}
              >
                <option value="">Tất cả trạng thái TT</option>
                <option value="CHO_THANH_TOAN">Chờ thanh toán</option>
                <option value="DA_THANH_TOAN">Đã thanh toán</option>
                <option value="CHUA_THU">Chưa thu tiên</option>
                <option value="DA_THU">Đã thu (chờ nộp)</option>
                <option value="CHUA_NOP">Trễ nộp về kho</option>
                <option value="DA_NOP">Đã nộp đối soát</option>
              </select>
            </div>
          </div>

          {loading ? (
            <div className="loading-wrap"><Loader2 className="spinner" size={24} style={{ animation: 'spin 1s linear infinite' }}/> Đang đồng bộ dữ liệu...</div>
          ) : filtered.length === 0 ? (
            <div className="empty-state">
              <span className="icon"><CreditCard size={48} color="var(--text-muted)" /></span>
              <h3>Không tìm thấy giao dịch nào</h3>
              <p>Giao dịch COD sẽ tự động phát sinh khi có đơn hàng thu hộ</p>
            </div>
          ) : (
            <table>
              <thead>
                <tr>
                  <th>ID Giao Dịch</th>
                  <th>ID Đơn</th>
                  <th>Tiền dự kiến (Bắt buộc)</th>
                  <th>Tiền thực tế (Thu được)</th>
                  <th>Thời gian thu</th>
                  <th style={{ textAlign: 'center' }}>Đối soát</th>
                  <th>Trạng thái TT</th>
                  <th style={{ textAlign: 'right' }}>Thao tác</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((item: any) => (
                  <tr key={item.id}>
                    <td><span className="cell-muted">#{item.id}</span></td>
                    <td><span className="cell-primary cell-mono">DVC-{item.idDonVanChuyen}</span></td>
                    <td><span style={{ color: '#fbbf24', fontWeight: 700 }}>{fmt(item.soTienDuKien)}</span></td>
                    <td>
                      {item.soTienThucTe != null
                        ? <span className="cell-money">{fmt(item.soTienThucTe)}</span>
                        : <span style={{ color: 'var(--text-muted)', fontStyle: 'italic' }}>Chưa thu</span>}
                    </td>
                    <td style={{ color: 'var(--text-muted)', fontSize: 13 }}>
                      {item.thoiGianThuTien
                        ? new Date(item.thoiGianThuTien).toLocaleString('vi-VN')
                        : '—'}
                    </td>
                    <td style={{ textAlign: 'center' }}>{item.daDoiSoat ? <CheckCircle size={18} color="#34d399" /> : <Clock size={18} color="#fbbf24" />}</td>
                    <td><PaymentBadge status={item.trangThaiThanhToan || ''} /></td>
                    <td>
                      <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
                        <button className="btn btn-secondary btn-sm" style={{ display: 'flex', gap: 6, alignItems: 'center' }} onClick={() => openEdit(item)}>
                          <Edit size={14}/> Xử lý
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>

      {/* MODAL REACT HOOK FORM */}
      {showModal && (
        <div className="modal-overlay" onClick={e => e.target === e.currentTarget && setShowModal(false)}>
          <div className="modal">
            <div className="modal-header">
              <h3><CreditCard size={20} style={{ display: 'inline', verticalAlign: 'middle', marginRight: 8}}/> Đối soát COD Đơn #{watch('idDonVanChuyen')}</h3>
              <button className="modal-close" onClick={() => setShowModal(false)}>×</button>
            </div>
            
            <form onSubmit={handleSubmit(onSubmit as any)}>
              <div className="modal-body">
                {/* Info Block */}
                <div style={{ marginBottom: 18, display: 'flex', gap: 16, background: 'rgba(99,102,241,0.06)', border: '1px solid rgba(99,102,241,0.2)', borderRadius: 'var(--radius-sm)', padding: '12px 14px' }}>
                  <div>
                    <div style={{ fontSize: 12, color: 'var(--text-muted)', marginBottom: 3 }}>Yêu cầu thu hộ (COD)</div>
                    <div style={{ fontWeight: 700, color: '#fbbf24', fontSize: 16 }}>{fmt(watchSoTienDuKien)}</div>
                  </div>
                </div>

                <div className="form-group">
                  <label className="form-label">Tiền thực tế Tài xế / Khách nộp (₫)</label>
                  <input
                    className="form-control"
                    type="number"
                    placeholder="VD: 1500000"
                    {...register('soTienThucTe', { valueAsNumber: true })}
                  />
                  {errors.soTienThucTe && <div className="form-error">{errors.soTienThucTe.message}</div>}
                </div>
                
                <div className="form-group">
                  <label className="form-label">Thời điểm hoàn tất thu tiền</label>
                  <input
                    className="form-control"
                    type="datetime-local"
                    {...register('thoiGianThuTien')}
                  />
                  {errors.thoiGianThuTien && <div className="form-error">{errors.thoiGianThuTien.message}</div>}
                </div>
                
                <div className="form-group">
                  <label className="form-label">Trạng thái thanh toán <span className="required">*</span></label>
                  <select className={`form-control ${errors.trangThaiThanhToan ? 'error' : ''}`} {...register('trangThaiThanhToan')}>
                    <option value="">-- Chọn trạng thái --</option>
                    <option value="CHO_THANH_TOAN">Chờ thanh toán (Mới tạo)</option>
                    <option value="DA_THANH_TOAN">Đã thanh toán (Hoàn tất)</option>
                    <option value="CHUA_THU">Chưa thu tiền (Tài xế đang giữ)</option>
                    <option value="DA_THU">Tài xế đã thu (Chưa nộp)</option>
                    <option value="CHUA_NOP">Trễ nộp về kế toán</option>
                    <option value="DA_NOP">Tiền đã về két (Thành công)</option>
                  </select>
                  {errors.trangThaiThanhToan && <div className="form-error" style={{ color: '#ef4444', fontSize: '13px', marginTop: '4px' }}>{errors.trangThaiThanhToan.message}</div>}
                </div>
                
                <div className="form-group">
                  <label style={{
                    display: 'flex', alignItems: 'center', gap: 10, cursor: 'pointer',
                    padding: '12px 16px', background: 'rgba(52, 211, 153, 0.05)',
                    border: daDoiSoat ? '1px solid rgba(52, 211, 153, 0.3)' : '1px solid var(--card-border2)',
                    borderRadius: 'var(--radius-sm)', transition: 'all 0.2s',
                  }}>
                    <input
                      type="checkbox"
                      {...register('daDoiSoat')}
                      style={{ width: 18, height: 18, accentColor: '#34d399', flexShrink: 0 }}
                    />
                    <div>
                      <div className="form-label" style={{ margin: 0 }}>Chốt Đối Soát Doanh Thu Kế Toán</div>
                      <div className="form-hint" style={{ marginTop: 4, color: daDoiSoat ? '#34d399' : 'var(--text-muted)' }}>
                        {daDoiSoat ? '✅ Hồ sơ đã được chốt và đưa vào báo cáo doanh thu.' : '⏳ Giao dịch tạm tính, cần thủ quỹ xác nhận thêm.'}
                      </div>
                    </div>
                  </label>
                </div>
              </div>
              
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setShowModal(false)} disabled={isSubmitting}>Huỷ bỏ</button>
                <button type="submit" className="btn btn-primary" disabled={isSubmitting} style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                  {isSubmitting ? <><Loader2 size={16} style={{ animation: 'spin 1s linear infinite' }}/> Đang xử lý...</> : '💾 Xác nhận Cập nhật COD'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default GiaoDichCODPage;
