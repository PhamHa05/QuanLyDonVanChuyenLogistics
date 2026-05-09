export const PREDEFINED_LOCATIONS = [
  { name: 'Trạm trung chuyển Hưng Yên', lat: 20.8524, lng: 106.0718 },
  { name: 'Kho Tổng Hà Nội', lat: 21.0285, lng: 105.8542 },
  { name: 'Kho Tổng TP.HCM', lat: 10.7626, lng: 106.6601 },
  { name: 'Chi nhánh Đà Nẵng', lat: 16.0544, lng: 108.2022 },
  { name: 'Kho Hải Phòng', lat: 20.8449, lng: 106.6881 },
  { name: 'Kho Cần Thơ', lat: 10.0452, lng: 105.7469 },
  { name: 'Điểm lấy hàng Quận 1', lat: 10.7769, lng: 106.7009 },
  { name: 'Điểm lấy hàng Hoàn Kiếm', lat: 21.0288, lng: 105.8525 },
];

export const getCoordinatesByName = (name: string): [number, number] | null => {
  const loc = PREDEFINED_LOCATIONS.find(l => l.name === name);
  if (loc) return [loc.lat, loc.lng];
  return null;
};
