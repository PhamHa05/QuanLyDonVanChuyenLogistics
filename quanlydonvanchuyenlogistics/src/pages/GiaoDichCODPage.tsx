import React, { useEffect, useState, useCallback } from 'react';
import { giaoDichCODApi, donVanChuyenApi, taiXeApi } from '../api';
import { useAuth } from '../context/AuthContext';
import { toast } from 'react-toastify';
import { CreditCard, Edit, RefreshCw, Loader2, CheckCircle, Clock, Search, ExternalLink } from 'lucide-react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';

function PaymentBadge({ status }: { status: string }) {
  const s = (status || '').toUpperCase();
  if (s.includes('CHUA_THU') || s.includes('CHO_')) return <span className="badge badge-warning"><Clock size={12} /> Chờ thanh toán</span>;
  if (s.includes('DA_THANH_TOAN')) return <span className="badge badge-success"><CheckCircle size={12} /> Đã thanh toán</span>;
  if (s.includes('DA_THU')) return <span className="badge badge-info"><CheckCircle size={12} /> Đã thu</span>;
  if (s.includes('CHUA_NOP')) return <span className="badge badge-danger"><Clock size={12} /> Chưa nộp về kho</span>;
  if (s.includes('DA_NOP')) return <span className="badge badge-success"><CheckCircle size={12} /> Đã nộp</span>;
  if (s.includes('HOAN')) return <span className="badge badge-accent">Hoàn tiền</span>;
  return <span className="badge badge-default">{status || '—'}</span>;
}

// Khởi tạo Schema để kiểm tra tính hợp lệ của dữ liệu đầu vào (Data Validation)
const schema = z.object({
  id: z.number(),
  idDonVanChuyen: z.number(),
  soTienDuKien: z.number(), // Tiền thu hộ dự kiến (số tiền khách phải trả cho chủ shop)
  soTienThucTe: z.number().nullable().optional(), // Tiền thực tế thu được (xử lý sai lệch nếu có)
  thoiGianThuTien: z.string().nullable().optional(),
  daDoiSoat: z.boolean().default(false), // Xác nhận hoàn tất quy trình đối soát tài chính
  trangThaiThanhToan: z.string().min(1, 'Vui lòng chọn trạng thái thanh toán'),
});

type CODFormValues = z.infer<typeof schema>;

