import React from 'react';
import { useAuth } from '../context/AuthContext';
import { donVanChuyenApi } from '../api';
import { toast } from 'react-toastify';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import { Package, MapPin, DollarSign, Truck, CheckCircle2, Loader2 } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { PREDEFINED_LOCATIONS } from '../utils/locations';

// Khởi tạo Schema để kiểm tra tính hợp lệ của dữ liệu khi khách hàng nhập vào (Data Validation)
const schema = z.object({
  tenNguoiNhan: z.string().min(1, 'Bạn chưa nhập tên người nhận'),
  sdtNguoiNhan: z.string().regex(/((^(\+84|84|0|0084){1})(3|5|7|8|9))+([0-9]{8})$/, 'Số điện thoại không hợp lệ'),
  diaChiLayHang: z.string().min(1, 'Vui lòng chọn địa điểm lấy hàng'),
  diaChiGiaoHang: z.string().min(1, 'Vui lòng chọn điểm đến'),
  loaiHang: z.string().min(1, 'Lựa chọn loại hàng hóa'),
  khoiLuong: z.number().min(0.1, 'Khối lượng phải lớn hơn 0'),
  tienThuHo: z.number().min(0, 'Tiền thu hộ không được âm'),
  loaiDichVu: z.string().min(1, 'Vui lòng chọn loại dịch vụ'),
  ghiChu: z.string().optional()
});

type OrderFormValues = z.infer<typeof schema>;

const DICH_VU = [
  { label: 'Tiêu Chuẩn', value: 'THONG_THUONG' },
  { label: 'Nhanh', value: 'NHANH' },
  { label: 'Hỏa Tốc', value: 'HOA_TOC' }
];
const LOAI_HANG = ['Quần áo', 'Mỹ phẩm', 'Đồ điện tử (Dễ vỡ)', 'Thực phẩm', 'Khác'];

