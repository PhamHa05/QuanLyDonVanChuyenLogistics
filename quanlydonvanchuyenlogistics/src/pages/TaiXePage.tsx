import React, { useEffect, useState, useCallback } from 'react';
import { taiXeApi, donVanChuyenApi } from '../api';
import { toast } from 'react-toastify';
import { Search, Phone, Edit, Trash2, Plus, RefreshCw, Loader2, User, Car } from 'lucide-react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';

const VEHICLE_TYPES = ['Xe máy', 'Xe tải 1 tấn', 'Xe tải 2 tấn', 'Xe tải 5 tấn', 'Xe van'];

// 1. Khai báo Schema Validation bằng Zod - nới lỏng để tương thích dữ liệu cũ
const schema = z.object({
  id: z.number().optional(),
  hoTen: z.string().min(1, 'Họ tên không được để trống').max(150, 'Họ tên quá dài'),
  soDienThoai: z.string().optional().or(z.literal('')),
  loaiPhuongTien: z.string().optional().or(z.literal('')),
  bienSoXe: z.string().optional().or(z.literal('')),  // Không bắt buộc
  dangSanSang: z.boolean().default(true),
});

type TaiXeFormValues = z.infer<typeof schema>;

const emptyForm: TaiXeFormValues = {
  hoTen: '',
  soDienThoai: '',
  loaiPhuongTien: '',
  bienSoXe: '',
  dangSanSang: true,
};

