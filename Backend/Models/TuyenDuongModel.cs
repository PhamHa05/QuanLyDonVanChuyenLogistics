using System;

namespace Models
{
    public class TuyenDuongModel
    {
        public long Id { get; set; }
        public string MaTuyen { get; set; }
        public long? IdTaiXe { get; set; }
        public DateTime NgayGiaoHang { get; set; }
        public string TrangThai { get; set; }
        public int? TongSoDon { get; set; }
        public int SoDonHoanThanh { get; set; }
        // Điểm đầu và cuối tuyến (tên trạm từ PREDEFINED_LOCATIONS)
        public string DiemDau { get; set; }
        public string DiemCuoi { get; set; }
    }
}