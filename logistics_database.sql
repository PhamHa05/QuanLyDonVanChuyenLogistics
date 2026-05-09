-- ============================================================
-- HỆ THỐNG QUẢN LÝ ĐƠN VẬN CHUYỂN LOGISTICS
-- DBMS: Microsoft SQL Server (T-SQL)
-- Tác giả: Nhóm BTL - Công nghệ Web và ứng dụng
-- Phiên bản: 2.0 - Đồng bộ hoàn toàn với Backend C# (Models + DAL)
-- ============================================================

IF NOT EXISTS (SELECT * FROM sys.databases WHERE name = 'LogisticsDB')
BEGIN
    CREATE DATABASE LogisticsDB;
END;
GO

USE LogisticsDB;
GO

-- ============================================================
-- BẢNG 1: NguoiDung
-- Tương ứng: NguoiDungModel.cs | NguoiDungRepository.cs
-- Vai trò: Admin, Dispatcher (Điều phối), Driver (Tài xế), Customer (Khách hàng)
-- ============================================================
IF NOT EXISTS (SELECT * FROM sysobjects WHERE name='NguoiDung' AND xtype='U')
BEGIN
    CREATE TABLE NguoiDung (
        MaNguoiDung  INT           IDENTITY(1,1) PRIMARY KEY,
        HoTen        NVARCHAR(150) NOT NULL,
        TenDangNhap  NVARCHAR(100) NOT NULL UNIQUE,
        MatKhau      NVARCHAR(255) NOT NULL,
        VaiTro       NVARCHAR(50)  NOT NULL,   -- 'Admin' | 'Dispatcher' | 'Driver' | 'Customer'
        Email        NVARCHAR(150) NULL UNIQUE,
        SoDienThoai  NVARCHAR(20)  NULL,
        DiaChi       NVARCHAR(255) NULL,
        TrangThai    NVARCHAR(50)  NOT NULL DEFAULT 'HOAT_DONG', -- 'HOAT_DONG' | 'NGUNG_HOAT_DONG'
        NgayTao      DATETIME      NOT NULL DEFAULT GETDATE()
    );
END;
GO

-- ============================================================
-- BẢNG 2: TaiXe
-- Tương ứng: TaiXeModel.cs | TaiXeRepository.cs
-- Ghi chú: Bảng độc lập (không FK vào NguoiDung để đơn giản hoá)
-- ============================================================
IF NOT EXISTS (SELECT * FROM sysobjects WHERE name='TaiXe' AND xtype='U')
BEGIN
    CREATE TABLE TaiXe (
        Id               BIGINT        IDENTITY(1,1) PRIMARY KEY,
        HoTen            NVARCHAR(150) NOT NULL,
        SoDienThoai      NVARCHAR(20)  NULL,
        LoaiPhuongTien   NVARCHAR(100) NULL,   -- VD: 'Xe máy', 'Xe tải 1 tấn'
        BienSoXe         NVARCHAR(50)  NULL,
        DangSanSang      BIT           NOT NULL DEFAULT 1  -- 1 = Sẵn sàng, 0 = Đang bận
    );
END;
GO

-- ============================================================
-- BẢNG 3: TuyenDuong
-- Tương ứng: TuyenDuongModel.cs | TuyenDuongRepository.cs
-- ============================================================
IF NOT EXISTS (SELECT * FROM sysobjects WHERE name='TuyenDuong' AND xtype='U')
BEGIN
    CREATE TABLE TuyenDuong (
        Id              BIGINT        IDENTITY(1,1) PRIMARY KEY,
        MaTuyen         NVARCHAR(100) NULL,          -- Mã tuyến đường (VD: 'TUYEN-001')
        IdTaiXe         BIGINT        NOT NULL,       -- FK trỏ đến TaiXe.Id
        NgayGiaoHang    DATE          NOT NULL,       -- Ngày chạy tuyến
        TrangThai       NVARCHAR(50)  NULL,           -- 'CHO_XAC_NHAN' | 'DANG_THUC_HIEN' | 'HOAN_THANH'
        TongSoDon       INT           NULL,           -- Tổng số đơn trên tuyến
        SoDonHoanThanh  INT           NOT NULL DEFAULT 0,

        CONSTRAINT FK_TuyenDuong_TaiXe FOREIGN KEY (IdTaiXe) REFERENCES TaiXe(Id)
    );
