using BLL.Interfaces;
using DAL.Interfaces;
using Models;
using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;

namespace BLL
{
    public class NguoiDungBusiness : INguoiDungBusiness
    {
        private INguoiDungRepository _res;
        private ITaiXeRepository _taiXeRes;


        public NguoiDungBusiness(INguoiDungRepository res, ITaiXeRepository taiXeRes)
        {
            _res = res;
            _taiXeRes = taiXeRes;
        }

        public NguoiDungModel Login(string tenDangNhap, string matKhau)
        {
            return _res.Login(tenDangNhap, matKhau);
        }

        public bool Create(NguoiDungModel model)
        {
            bool result = _res.Create(model);
            
            // Nếu tạo người dùng thành công và là tài xế, tự động tạo bản ghi bên bảng TaiXe
            if (result && model.VaiTro == "TAI_XE")
            {
                _taiXeRes.Create(new TaiXeModel
                {
                    HoTen = model.HoTen,
                    SoDienThoai = model.SoDienThoai,
                    DangSanSang = true,
                    LoaiPhuongTien = "Xe máy", // Mặc định
                    BienSoXe = "Chưa cập nhật"
                });
            }
            
            return result;
        }

        public bool Update(NguoiDungModel model)
        {
            return _res.Update(model);
        }

        public bool Delete(int id)
        {
            return _res.Delete(id);
        }

        public NguoiDungModel GetDatabyID(int id)
        {
            return _res.GetDatabyID(id);
        }

        public List<NguoiDungModel> GetAll(string hoTen, string tenDangNhap)
        {
            return _res.GetAll(hoTen, tenDangNhap);
        }

        public bool UpdatePassword(int maNguoiDung, string matKhauMoi)
        {
            return _res.UpdatePassword(maNguoiDung, matKhauMoi);
        }

        public bool UpdateStatus(int maNguoiDung, string trangThai)
        {
            return _res.UpdateStatus(maNguoiDung, trangThai);
        }
    }
}
