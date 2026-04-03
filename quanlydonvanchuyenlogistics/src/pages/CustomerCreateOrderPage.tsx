import React from 'react';
import { useAuth } from '../context/AuthContext';
import { donVanChuyenApi } from '../api';
import { toast } from 'react-toastify';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import { Package, MapPin, DollarSign, Truck, CheckCircle2, Loader2 } from 'lucide-react';
import { useNavigate } from 'react-router-dom';

const schema = z.object({
  tenNguoiNhan: z.string().min(1, 'Bạn chưa nhập tên người nhận'),
  sdtNguoiNhan: z.string().regex(/((^(\+84|84|0|0084){1})(3|5|7|8|9))+([0-9]{8})$/, 'Số điện thoại không hợp lệ'),
  diaChiGiaoHang: z.string().min(5, 'Hãy nhập địa chỉ chi tiết để shipper dễ giao'),
  loaiHang: z.string().min(1, 'Lựa chọn loại hàng hóa'),
  khoiLuong: z.number().min(0.1, 'Khối lượng phải lớn hơn 0'),
  tienThuHo: z.number().min(0, 'Tiền thu hộ không được âm'),
  loaiDichVu: z.string().min(1, 'Vui lòng chọn loại dịch vụ'),
  ghiChu: z.string().optional()
});

type OrderFormValues = z.infer<typeof schema>;

const DICH_VU = ['Tiêu Chuẩn', 'Nhanh', 'Hỏa Tốc'];
const LOAI_HANG = ['Quần áo', 'Mỹ phẩm', 'Đồ điện tử (Dễ vỡ)', 'Thực phẩm', 'Khác'];