END;
GO

-- ============================================================
-- BẢNG 4: DonVanChuyen
-- Tương ứng: DonVanChuyenModel.cs | DonVanChuyenRepository.cs
-- ============================================================
IF NOT EXISTS (SELECT * FROM sysobjects WHERE name='DonVanChuyen' AND xtype='U')
BEGIN
    CREATE TABLE DonVanChuyen (
        Id               BIGINT         IDENTITY(1,1) PRIMARY KEY,
        MaVanDon         NVARCHAR(100)  NULL UNIQUE,  -- Mã vận đơn duy nhất (VD: 'LOGI-20240001')
        TenNguoiGui      NVARCHAR(150)  NULL,
        SdtNguoiGui      NVARCHAR(20)   NULL,
        DiaChiLayHang    NVARCHAR(MAX)  NULL,
        TenNguoiNhan     NVARCHAR(150)  NULL,
        SdtNguoiNhan     NVARCHAR(20)   NULL,
        DiaChiGiaoHang   NVARCHAR(MAX)  NULL,
        LoaiHang         NVARCHAR(100)  NULL,         -- VD: 'Hàng vỡ', 'Điện tử', 'Thực phẩm'
        KhoiLuong        DECIMAL(8,2)   NOT NULL DEFAULT 0,
        TienThuHo        DECIMAL(15,2)  NOT NULL DEFAULT 0, -- Số tiền COD cần thu
        PhiVanChuyen     DECIMAL(15,2)  NOT NULL DEFAULT 0, -- Cước phí vận chuyển (doanh thu của công ty)
        GhiChu           NVARCHAR(MAX)  NULL,               -- Ghi chú hoặc lý do sự cố thất bại
        LoaiDichVu       NVARCHAR(100)  NULL,         -- VD: 'Hỏa tốc', 'Tiêu chuẩn'
        TrangThai        NVARCHAR(50)   NOT NULL DEFAULT 'CHO_LAY_HANG',
                         -- 'CHO_LAY_HANG' | 'DANG_GIAO' | 'HOAN_THANH'
        IdTaiXe          BIGINT         NULL,          -- FK đến TaiXe.Id (có thể chưa assign)
        IdTuyenDuong     BIGINT         NULL,          -- FK đến TuyenDuong.Id (có thể chưa assign)
        ThoiGianTao      DATETIME       NOT NULL DEFAULT GETDATE(),
        ThoiGianCapNhat  DATETIME       NOT NULL DEFAULT GETDATE(),

        CONSTRAINT FK_DonVanChuyen_TaiXe        FOREIGN KEY (IdTaiXe)      REFERENCES TaiXe(Id),
        CONSTRAINT FK_DonVanChuyen_TuyenDuong   FOREIGN KEY (IdTuyenDuong) REFERENCES TuyenDuong(Id)
    );
END;
GO