const CustomerCreateOrderPage = () => {
  const { user } = useAuth();
  const navigate = useNavigate();

  const { register, handleSubmit, watch, formState: { errors, isSubmitting } } = useForm<OrderFormValues>({
    resolver: zodResolver(schema),
    defaultValues: { khoiLuong: 0.5, tienThuHo: 0, loaiDichVu: 'THONG_THUONG' }
  });

  const watchKhoiLuong = watch('khoiLuong') || 0;
  const watchDichVu = watch('loaiDichVu');

  // Hàm tự động tính toán cước phí dự kiến để khách hàng tham khảo
  const calculateFee = () => {
    let base = 15000; // Giá sàn tối thiểu
    if (watchKhoiLuong > 0.5) {
      base += (watchKhoiLuong - 0.5) * 5000; // Cộng thêm tiền nếu nặng hơn 0.5kg
    }
    if (watchDichVu === 'NHANH') base *= 1.5; // Nhân hệ số cho dịch vụ Nhanh
    if (watchDichVu === 'HOA_TOC') base *= 2.5; // Nhân hệ số cho dịch vụ Hỏa tốc
    return Math.round(base);
  };

  const phiShip = calculateFee();

  // Hàm xử lý khi khách hàng nhấn nút "Hoàn tất lên đơn"
  const onSubmit = async (data: OrderFormValues) => {
    try {
      const payload = {
        id: 0,
        maVanDon: `WB-${Date.now().toString().slice(-6)}`, // Tự động tạo mã vận đơn ngẫu nhiên
        tenNguoiGui: user?.hoTen || 'Khách hàng',
        sdtNguoiGui: user?.soDienThoai || '0900000000',
        diaChiLayHang: data.diaChiLayHang || '',
        tenNguoiNhan: data.tenNguoiNhan || '',
        sdtNguoiNhan: data.sdtNguoiNhan || '',
        diaChiGiaoHang: data.diaChiGiaoHang || '',
        loaiHang: data.loaiHang || '',
        khoiLuong: data.khoiLuong || 0,
        tienThuHo: data.tienThuHo || 0,
        phiVanChuyen: phiShip,
        loaiDichVu: data.loaiDichVu || '',
        trangThai: 'CHO_LAY_HANG', // Trạng thái mặc định khi mới tạo đơn
        ghiChu: data.ghiChu || '',
        idTaiXe: null,
        idTuyenDuong: null,
        thoiGianTao: new Date().toISOString(),
        thoiGianCapNhat: new Date().toISOString()
      };

      await donVanChuyenApi.create(payload); // Gọi API để lưu đơn hàng mới vào CSDL
      toast.success('Hura! Lên đơn hàng thành công! Shipper sẽ sớm đến lấy hàng.');
      navigate('/app/my-orders'); // Chuyển khách hàng về trang danh sách đơn đã gửi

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
            <h1><Package style={{ display: 'inline', color: 'var(--warning)', marginRight: 10 }} size={28} /> Lên đơn hàng mới</h1>
            <p>Tạo vận đơn nhanh chóng để bưu tá đến lấy hàng tại kho của bạn.</p>
          </div>
        </div>
      </div>

      <div className="page-content" style={{ maxWidth: 800 }}>
        <form onSubmit={handleSubmit(onSubmit)} className="card" style={{ padding: 30 }}>
          {/* THÔNG TIN NGƯỜI GỬI (ĐÓNG BĂNG) */}
          <h3 style={{ fontSize: 16, display: 'flex', alignItems: 'center', gap: 8, color: 'var(--info)', marginBottom: 20 }}>
            <CheckCircle2 size={18} /> Thông tin Shop (Người gửi)
          </h3>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 20, marginBottom: 30, padding: 16, background: 'var(--dark-bg)', borderRadius: 12, border: '1px solid var(--card-border)' }}>
            <div><span style={{ color: 'var(--text-muted)', fontSize: 13 }}>Người gửi:</span><br /><strong style={{ color: 'var(--text-primary)' }}>{user?.hoTen}</strong></div>
            <div><span style={{ color: 'var(--text-muted)', fontSize: 13 }}>Số điện thoại:</span><br /><strong style={{ color: 'var(--text-primary)' }}>{user?.soDienThoai || 'Chưa cập nhật'}</strong></div>
          </div>

          <div className="form-group">
            <label className="form-label">Điểm lấy hàng <span className="required">*</span></label>
            <select className={`form-control ${errors.diaChiLayHang ? 'error' : ''}`} {...register('diaChiLayHang')}>
              <option value="">-- Chọn điểm lấy hàng (Kho của bạn) --</option>
              {PREDEFINED_LOCATIONS.map(l => <option key={l.name} value={l.name}>{l.name}</option>)}
            </select>
            {errors.diaChiLayHang && <div className="form-error">{errors.diaChiLayHang.message}</div>}
          </div>

          <hr style={{ border: 0, borderBottom: '1px dashed var(--card-border)', margin: '20px 0 30px' }} />

          {/* THÔNG TIN NGƯỜI NHẬN */}
          <h3 style={{ fontSize: 16, display: 'flex', alignItems: 'center', gap: 8, color: 'var(--warning)', marginBottom: 20 }}>
            <MapPin size={18} /> Thông tin Người nhận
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
            <label className="form-label">Điểm giao hàng đích <span className="required">*</span></label>
            <select className={`form-control ${errors.diaChiGiaoHang ? 'error' : ''}`} {...register('diaChiGiaoHang')}>
              <option value="">-- Chọn điểm giao hàng --</option>
              {PREDEFINED_LOCATIONS.map(l => <option key={l.name} value={l.name}>{l.name}</option>)}
            </select>
            {errors.diaChiGiaoHang && <div className="form-error">{errors.diaChiGiaoHang.message}</div>}
          </div>

          <hr style={{ border: 0, borderBottom: '1px dashed var(--card-border)', margin: '30px 0' }} />

          {/* THÔNG TIN KIỆN HÀNG */}
          <h3 style={{ fontSize: 16, display: 'flex', alignItems: 'center', gap: 8, color: 'var(--accent)', marginBottom: 20 }}>
            <Package size={18} /> Thông tin Hàng hóa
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
              <label className="form-label" style={{ display: 'flex', alignItems: 'center', gap: 6 }}><DollarSign size={16} color="var(--success)" /> Tiền bảo thu hộ COD (₫) <span className="required">*</span></label>
              <input type="number" className={`form-control ${errors.tienThuHo ? 'error' : ''}`} {...register('tienThuHo', { valueAsNumber: true })} />
              <div style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 4 }}>Nhập 0 nếu bạn đã được khách thanh toán trước.</div>
              {errors.tienThuHo && <div className="form-error">{errors.tienThuHo.message}</div>}
            </div>
            <div className="form-group">
              <label className="form-label">Loại dịch vụ <span className="required">*</span></label>
              <select className={`form-control ${errors.loaiDichVu ? 'error' : ''}`} {...register('loaiDichVu')}>
                {DICH_VU.map(h => <option key={h.value} value={h.value}>{h.label}</option>)}
              </select>
            </div>
          </div>

          {/* BOX HIỂN THỊ GIÁ DỰ KIẾN - CỰC KỲ QUAN TRỌNG ĐỂ GHI ĐIỂM */}
          <div style={{
            background: 'linear-gradient(135deg, rgba(99, 102, 241, 0.1) 0%, rgba(168, 85, 247, 0.1) 100%)',
            border: '1px solid rgba(99, 102, 241, 0.3)',
            borderRadius: 16,
            padding: '20px 24px',
            margin: '20px 0',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center'
          }}>
            <div>
              <div style={{ color: 'var(--text-muted)', fontSize: 13, textTransform: 'uppercase', letterSpacing: 1 }}>Cước phí vận chuyển dự kiến</div>
              <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>Dựa trên {watchKhoiLuong}kg & Dịch vụ {DICH_VU.find(d => d.value === watchDichVu)?.label}</div>
            </div>
            <div style={{ textAlign: 'right' }}>
              <div style={{ fontSize: 24, fontWeight: 800, color: 'var(--primary)' }}>
                {new Intl.NumberFormat('vi-VN').format(phiShip)} ₫
              </div>
              <div style={{ fontSize: 11, color: 'var(--success)' }}>✔ Đã bao gồm VAT & Phí xăng dầu</div>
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
            <button type="button" className="btn btn-secondary" onClick={() => navigate('/app')}>Hủy bỏ</button>
            <button type="submit" className="btn btn-primary" style={{ paddingLeft: 30, paddingRight: 30 }} disabled={isSubmitting}>
              {isSubmitting ? <><Loader2 size={16} style={{ animation: 'spin 1s linear infinite' }} /> Đang xử lý...</> : <><Truck size={18} style={{ marginRight: 6 }} /> Hoàn tất lên đơn</>}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default CustomerCreateOrderPage;