const TaiXePage = () => {
  const [data, setData] = useState<any[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(false);
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState({ hoTen: '', soDienThoai: '' });
  const [showModal, setShowModal] = useState(false);
  const [isEdit, setIsEdit] = useState(false);

  // 2. Tích hợp React Hook Form
  const { register, handleSubmit, reset, watch, formState: { errors, isSubmitting } } = useForm<TaiXeFormValues>({
    resolver: zodResolver(schema) as any,
    defaultValues: emptyForm,
  });

  const dangSanSang = watch('dangSanSang');

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const res = await taiXeApi.search(page, 10,
        search.hoTen || undefined, search.soDienThoai || undefined);
      setData(res.data.data || []);
      setTotal(res.data.totalItems || 0);
    } catch { 
      toast.error('Lỗi kết nối khi tải dữ liệu tài xế!');
      setData([]); 
    }
    finally { setLoading(false); }
  }, [page, search]);

  useEffect(() => { fetchData(); }, [fetchData]);

  const openCreate = () => { 
    reset(emptyForm); 
    setIsEdit(false); 
    setShowModal(true); 
  };
  
  const openEdit = (item: any) => { 
    reset({
      id: item.id,
      hoTen: item.hoTen || '',
      soDienThoai: item.soDienThoai || '',
      loaiPhuongTien: item.loaiPhuongTien || '',
      bienSoXe: item.bienSoXe || '',
      dangSanSang: item.dangSanSang,
    });
    setIsEdit(true); 
    setShowModal(true); 
  };

  // 3. Xử lý Submition gọi API .NET
  const onSubmit = async (values: TaiXeFormValues) => {
    try {
      if (isEdit) {
        await taiXeApi.update(values);
        toast.success(`Cập nhật thành công tài xế ${values.hoTen}!`);
      } else {
        await taiXeApi.create(values);
        toast.success(`Thêm mới tài xế ${values.hoTen} thành công!`);
      }
      setShowModal(false); 
      fetchData();
    } catch (err: any) { 
      toast.error(err?.response?.data?.message || 'Có lỗi xảy ra khi lưu trữ thông tin!');
    }
  };

  const handleDelete = async (item: any) => {
    if (!window.confirm(`Xác nhận xóa tài xế "${item.hoTen}" khỏi danh sách?`)) return;
    try {
      // Kiểm tra tài xế có đơn hàng đang hoạt động không
      const res = await donVanChuyenApi.search(1, 100);
      const allOrders: any[] = res.data?.data || res.data || [];
      const activeOrders = allOrders.filter(
        (o: any) => Number(o.idTaiXe) === Number(item.id) &&
        ['CHO_LAY_HANG', 'DANG_GIAO', 'DA_LAY_HANG'].includes(o.trangThai)
      );

      if (activeOrders.length > 0) {
        toast.error(`Không thể xóa! Tài xế "${item.hoTen}" đang có ${activeOrders.length} đơn hàng chưa hoàn thành.`);
        return;
      }

      // Thử xóa
      await taiXeApi.delete(item.id);
      toast.success(`Đã xóa tài xế "${item.hoTen}" thành công!`);
      fetchData();
    } catch (err: any) {
      const msg = err?.response?.data?.message || '';
      if (msg.includes('FK') || msg.includes('REFERENCE') || err?.response?.status === 500) {
        toast.error(`Không thể xóa! Tài xế "${item.hoTen}" có liên kết với dữ liệu đơn hàng cũ. Hãy xóa/chuyển các đơn hàng đã hoàn thành trước.`);
      } else {
        toast.error('Xóa thất bại: ' + (msg || 'Lỗi không xác định'));
      }
    }
  };

  const totalPages = Math.ceil(total / 10);
  const sanSangCount = data.filter(d => d.dangSanSang).length;

  return (
    <div>
      <div className="page-header">
        <div className="page-header-inner">
          <div>
            <div className="page-breadcrumb">Trang chủ / <span>Tài xế</span></div>
            <h1><Car style={{ display: 'inline', verticalAlign: 'middle', marginRight: 8, color: 'var(--primary)' }} size={28}/> Quản lý tài xế</h1>
            <p>Quản lý thông tin và trạng thái sẵn sàng của tài xế</p>
          </div>
          <div style={{ display: 'flex', gap: 10, alignItems: 'flex-end' }}>
            <div style={{
              display: 'flex', gap: 12, marginRight: 4,
              fontSize: 13, color: 'var(--text-secondary)',
              background: 'var(--card-bg)', border: '1px solid var(--card-border)',
              borderRadius: 'var(--radius-sm)', padding: '8px 14px',
              alignItems: 'center'
            }}>
              <span>🟢 <strong style={{ color: '#34d399' }}>{sanSangCount}</strong> sẵn sàng</span>
              <span style={{ color: 'var(--card-border2)' }}>|</span>
              <span>🔴 <strong style={{ color: '#f87171' }}>{data.length - sanSangCount}</strong> đang bận</span>
            </div>
            <button className="btn btn-primary" style={{ display: 'flex', alignItems: 'center', gap: 6 }} onClick={openCreate}>
              <Plus size={18} /> Thêm tài xế
            </button>
          </div>
        </div>
      </div>

      <div className="page-content">
        <div className="table-container">
          <div className="table-header">
            <span className="table-title">
              Danh sách tài xế
              <span className="table-title-count">{total} người</span>
            </span>
            <div className="table-actions">
              <div className="search-input-wrap">
                <span className="icon"><Search size={16} /></span>
                <input
                  className="search-input"
                  placeholder="Tìm theo tên..."
                  value={search.hoTen}
                  onChange={e => { setSearch(s => ({ ...s, hoTen: e.target.value })); setPage(1); }}
                />
              </div>
              <div className="search-input-wrap">
                <span className="icon"><Phone size={16} /></span>
                <input
                  className="search-input"
                  placeholder="Tìm SĐT..."
                  value={search.soDienThoai}
                  onChange={e => { setSearch(s => ({ ...s, soDienThoai: e.target.value })); setPage(1); }}
                />
              </div>
              <button className="btn btn-secondary btn-icon" title="Tải lại" onClick={fetchData}>
                <RefreshCw size={16} />
              </button>
            </div>
          </div>

          {loading ? (
            <div className="loading-wrap"><Loader2 className="spinner" size={24} style={{ animation: 'spin 1s linear infinite' }}/> Đang tải dữ liệu...</div>
          ) : data.length === 0 ? (
            <div className="empty-state">
              <span className="icon"><User size={48} color="var(--text-muted)" /></span>
              <h3>Chưa có tài xế nào</h3>
              <p>Nhấn "+ Thêm tài xế" để bắt đầu thiết lập đội ngũ của bạn</p>
            </div>
          ) : (
            <table>
              <thead>
                <tr>
                  <th>#</th>
                  <th>Họ và tên</th>
                  <th>Số điện thoại</th>
                  <th>Loại phương tiện</th>
                  <th>Biển số xe</th>
                  <th>Trạng thái</th>
                  <th style={{ textAlign: 'right' }}>Thao tác</th>
                </tr>
              </thead>
              <tbody>
                {data.map((item: any) => (
                  <tr key={item.id}>
                    <td><span style={{ color: 'var(--text-muted)', fontWeight: 600, fontSize: 13 }}>#{item.id}</span></td>
                    <td>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                        <div className="avatar" style={{ width: 36, height: 36, fontSize: 13, borderRadius: '50%', flexShrink: 0 }}>
                          {item.hoTen?.[0]?.toUpperCase()}
                        </div>
                        <div>
                          <div className="cell-bold">{item.hoTen}</div>
                          <div className="cell-muted">{item.Email || 'Chưa cập nhật email'}</div>
                        </div>
                      </div>
                    </td>
                    <td>
                      {item.soDienThoai
                        ? <span style={{ color: 'var(--secondary)', display: 'flex', alignItems: 'center', gap: 6 }}><Phone size={12}/>{item.soDienThoai}</span>
                        : <span style={{ color: 'var(--text-muted)' }}>—</span>}
                    </td>
                    <td>
                      {item.loaiPhuongTien
                        ? <span className="badge badge-default">{item.loaiPhuongTien}</span>
                        : <span style={{ color: 'var(--text-muted)' }}>—</span>}
                    </td>
                    <td><span className="cell-primary cell-mono">{item.bienSoXe || '—'}</span></td>
                    <td>
                      {item.dangSanSang
                        ? <span className="badge badge-success">🟢 Sẵn sàng</span>
                        : <span className="badge badge-danger">🔴 Đang bận</span>}
                    </td>
                    <td>
                      <div style={{ display: 'flex', gap: 5, justifyContent: 'flex-end' }}>
                        <button className="btn btn-secondary btn-sm btn-icon" title="Sửa" onClick={() => openEdit(item)}><Edit size={16}/></button>
                        <button className="btn btn-danger btn-sm btn-icon" title="Xóa" onClick={() => handleDelete(item)}><Trash2 size={16}/></button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}

          {totalPages > 1 && (
             <div className="pagination">
               <span className="pagination-info">Trang {page} / {totalPages} — Tổng số {total} tài xế</span>
               <div className="pagination-btns">
                 <button className="page-btn" disabled={page === 1} onClick={() => setPage(1)}>«</button>
                 <button className="page-btn" disabled={page === 1} onClick={() => setPage(p => p - 1)}>‹</button>
                 {Array.from({ length: Math.min(5, totalPages) }, (_, i) => {
                    let startPage = Math.max(1, page - 2);
                    if (startPage + 4 > totalPages) startPage = Math.max(1, totalPages - 4);
                    return startPage + i;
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

      {/* MODAL FORM TẠO/SỬA */}
      {showModal && (
        <div className="modal-overlay" onClick={e => e.target === e.currentTarget && setShowModal(false)}>
          <div className="modal">
            <div className="modal-header">
              <h3>{isEdit ? <span style={{display: 'flex', gap: 8, alignItems: 'center'}}><Edit size={20}/> Cập nhật Tài Xế</span> : <span style={{display: 'flex', gap: 8, alignItems: 'center'}}><User size={20}/> Thêm mới Tài Xế</span>}</h3>
              <button className="modal-close" onClick={() => setShowModal(false)}>×</button>
            </div>
            
            <form onSubmit={handleSubmit(onSubmit as any)}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label">Họ và tên <span className="required">*</span></label>
                  <input className={`form-control ${errors.hoTen ? 'error' : ''}`} placeholder="Nhập họ và tên..." {...register('hoTen')} />
                  {errors.hoTen && <div className="form-error" style={{ color: '#ef4444', fontSize: '13px', marginTop: '4px' }}>{errors.hoTen.message}</div>}
                </div>
                
                <div className="form-row">
                  <div className="form-group">
                    <label className="form-label">Số điện thoại</label>
                    <input className={`form-control ${errors.soDienThoai ? 'error' : ''}`} placeholder="0912345678" {...register('soDienThoai')} />
                    {errors.soDienThoai && <div className="form-error" style={{ color: '#ef4444', fontSize: '13px', marginTop: '4px' }}>{errors.soDienThoai.message}</div>}
                  </div>
                  <div className="form-group">
                    <label className="form-label">Biển số xe <span className="required">*</span></label>
                    <input className={`form-control ${errors.bienSoXe ? 'error' : ''}`} placeholder="51A-12345" {...register('bienSoXe')} />
                    {errors.bienSoXe && <div className="form-error" style={{ color: '#ef4444', fontSize: '13px', marginTop: '4px' }}>{errors.bienSoXe.message}</div>}
                  </div>
                </div>
                
                <div className="form-group">
                  <label className="form-label">Loại phương tiện</label>
                  <select className="form-control" {...register('loaiPhuongTien')}>
                    <option value="">-- Chọn loại xe --</option>
                    {VEHICLE_TYPES.map(v => <option key={v} value={v}>{v}</option>)}
                  </select>
                </div>
                
                <div className="form-group">
                  <label style={{
                    display: 'flex', alignItems: 'center', gap: 10, cursor: 'pointer',
                    padding: '12px 16px', background: 'rgba(52, 211, 153, 0.05)',
                    border: dangSanSang ? '1px solid rgba(52, 211, 153, 0.3)' : '1px solid var(--card-border2)',
                    borderRadius: 'var(--radius-sm)', transition: 'all 0.2s',
                  }}>
                    <input
                      type="checkbox"
                      {...register('dangSanSang')}
                      style={{ width: 18, height: 18, accentColor: '#34d399', flexShrink: 0, cursor: 'pointer' }}
                    />
                    <div>
                      <div className="form-label" style={{ margin: 0 }}>Đang Sẵn Sàng (Sẵn sàng nhận chuyến)</div>
                      <div className="form-hint" style={{ marginTop: 4, color: dangSanSang ? '#34d399' : 'var(--text-muted)' }}>
                        {dangSanSang ? '🟢 Trạng thái MỞ: Tài xế có thể nhận đơn mới.' : '🔴 Trạng thái ĐÓNG: Tài xế đang nghỉ hoặc bận.'}
                      </div>
                    </div>
                  </label>
                </div>
              </div>
              
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setShowModal(false)} disabled={isSubmitting}>Huỷ bỏ</button>
                <button type="submit" className="btn btn-primary" disabled={isSubmitting} style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                  {isSubmitting ? <><Loader2 size={16} style={{ animation: 'spin 1s linear infinite' }}/> Đang xử lý...</> : isEdit ? '💾 Cập nhật Dữ liệu' : '✅ Thêm Tài Xế'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default TaiXePage;