-- ============================================================
-- BẢNG 5: DiemGiaoHang
-- Tương ứng: DiemGiaoHangModel.cs | DiemGiaoHangRepository.cs
-- Mỗi tuyến đường có nhiều điểm dừng (mỗi điểm = 1 đơn hàng)
-- ============================================================
IF NOT EXISTS (SELECT * FROM sysobjects WHERE name='DiemGiaoHang' AND xtype='U')
BEGIN
    CREATE TABLE DiemGiaoHang (
        Id               BIGINT        IDENTITY(1,1) PRIMARY KEY,
        IdTuyenDuong     BIGINT        NOT NULL,       -- FK đến TuyenDuong.Id
        IdDonVanChuyen   BIGINT        NOT NULL,       -- FK đến DonVanChuyen.Id
        ThuTuDung        INT           NULL,            -- Thứ tự điểm dừng (1, 2, 3...)
        ThoiGianDuKien   TIME          NULL,            -- Giờ dự kiến đến điểm (TIME)
        ThoiGianThucTe   TIME          NULL,            -- Giờ thực tế đến điểm
        TrangThai        NVARCHAR(50)  NULL,            -- 'CHO_XU_LY' | 'DA_GIAO' | 'KHONG_GIAO_DUOC'

        CONSTRAINT FK_DiemGiaoHang_TuyenDuong      FOREIGN KEY (IdTuyenDuong)   REFERENCES TuyenDuong(Id),
        CONSTRAINT FK_DiemGiaoHang_DonVanChuyen    FOREIGN KEY (IdDonVanChuyen) REFERENCES DonVanChuyen(Id)
    );
END;
GO

-- ============================================================
-- BẢNG 6: SuKienTrangThai
-- Tương ứng: SuKienTrangThaiModel.cs | SuKienTrangThaiRepository.cs
-- Lưu lịch sử cập nhật trạng thái đơn hàng (Idempotent tracking)
-- ============================================================
IF NOT EXISTS (SELECT * FROM sysobjects WHERE name='SuKienTrangThai' AND xtype='U')
BEGIN
    CREATE TABLE SuKienTrangThai (
        Id               BIGINT        IDENTITY(1,1) PRIMARY KEY,
        IdDonVanChuyen   BIGINT        NOT NULL,
        TrangThaiCu      NVARCHAR(50)  NULL,           -- Trạng thái trước khi thay đổi
        TrangThaiMoi     NVARCHAR(50)  NULL,           -- Trạng thái sau khi thay đổi
        ThoiGianSuKien   DATETIME      NULL DEFAULT GETDATE(),
        GhiChu           NVARCHAR(MAX) NULL,
        UrlAnhKyNhan     NVARCHAR(500) NULL,           -- URL ảnh chứng minh giao hàng (NFR)
        UrlChuKy         NVARCHAR(500) NULL,           -- URL ảnh chữ ký (NFR)
        MaYeuCau         NVARCHAR(100) NULL,           -- Mã idempotency để chống ghi trùng

        CONSTRAINT FK_SuKienTrangThai_DonVanChuyen FOREIGN KEY (IdDonVanChuyen) REFERENCES DonVanChuyen(Id)
    );
END;
GO

-- ============================================================
-- BẢNG 7: GiaoDichCOD
-- Tương ứng: GiaoDichCODModel.cs | GiaoDichCODRepository.cs
-- Quản lý đối soát tiền thu hộ COD
-- ============================================================
IF NOT EXISTS (SELECT * FROM sysobjects WHERE name='GiaoDichCOD' AND xtype='U')
BEGIN
    CREATE TABLE GiaoDichCOD (
        Id                  BIGINT         IDENTITY(1,1) PRIMARY KEY,
        IdDonVanChuyen      BIGINT         NOT NULL,
        SoTienDuKien        DECIMAL(15,2)  NOT NULL DEFAULT 0,  -- COD dự kiến thu
        SoTienThucTe        DECIMAL(15,2)  NULL,                -- COD thực tế thu được
        ThoiGianThuTien     DATETIME       NULL,                -- Thời điểm thu tiền
        DaDoiSoat           BIT            NOT NULL DEFAULT 0,  -- 0 = Chưa đối soát, 1 = Đã đối soát
        TrangThaiThanhToan  NVARCHAR(50)   NULL,
        -- 'CHUA_THU' | 'DA_THU' | 'CHUA_NOP' | 'DA_NOP' | 'DA_HOAN_TIEN'

        CONSTRAINT FK_GiaoDichCOD_DonVanChuyen FOREIGN KEY (IdDonVanChuyen) REFERENCES DonVanChuyen(Id)
    );
