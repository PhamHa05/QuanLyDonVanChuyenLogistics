import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { ToastContainer } from 'react-toastify';
// @ts-ignore
import 'react-toastify/dist/ReactToastify.css';
import { AuthProvider, useAuth } from './context/AuthContext';
import Sidebar from './components/Sidebar';
import LoginPage from './pages/LoginPage';
import DashboardPage from './pages/DashboardPage';
import DonVanChuyenPage from './pages/DonVanChuyenPage';
import TaiXePage from './pages/TaiXePage';
import TuyenDuongPage from './pages/TuyenDuongPage';
import GiaoDichCODPage from './pages/GiaoDichCODPage';
import NguoiDungPage from './pages/NguoiDungPage';
import PublicTrackingPage from './pages/PublicTrackingPage';
import CustomerDashboardPage from './pages/CustomerDashboardPage';
import CustomerOrdersPage from './pages/CustomerOrdersPage';
import CustomerCreateOrderPage from './pages/CustomerCreateOrderPage';
import DriverDashboardPage from './pages/DriverDashboardPage';
// @ts-ignore
import './index.css';

// Layout bảo vệ route - chỉ cho vào nếu đã đăng nhập
const PrivateLayout = () => {
  const { isLoggedIn, user } = useAuth();
  if (!isLoggedIn) return <Navigate to="/login" replace />;
  return (
    <div className="layout">
      <Sidebar />
      <main className="main-content">
        <Routes>
          <Route path="/"               element={user?.vaiTro === 'KHACH' ? <CustomerDashboardPage /> : user?.vaiTro === 'TAI_XE' ? <DriverDashboardPage /> : <DashboardPage />}   />
          <Route path="/my-orders"      element={<CustomerOrdersPage />} />
          <Route path="/create-order"   element={<CustomerCreateOrderPage />} />
          <Route path="/don-van-chuyen" element={<DonVanChuyenPage />}/>
          <Route path="/tai-xe"         element={<TaiXePage />}       />
          <Route path="/tuyen-duong"    element={<TuyenDuongPage />}  />
          <Route path="/cod"            element={<GiaoDichCODPage />} />
          <Route path="/nguoi-dung"     element={<NguoiDungPage />}   />
          <Route path="*"               element={<Navigate to="/" replace />} />
        </Routes>
      </main>
    </div>
  );
};

const AppRoutes = () => {
  const { isLoggedIn } = useAuth();
  return (
    <Routes>
      <Route path="/"      element={<PublicTrackingPage />} />
      <Route path="/login" element={isLoggedIn ? <Navigate to="/admin" replace /> : <LoginPage />} />
      <Route path="/admin/*" element={<PrivateLayout />} />
    </Routes>
  );
};

function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <AppRoutes />
        <ToastContainer position="bottom-right" autoClose={3000} theme="dark" />
      </BrowserRouter>
    </AuthProvider>
  );
}

export default App;
