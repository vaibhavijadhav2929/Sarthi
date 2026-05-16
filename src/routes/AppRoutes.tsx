import React from 'react';
import { Routes, Route, Navigate, useLocation } from 'react-router-dom';
import Layout from '../components/layout/Layout';
import Dashboard from '../pages/Dashboard';
import Customers from '../pages/Customers';
import CustomerDetails from '../pages/CustomerDetails';
import Vehicles from '../pages/Vehicles';
import Insurance from '../pages/Insurance';
import PUC from '../pages/PUC';
import Transactions from '../pages/Transactions';
import Services from '../pages/Services';
import Bookings from '../pages/Bookings';
import Employees from '../pages/Employees';
import EmployeeDetails from '../pages/EmployeeDetails';
import Targets from '../pages/Targets';
import Offers from '../pages/Offers';
import Reports from '../pages/Reports';
import Notifications from '../pages/Notifications';
import Settings from '../pages/Settings';
import Wallet from '../pages/Wallet';
import WalletRechargeConfig from '../pages/WalletRechargeConfig';
import Franchises from '../pages/Franchises';
import Login from '../pages/Login';
import { AuthProvider, useAuth } from '../context/AuthContext';
import Spinner from '../components/ui/Spinner';

const ProtectedRoute: React.FC<{ children: React.ReactNode; adminOnly?: boolean }> = ({ children, adminOnly }) => {
  const { user, loading, isAdmin } = useAuth();
  const location = useLocation();

  if (loading) return <div className="min-h-screen flex items-center justify-center"><Spinner /></div>;
  if (!user) return <Navigate to="/login" state={{ from: location }} replace />;
  if (adminOnly && !isAdmin) return <Navigate to="/dashboard" replace />;

  return <Layout>{children}</Layout>;
};

const AppRoutesContent: React.FC = () => (
  <Routes>
    <Route path="/login" element={<Login />} />
    <Route path="/" element={<ProtectedRoute><Dashboard /></ProtectedRoute>} />
    <Route path="/dashboard" element={<ProtectedRoute><Dashboard /></ProtectedRoute>} />
    <Route path="/customers" element={<ProtectedRoute><Customers /></ProtectedRoute>} />
    <Route path="/customers/:id" element={<ProtectedRoute><CustomerDetails /></ProtectedRoute>} />
    <Route path="/vehicles" element={<ProtectedRoute><Vehicles /></ProtectedRoute>} />
    <Route path="/insurance" element={<ProtectedRoute><Insurance /></ProtectedRoute>} />
    <Route path="/puc" element={<ProtectedRoute><PUC /></ProtectedRoute>} />
    <Route path="/transactions" element={<ProtectedRoute><Transactions /></ProtectedRoute>} />
    <Route path="/wallet" element={<ProtectedRoute><Wallet /></ProtectedRoute>} />
    <Route path="/wallet/recharge-config" element={<ProtectedRoute><WalletRechargeConfig /></ProtectedRoute>} />
    <Route path="/services" element={<ProtectedRoute><Services /></ProtectedRoute>} />
    <Route path="/bookings" element={<ProtectedRoute><Bookings /></ProtectedRoute>} />
    <Route path="/employees" element={<ProtectedRoute><Employees /></ProtectedRoute>} />
    <Route path="/employees/:id" element={<ProtectedRoute><EmployeeDetails /></ProtectedRoute>} />
    <Route path="/targets" element={<ProtectedRoute><Targets /></ProtectedRoute>} />
    <Route path="/offers" element={<ProtectedRoute><Offers /></ProtectedRoute>} />
    <Route path="/reports" element={<ProtectedRoute><Reports /></ProtectedRoute>} />
    <Route path="/notifications" element={<ProtectedRoute><Notifications /></ProtectedRoute>} />
    <Route path="/settings" element={<ProtectedRoute><Settings /></ProtectedRoute>} />
    <Route path="/franchises" element={<ProtectedRoute><Franchises /></ProtectedRoute>} />
    <Route path="*" element={<Navigate to="/dashboard" replace />} />
  </Routes>
);

const AppRoutes: React.FC = () => (
  <AuthProvider>
    <AppRoutesContent />
  </AuthProvider>
);

export default AppRoutes;