END;
GO

-- ============================================================
-- DỮ LIỆU MẪU (SEED DATA) - Để test nhanh
-- ============================================================

-- Tài khoản Admin mặc định (MatKhau: admin123)
IF NOT EXISTS (SELECT 1 FROM NguoiDung WHERE TenDangNhap = 'admin')
BEGIN
    INSERT INTO NguoiDung (HoTen, TenDangNhap, MatKhau, VaiTro, Email, TrangThai)
    VALUES (N'Quản trị viên', 'admin', 'admin123', 'Admin', 'admin@logistics.vn', 'HOAT_DONG');
END;

-- Tài khoản Điều phối viên (MatKhau: dieuphooi123)
IF NOT EXISTS (SELECT 1 FROM NguoiDung WHERE TenDangNhap = 'dieuphoi01')
BEGIN
    INSERT INTO NguoiDung (HoTen, TenDangNhap, MatKhau, VaiTro, Email, SoDienThoai, TrangThai)
    VALUES (N'Nguyễn Thị Lan', 'dieuphoi01', 'dieuphoi123', 'Dispatcher', 'lan@logistics.vn', '0912345678', 'HOAT_DONG');
END;
GO

-- 2 Tài xế mẫu
IF NOT EXISTS (SELECT 1 FROM TaiXe WHERE BienSoXe = '51A-12345')
BEGIN
    INSERT INTO TaiXe (HoTen, SoDienThoai, LoaiPhuongTien, BienSoXe, DangSanSang)
    VALUES (N'Trần Văn Nam', '0987654321', N'Xe máy', '51A-12345', 1);
END;

IF NOT EXISTS (SELECT 1 FROM TaiXe WHERE BienSoXe = '51B-67890')
BEGIN
    INSERT INTO TaiXe (HoTen, SoDienThoai, LoaiPhuongTien, BienSoXe, DangSanSang)
    VALUES (N'Lê Minh Tuấn', '0976543210', N'Xe tải 1 tấn', '51B-67890', 1);
END;
GO

PRINT N'✅ Database LogisticsDB đã được tạo thành công!';
PRINT N'✅ 7 bảng đã được tạo: NguoiDung, TaiXe, TuyenDuong, DonVanChuyen, DiemGiaoHang, SuKienTrangThai, GiaoDichCOD';
PRINT N'✅ Dữ liệu mẫu đã được thêm vào.';
GO


USE LogisticsDB;
GO

-- Chỉ thêm nếu cột chưa tồn tại
IF NOT EXISTS (SELECT 1 FROM sys.columns WHERE object_id = OBJECT_ID('DonVanChuyen') AND name = 'PhiVanChuyen')
    ALTER TABLE DonVanChuyen ADD PhiVanChuyen DECIMAL(15,2) NOT NULL DEFAULT 0;

IF NOT EXISTS (SELECT 1 FROM sys.columns WHERE object_id = OBJECT_ID('DonVanChuyen') AND name = 'GhiChu')
    ALTER TABLE DonVanChuyen ADD GhiChu NVARCHAR(MAX) NULL;

PRINT N'✅ Cập nhật thành công!';
GO


USE LogisticsDB;
GO

-- BƯỚC 1: Thêm cột nếu chưa có (an toàn, có IF NOT EXISTS)
IF NOT EXISTS (SELECT 1 FROM sys.columns WHERE object_id = OBJECT_ID('DonVanChuyen') AND name = 'PhiVanChuyen')
    ALTER TABLE DonVanChuyen ADD PhiVanChuyen DECIMAL(15,2) NOT NULL DEFAULT 0;

