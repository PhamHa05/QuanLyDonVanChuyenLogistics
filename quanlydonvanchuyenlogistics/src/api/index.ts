import axios from 'axios';
import { API_BASE_URL } from './config';

const axiosInstance = axios.create({
  baseURL: API_BASE_URL,
  headers: { 'Content-Type': 'application/json' },
  withCredentials: true,
});

// Tự động thêm thông tin user vào mỗi request
axiosInstance.interceptors.request.use((config) => {
  const user = localStorage.getItem('currentUser');
  if (user) {
    const parsed = JSON.parse(user);
    config.headers['X-User-Id'] = parsed.maNguoiDung;
  }
  return config;
});

// ===================== NGƯỜI DÙNG =====================
export const nguoiDungApi = {
  login: (tenDangNhap: string, matKhau: string) =>
    axiosInstance.post('/NguoiDung/login', { tenDangNhap, matKhau }),
  getAll: (hoTen?: string, tenDangNhap?: string) =>
    axiosInstance.get('/NguoiDung', { params: { hoTen, tenDangNhap } }),
  getById: (id: number) => axiosInstance.get(`/NguoiDung/get-by-id/${id}`),
  create: (data: any) => axiosInstance.post('/NguoiDung/create', data),
  update: (data: any) => axiosInstance.put('/NguoiDung/update', data),
  delete: (id: number) => axiosInstance.delete(`/NguoiDung/delete/${id}`),
  updatePassword: (id: number, matKhauMoi: string) =>
    axiosInstance.put(`/NguoiDung/update-password/${id}`, { matKhauMoi }),
  updateStatus: (id: number, trangThai: string) =>
    axiosInstance.put(`/NguoiDung/update-status/${id}`, { trangThai }),
};

// ===================== TÀI XẾ =====================
export const taiXeApi = {
  search: (pageIndex: number, pageSize: number, hoTen?: string, soDienThoai?: string) =>
    axiosInstance.post('/TaiXe/search', { pageIndex, pageSize, hoTen: hoTen || "", soDienThoai: soDienThoai || "" }),
  getById: (id: number) => axiosInstance.get(`/TaiXe/get-by-id/${id}`),
  create: (data: any) => axiosInstance.post('/TaiXe/create', data),
  update: (data: any) => axiosInstance.put('/TaiXe/update', data),
  delete: (id: number) => axiosInstance.delete(`/TaiXe/delete/${id}`),
  getDashboardStats: (id: number) => axiosInstance.get(`/TaiXe/dashboard-stats/${id}`),
};

// ===================== ĐƠN VẬN CHUYỂN =====================
export const donVanChuyenApi = {
  getAll: () => axiosInstance.get('/DonVanChuyen'),
  getById: (id: number) => axiosInstance.get(`/DonVanChuyen/get-by-id/${id}`),
  getByTaiXe: (idTaiXe: number) => axiosInstance.get(`/DonVanChuyen/by-tai-xe/${idTaiXe}`),
  search: (pageIndex: number, pageSize: number, maVanDon?: string, trangThai?: string) =>
    axiosInstance.post('/DonVanChuyen/search', { pageIndex, pageSize, maVanDon: maVanDon || "", trangThai: trangThai || "" }),
  create: (data: any) => axiosInstance.post('/DonVanChuyen/create', data),
  update: (data: any) => axiosInstance.put('/DonVanChuyen/update', data),
  delete: (id: number) => axiosInstance.delete(`/DonVanChuyen/delete/${id}`),
};

// ===================== TUYẾN ĐƯỜNG =====================
export const tuyenDuongApi = {
  search: (pageIndex: number, pageSize: number, maTuyen?: string, idTaiXe?: number) =>
    axiosInstance.post('/TuyenDuong/search', { pageIndex, pageSize, maTuyen: maTuyen || "", idTaiXe: idTaiXe || 0 }),
  getById: (id: number) => axiosInstance.get(`/TuyenDuong/get-by-id/${id}`),
  create: (data: any) => axiosInstance.post('/TuyenDuong/create', data),
  update: (data: any) => axiosInstance.put('/TuyenDuong/update', data),
  delete: (id: number) => axiosInstance.delete(`/TuyenDuong/delete/${id}`),
};

// ===================== ĐIỂM GIAO HÀNG =====================
export const diemGiaoHangApi = {
  getByTuyenDuong: (id: number) => axiosInstance.get(`/DiemGiaoHang/by-tuyen-duong/${id}`),
  create: (data: any) => axiosInstance.post('/DiemGiaoHang/create', data),
  update: (data: any) => axiosInstance.put('/DiemGiaoHang/update', data),
  delete: (id: number) => axiosInstance.delete(`/DiemGiaoHang/delete/${id}`),
};

// ===================== SỰ KIỆN TRẠNG THÁI =====================
export const suKienTrangThaiApi = {
  getHistory: (idDonVanChuyen: number) =>
    axiosInstance.get(`/SuKienTrangThai/history/${idDonVanChuyen}`),
  create: (data: any) => axiosInstance.post('/SuKienTrangThai/create', data),
};

// ===================== GIAO DỊCH COD =====================
export const giaoDichCODApi = {
  getAll: () => axiosInstance.get('/GiaoDichCOD'),
  getByDon: (idDon: number) => axiosInstance.get(`/GiaoDichCOD/by-don/${idDon}`),
  create: (data: any) => axiosInstance.post('/GiaoDichCOD/create', data),
  update: (data: any) => axiosInstance.put('/GiaoDichCOD/update', data),
};