const GiaoDichCODPage = () => {
  const { user } = useAuth();
  const [data, setData] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [showModal, setShowModal] = useState(false);
  const [filterStatus, setFilterStatus] = useState('');
  const [searchTerm, setSearchTerm] = useState('');
  const [currentMaVanDon, setCurrentMaVanDon] = useState('');

  const { register, handleSubmit, reset, watch, formState: { errors, isSubmitting } } = useForm<CODFormValues>({
    resolver: zodResolver(schema) as any,
  });

  const daDoiSoat = watch('daDoiSoat');
  const watchSoTienDuKien = watch('soTienDuKien');

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const [codRes, ordersRes] = await Promise.all([
        giaoDichCODApi.getAll(),
        donVanChuyenApi.search(1, 1000),
      ]);

      const allCOD: any[] = codRes.data || [];
      const allOrders: any[] = ordersRes.data?.data || ordersRes.data || [];

      let result: any[] = [];

      if (user?.vaiTro === 'TAI_XE') {
        let myTaiXeId: number | null = null;
        if (user?.soDienThoai) {
          const txRes = await taiXeApi.search(1, 10, undefined, user.soDienThoai);
          const txList = txRes.data?.data || txRes.data || [];
          const match = txList.find((t: any) => t.soDienThoai === user.soDienThoai);
          if (match) myTaiXeId = match.id;
        }

        if (myTaiXeId) {
          const myCompletedOrders = allOrders.filter(
            (o: any) => Number(o.idTaiXe) === Number(myTaiXeId) &&
              (o.tienThuHo || 0) > 0 &&
              o.trangThai === 'HOAN_THANH'
          );

          result = myCompletedOrders.map((order: any) => {
            const cod = allCOD.find((c: any) => c.idDonVanChuyen === order.id);
            return {
              id: cod?.id ?? null,
              idDonVanChuyen: order.id,
              maVanDon: order.maVanDon,
              soTienDuKien: cod?.soTienDuKien ?? order.tienThuHo,
              soTienThucTe: cod?.soTienThucTe ?? null,
              thoiGianThuTien: cod?.thoiGianThuTien ?? null,
              daDoiSoat: cod?.daDoiSoat ?? false,
              trangThaiThanhToan: cod?.trangThaiThanhToan ?? 'CHUA_THU',
              _hasCODRecord: !!cod,
            };
          });
        }
      } else {
        // ADMIN: Lấy tất cả đơn có tiền thu hộ (khớp Dashboard 42.7M)
        const ordersWithCOD = allOrders.filter((o: any) => (o.tienThuHo || 0) > 0);
        result = ordersWithCOD.map((order: any) => {
          const cod = allCOD.find((c: any) => c.idDonVanChuyen === order.id);
          return {
            id: cod?.id ?? null,
            idDonVanChuyen: order.id,
            maVanDon: order.maVanDon,
            soTienDuKien: cod?.soTienDuKien ?? order.tienThuHo,
            soTienThucTe: cod?.soTienThucTe ?? null,
            thoiGianThuTien: cod?.thoiGianThuTien ?? null,
            daDoiSoat: cod?.daDoiSoat ?? false,
            trangThaiThanhToan: cod?.trangThaiThanhToan ?? 'CHUA_THU',
            _hasCODRecord: !!cod,
          };
        });
      }

      setData(result);
    } catch (e) {
      console.error('Lỗi tải dữ liệu COD:', e);
      toast.error('Lỗi khi tải dữ liệu COD!');
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    if (user) fetchData();
  }, [user, fetchData]);

  const openEdit = async (item: any) => {
    // Nếu chưa có bản ghi GiaoDichCOD -> Tự tạo (Admin/Điều phối)
    if (!item._hasCODRecord) {
      try {
        toast.info('Đang khởi tạo bản ghi COD...');
        await giaoDichCODApi.create({
          idDonVanChuyen: item.idDonVanChuyen,
          soTienDuKien: item.soTienDuKien,
          soTienThucTe: 0,
          thoiGianThuTien: new Date().toISOString(),
          daDoiSoat: false,
          trangThaiThanhToan: 'CHUA_THU',
        });
        toast.success('Khởi tạo thành công! Vui lòng nhấn Xử lý lại.');
        fetchData();
        return;
      } catch (e: any) {
        toast.error('Lỗi khởi tạo COD');
        return;
      }
    }

    setCurrentMaVanDon(item.maVanDon || `DVC-${item.idDonVanChuyen}`);
    reset({
      id: item.id || 0,
      idDonVanChuyen: item.idDonVanChuyen,
      soTienDuKien: item.soTienDuKien || 0,
      soTienThucTe: item.soTienThucTe || 0,
      thoiGianThuTien: item.thoiGianThuTien ? item.thoiGianThuTien.slice(0, 16) : '',
      daDoiSoat: item.daDoiSoat || false,
      trangThaiThanhToan: item.trangThaiThanhToan || '',
    });
    setShowModal(true);
  };

  const onSubmit = async (values: CODFormValues) => {
    try {
      const payload = {
        ...values,
        thoiGianThuTien: values.thoiGianThuTien ? new Date(values.thoiGianThuTien).toISOString() : null,
      };
      await giaoDichCODApi.update(payload);
      toast.success(`Cập nhật thành công COD ${currentMaVanDon}`);
      setShowModal(false);
      fetchData();
    } catch (err: any) {
      toast.error('Cập nhật thất bại!');
    }
  };

  const fmt = (n: number) => new Intl.NumberFormat('vi-VN').format(n || 0) + ' ₫';

  let filtered = data;
  if (filterStatus) filtered = filtered.filter(d => d.trangThaiThanhToan === filterStatus);
  if (searchTerm) filtered = filtered.filter(d => (d.maVanDon || '').toLowerCase().includes(searchTerm.toLowerCase()));

  const tongChua = data.filter(d => !d.daDoiSoat).reduce((s, d) => s + (d.soTienDuKien || 0), 0);
  const tongDa = data.filter(d => d.daDoiSoat).reduce((s, d) => s + (d.soTienThucTe || 0), 0);

  return (
    <div>
      <div className="page-header">
        <div className="page-header-inner">
          <div>
            <div className="page-breadcrumb">Trang chủ / <span>Đối soát COD</span></div>
            <h1>
              <CreditCard style={{ display: 'inline', verticalAlign: 'middle', marginRight: 8, color: 'var(--primary)' }} size={28} />
              Quản lý COD & Đối soát
            </h1>
            <p>Theo dõi thu hộ tiền mặt và kiểm soát thanh toán</p>
          </div>
          <button className="btn btn-secondary btn-icon" onClick={fetchData}><RefreshCw size={18} /></button>
        </div>
      </div>

      <div className="page-content">
        <div className="stats-grid" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', marginBottom: 20 }}>
          <div className="stat-card warning">
            <div className="stat-label">Chưa đối soát</div>
            <div className="stat-value" style={{ color: '#fbbf24' }}>{fmt(tongChua)}</div>
          </div>
          <div className="stat-card success">
            <div className="stat-label">Đã đối soát</div>
            <div className="stat-value" style={{ color: '#34d399' }}>{fmt(tongDa)}</div>
          </div>
          <div className="stat-card primary">
            <div className="stat-label">Tổng giao dịch</div>
            <div className="stat-value">{data.length}</div>
          </div>
        </div>

        <div className="table-container">
          <div className="table-header">
            <span className="table-title">Danh sách chi tiết <span className="table-title-count">{filtered.length} kết quả</span></span>
            <div className="table-actions">
              <input className="search-input" placeholder="Mã Đơn..." value={searchTerm} onChange={e => setSearchTerm(e.target.value)} />
            </div>
          </div>

          {loading ? (
            <div className="loading-wrap"><Loader2 className="spinner" size={24} /> Đang tải dữ liệu...</div>
          ) : (
            <table>
              <thead>
                <tr>
                  <th>Mã Đơn</th>
                  <th>Tiền dự kiến</th>
                  <th>Tiền thực tế</th>
                  <th>Thời gian thu</th>
                  <th>Đối soát</th>
                  <th>Trạng thái TT</th>
                  <th style={{ textAlign: 'right' }}>Thao tác</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((item: any) => (
                  <tr key={item.idDonVanChuyen}>
                    <td><span className="cell-primary cell-mono">{item.maVanDon}</span></td>
                    <td><span style={{ color: '#fbbf24', fontWeight: 700 }}>{fmt(item.soTienDuKien)}</span></td>
                    <td><span className="cell-money">{fmt(item.soTienThucTe)}</span></td>
                    <td style={{ fontSize: 13 }}>{item.thoiGianThuTien ? new Date(item.thoiGianThuTien).toLocaleString('vi-VN') : '—'}</td>
                    <td>{item.daDoiSoat ? <CheckCircle size={18} color="#34d399" /> : <Clock size={18} color="#fbbf24" />}</td>
                    <td><PaymentBadge status={item.trangThaiThanhToan} /></td>
                    <td style={{ textAlign: 'right' }}>
                      <button className="btn btn-secondary btn-sm" onClick={() => openEdit(item)}>
                        <Edit size={14} /> {item._hasCODRecord ? 'Xử lý' : 'Tạo & Xử lý'}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>

      {showModal && (
        <div className="modal-overlay" onClick={e => e.target === e.currentTarget && setShowModal(false)}>
          <div className="modal">
            <div className="modal-header">
              <h3>Đối soát - {currentMaVanDon}</h3>
              <button className="modal-close" onClick={() => setShowModal(false)}>×</button>
            </div>
            <form onSubmit={handleSubmit(onSubmit as any)}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label">Yêu cầu thu hộ: {fmt(watchSoTienDuKien)}</label>
                </div>
                <div className="form-group">
                  <label className="form-label">Tiền thực tế thu (₫)</label>
                  <input className="form-control" type="number" {...register('soTienThucTe', { valueAsNumber: true })} />
                </div>
                <div className="form-group">
                  <label className="form-label">Trạng thái thanh toán</label>
                  <select className="form-control" {...register('trangThaiThanhToan')}>
                    <option value="CHUA_THU">Chưa thu tiền</option>
                    <option value="DA_THU">Tài xế đã thu (Chưa nộp)</option>
                    <option value="DA_NOP">Đã nộp đối soát</option>
                    <option value="DA_THANH_TOAN">Đã thanh toán</option>
                  </select>
                </div>
                {user?.vaiTro !== 'TAI_XE' && (
                  <div className="form-group">
                    <label style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                      <input type="checkbox" {...register('daDoiSoat')} />
                      <span>Xác nhận đã đối soát kế toán</span>
                    </label>
                  </div>
                )}
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setShowModal(false)}>Hủy</button>
                <button type="submit" className="btn btn-primary" disabled={isSubmitting}>Lưu thay đổi</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default GiaoDichCODPage;
