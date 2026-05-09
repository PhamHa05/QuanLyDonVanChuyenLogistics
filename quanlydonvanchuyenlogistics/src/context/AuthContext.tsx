import React, { createContext, useContext, useState, ReactNode } from 'react';

interface User {
  maNguoiDung: number;
  hoTen: string;
  tenDangNhap: string;
  vaiTro: string;
  email: string;
  soDienThoai: string;
  diaChi?: string;
}

interface AuthContextType {
  user: User | null;
  login: (userData: User) => void;
  logout: () => void;
  isLoggedIn: boolean;
}

const AuthContext = createContext<AuthContextType>({} as AuthContextType);

// Provider bọc toàn bộ ứng dụng để cung cấp thông tin người dùng và quyền hạn (Role)
export const AuthProvider = ({ children }: { children: ReactNode }) => {
  // Trạng thái user: được khởi tạo bằng cách đọc từ localStorage (để F5 không bị mất đăng nhập)
  const [user, setUser] = useState<User | null>(() => {
    const saved = localStorage.getItem('currentUser');
    return saved ? JSON.parse(saved) : null;
  });

  // Hàm đăng nhập: lưu user vào State và cả localStorage
  const login = (userData: User) => {
    setUser(userData);
    localStorage.setItem('currentUser', JSON.stringify(userData));
  };

  // Hàm đăng xuất: xóa sạch thông tin
  const logout = () => {
    setUser(null);
    localStorage.removeItem('currentUser');
  };

  return (
    // Provider truyền các giá trị user, login, logout xuống cho tất cả component con sử dụng thông qua hook useAuth()
    <AuthContext.Provider value={{ user, login, logout, isLoggedIn: !!user }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => useContext(AuthContext);
