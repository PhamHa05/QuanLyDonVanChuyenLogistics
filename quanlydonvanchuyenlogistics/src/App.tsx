import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { ToastContainer } from 'react-toastify';
// @ts-ignore
import 'react-toastify/dist/ReactToastify.css';
import { AuthProvider, useAuth } from './context/AuthContext';
import { ThemeProvider } from './context/ThemeContext';
import Sidebar from './components/Sidebar';
import CustomerHeader from './components/CustomerHeader';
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
import DispatcherDashboardPage from './pages/DispatcherDashboardPage';
import RegisterPage from './pages/RegisterPage';
// @ts-ignore
import './index.css';

// Layout bảo vệ route - chỉ cho vào nếu đã đăng nhập
const PrivateLayout = () => {
  const { isLoggedIn, user } = useAuth();
  if (!isLoggedIn) return <Navigate to="/login" replace />;
  if (user?.vaiTro === 'KHACH') {
    return (
      <div className="customer-layout">
        <CustomerHeader />
        <main className="customer-main-content">
          <Routes>
            <Route path="/"               element={<CustomerDashboardPage />} />
            <Route path="/my-orders"      element={<CustomerOrdersPage />} />
            <Route path="/create-order"   element={<CustomerCreateOrderPage />} />
            <Route path="*"               element={<Navigate to="/" replace />} />
          </Routes>
        </main>
        <style>{`
          .customer-layout {
            display: flex;
            flex-direction: column;
            min-height: 100vh;
            background: var(--dark-bg);
          }
          .customer-main-content {
            flex: 1;
            padding: 24px;
            max-width: 1200px;
            margin: 0 auto;
            width: 100%;
          }
        `}</style>
      </div>
    );
  }

  return (
    <div className="layout">
      <Sidebar />
      <main className="main-content">
        <Routes>
          <Route path="/"               element={user?.vaiTro === 'TAI_XE' ? <DriverDashboardPage /> : user?.vaiTro === 'DIEU_PHOI' ? <DispatcherDashboardPage /> : <DashboardPage />}   />
          <Route path="/dieu-phoi"      element={<DispatcherDashboardPage />} />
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
      <Route path="/"          element={<PublicTrackingPage />} />
      <Route path="/login"     element={isLoggedIn ? <Navigate to="/app" replace /> : <LoginPage />} />
      <Route path="/register"  element={isLoggedIn ? <Navigate to="/app" replace /> : <RegisterPage />} />
      <Route path="/app/*"     element={<PrivateLayout />} />
    </Routes>
  );
};

function App() {
  return (
    <ThemeProvider>
      <AuthProvider>
        <BrowserRouter>
          <AppRoutes />
          <ToastContainer position="bottom-right" autoClose={3000} theme="colored" />
        </BrowserRouter>
      </AuthProvider>
    </ThemeProvider>
  );
}

export default App;