IF NOT EXISTS (SELECT 1 FROM sys.columns WHERE object_id = OBJECT_ID('DonVanChuyen') AND name = 'GhiChu')
    ALTER TABLE DonVanChuyen ADD GhiChu NVARCHAR(MAX) NULL;
GO

-- BƯỚC 2: Cập nhật cước phí cho TẤT CẢ đơn cũ đang = 0
-- Công thức: Tiêu chuẩn = 15.000đ + 5.000đ/kg trên 0.5kg
--            Nhanh       = x1.5,   Hỏa tốc = x2.5
UPDATE DonVanChuyen
SET PhiVanChuyen = CASE
    WHEN LoaiDichVu = 'HOA_TOC' THEN ROUND(
        (15000 + CASE WHEN KhoiLuong > 0.5 THEN (KhoiLuong - 0.5) * 5000 ELSE 0 END) * 2.5, 0)
    WHEN LoaiDichVu = 'NHANH' THEN ROUND(
        (15000 + CASE WHEN KhoiLuong > 0.5 THEN (KhoiLuong - 0.5) * 5000 ELSE 0 END) * 1.5, 0)
    ELSE ROUND(
        15000 + CASE WHEN KhoiLuong > 0.5 THEN (KhoiLuong - 0.5) * 5000 ELSE 0 END, 0)
END
WHERE PhiVanChuyen = 0;

PRINT N'✅ Đã cập nhật cước phí cho ' + CAST(@@ROWCOUNT AS NVARCHAR) + N' đơn hàng cũ!';
GO


USE LogisticsDB;
GO

-- Thêm cột (an toàn, có kiểm tra tồn tại)
IF NOT EXISTS (SELECT 1 FROM sys.columns WHERE object_id = OBJECT_ID('DonVanChuyen') AND name = 'PhiVanChuyen')
    ALTER TABLE DonVanChuyen ADD PhiVanChuyen DECIMAL(15,2) NOT NULL DEFAULT 0;

IF NOT EXISTS (SELECT 1 FROM sys.columns WHERE object_id = OBJECT_ID('DonVanChuyen') AND name = 'GhiChu')
    ALTER TABLE DonVanChuyen ADD GhiChu NVARCHAR(MAX) NULL;
GO

-- Tính lại cước phí cho toàn bộ đơn cũ đang = 0
UPDATE DonVanChuyen SET PhiVanChuyen =
  CASE 
    WHEN LoaiDichVu = 'HOA_TOC' THEN ROUND((15000 + CASE WHEN KhoiLuong>0.5 THEN (KhoiLuong-0.5)*5000 ELSE 0 END)*2.5, 0)
    WHEN LoaiDichVu = 'NHANH'   THEN ROUND((15000 + CASE WHEN KhoiLuong>0.5 THEN (KhoiLuong-0.5)*5000 ELSE 0 END)*1.5, 0)
    ELSE ROUND(15000 + CASE WHEN KhoiLuong>0.5 THEN (KhoiLuong-0.5)*5000 ELSE 0 END, 0)
  END
WHERE PhiVanChuyen = 0;

PRINT N'Xong! Đã cập nhật ' + CAST(@@ROWCOUNT AS NVARCHAR) + N' đơn hàng.';
GO


USE LogisticsDB;
GO

-- Thêm 2 cột điểm đầu/cuối vào bảng TuyenDuong
IF NOT EXISTS (SELECT 1 FROM sys.columns WHERE object_id = OBJECT_ID('TuyenDuong') AND name = 'DiemDau')
    ALTER TABLE TuyenDuong ADD DiemDau NVARCHAR(200) NULL;

IF NOT EXISTS (SELECT 1 FROM sys.columns WHERE object_id = OBJECT_ID('TuyenDuong') AND name = 'DiemCuoi')
    ALTER TABLE TuyenDuong ADD DiemCuoi NVARCHAR(200) NULL;

PRINT N'✅ Đã thêm cột DiemDau và DiemCuoi vào TuyenDuong!';
GO