const CustomerCreateOrderPage = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  
  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm<OrderFormValues>({
    resolver: zodResolver(schema),
    defaultValues: { khoiLuong: 0.5, tienThuHo: 0 }
  });

  const onSubmit = async (data: OrderFormValues) => {
    try {
      // Tự động gán thông tin người gửi là tài khoản đang đăng nhập
      const payload = {
        ...data,
        maVanDon: `WB-${Date.now().toString().slice(-6)}`,
        tenNguoiGui: user?.hoTen,
        sdtNguoiGui: user?.soDienThoai,
        // Có thể bổ sung Address field cho User nếu database mở rộng, tạm lấy null hoặc giả định
        diaChiLayHang: user?.diaChi || 'Địa chỉ kho của Shop', 
        trangThai: 'CHO_LAY_HANG',
        thoiGianTao: new Date().toISOString()
      };

      await donVanChuyenApi.create(payload);
      toast.success('Hura! Lên đơn hàng thành công! Shipper sẽ sớm đến lấy hàng.');
      navigate('/admin/my-orders');
      
    } catch (err) {
      toast.error('Có lỗi xảy ra khi lên đơn. Vui lòng thử lại!');
      console.error(err);
    }
  };

  return (
    <div>
      <div className="page-header">
        <div className="page-header-inner">
          <div>
            <div className="page-breadcrumb">Shop / <span>Tạo đơn gửi</span></div>
            <h1><Package style={{ display: 'inline', color: '#fbbf24', marginRight: 10 }} size={28}/> Lên đơn hàng mới</h1>
            <p>Tạo vận đơn nhanh chóng để bưu tá đến lấy hàng tại kho của bạn.</p>
          </div>
        </div>
      </div>

      <div className="page-content" style={{ maxWidth: 800 }}>
        <form onSubmit={handleSubmit(onSubmit)} className="card" style={{ padding: 30 }}>
            {/* THÔNG TIN NGƯỜI GỬI (ĐÓNG BĂNG) */}
            <h3 style={{ fontSize: 16, display: 'flex', alignItems: 'center', gap: 8, color: '#38bdf8', marginBottom: 20 }}>
              <CheckCircle2 size={18}/> Thông tin Shop (Người gửi)
            </h3>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 20, marginBottom: 30, padding: 16, background: 'rgba(15, 23, 42, 0.3)', borderRadius: 12, border: '1px solid #334155' }}>
               <div><span style={{color: 'var(--text-muted)', fontSize: 13}}>Người gửi:</span><br/><strong style={{color: '#fff'}}>{user?.hoTen}</strong></div>
               <div><span style={{color: 'var(--text-muted)', fontSize: 13}}>Số điện thoại:</span><br/><strong style={{color: '#fff'}}>{user?.soDienThoai || 'Chưa cập nhật'}</strong></div>
            </div>

            <hr style={{ border: 0, borderBottom: '1px dashed #334155', margin: '20px 0 30px' }} />

            {/* THÔNG TIN NGƯỜI NHẬN */}
            <h3 style={{ fontSize: 16, display: 'flex', alignItems: 'center', gap: 8, color: '#fbbf24', marginBottom: 20 }}>
              <MapPin size={18}/> Thông tin Người nhận
            </h3>
            
            <div className="form-row">
              <div className="form-group">
                <label className="form-label">Tên người nhận <span className="required">*</span></label>
                <input className={`form-control ${errors.tenNguoiNhan ? 'error' : ''}`} placeholder="Nhập tên khách hàng..." {...register('tenNguoiNhan')} />
                {errors.tenNguoiNhan && <div className="form-error">{errors.tenNguoiNhan.message}</div>}
              </div>
              <div className="form-group">
                <label className="form-label">Số điện thoại <span className="required">*</span></label>
                <input className={`form-control ${errors.sdtNguoiNhan ? 'error' : ''}`} placeholder="091xxx..." {...register('sdtNguoiNhan')} />
                {errors.sdtNguoiNhan && <div className="form-error">{errors.sdtNguoiNhan.message}</div>}
              </div>
            </div>

            <div className="form-group">
              <label className="form-label">Địa chỉ giao hàng <span className="required">*</span></label>
              <input className={`form-control ${errors.diaChiGiaoHang ? 'error' : ''}`} placeholder="Số nhà, Tên đường, Phường/Xã, Quận/Huyện, Tỉnh/Thành..." {...register('diaChiGiaoHang')} />
              {errors.diaChiGiaoHang && <div className="form-error">{errors.diaChiGiaoHang.message}</div>}
            </div>

            <hr style={{ border: 0, borderBottom: '1px dashed #334155', margin: '30px 0' }} />

            {/* THÔNG TIN KIỆN HÀNG */}
            <h3 style={{ fontSize: 16, display: 'flex', alignItems: 'center', gap: 8, color: '#c084fc', marginBottom: 20 }}>
              <Package size={18}/> Thông tin Hàng hóa
            </h3>

            <div className="form-row">
              <div className="form-group">
                <label className="form-label">Loại hàng <span className="required">*</span></label>
                <select className={`form-control ${errors.loaiHang ? 'error' : ''}`} {...register('loaiHang')}>
                  <option value="">-- Chọn tính chất hàng --</option>
                  {LOAI_HANG.map(h => <option key={h} value={h}>{h}</option>)}
                </select>
                {errors.loaiHang && <div className="form-error">{errors.loaiHang.message}</div>}
              </div>
              <div className="form-group">
                <label className="form-label">Khối lượng ước tính (KG) <span className="required">*</span></label>
                <input type="number" step="0.1" className={`form-control ${errors.khoiLuong ? 'error' : ''}`} {...register('khoiLuong', { valueAsNumber: true })} />
                {errors.khoiLuong && <div className="form-error">{errors.khoiLuong.message}</div>}
              </div>
            </div>

            <div className="form-row">
              <div className="form-group">
                <label className="form-label" style={{display: 'flex', alignItems: 'center', gap: 6}}><DollarSign size={16} color="#34d399"/> Tiền bảo thu hộ COD (₫) <span className="required">*</span></label>
                <input type="number" className={`form-control ${errors.tienThuHo ? 'error' : ''}`} {...register('tienThuHo', { valueAsNumber: true })} />
                <div style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 4 }}>Nhập 0 nếu bạn đã được khách thanh toán trước.</div>
                {errors.tienThuHo && <div className="form-error">{errors.tienThuHo.message}</div>}
              </div>
              <div className="form-group">
                <label className="form-label">Loại dịch vụ <span className="required">*</span></label>
                <select className={`form-control ${errors.loaiDichVu ? 'error' : ''}`} {...register('loaiDichVu')}>
                  {DICH_VU.map(h => <option key={h} value={h}>{h}</option>)}
                </select>
              </div>
            </div>

            <div className="form-group">
              <label className="form-label">Ghi chú cho bưu tá (Tùy chọn)</label>
              <textarea 
                className="form-control" 
                placeholder="VD: Gọi trước khi giao, hàng dễ vỡ xin nhẹ tay..." 
                rows={3} 
                style={{ resize: 'vertical' }}
                {...register('ghiChu')}
              />
            </div>

            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 12, marginTop: 40 }}>
               <button type="button" className="btn btn-secondary" onClick={() => navigate('/admin')}>Hủy bỏ</button>
               <button type="submit" className="btn btn-primary" style={{ paddingLeft: 30, paddingRight: 30 }} disabled={isSubmitting}>
                 {isSubmitting ? <><Loader2 size={16} style={{ animation: 'spin 1s linear infinite' }}/> Đang xử lý...</> : <><Truck size={18} style={{marginRight: 6}}/> Hoàn tất lên đơn</>}
               </button>
            </div>
        </form>
      </div>
    </div>
  );
};

export default CustomerCreateOrderPage;
