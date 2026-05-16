import React from 'react';
import { NavLink } from 'react-router-dom';
import {
  LayoutDashboard, Users, Car, CreditCard, Wrench,
  CalendarCheck, UserCog, Target, Tag, BarChart2,
  Bell, Settings, X, Wallet, ShieldCheck, Wind,
  Store, LogOut
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useNavigate } from 'react-router-dom';

const navItems = [
  { to: '/dashboard', icon: LayoutDashboard, label: 'Dashboard' },
  { to: '/franchises', icon: Store, label: 'Franchises' },
  { to: '/customers', icon: Users, label: 'Customers' },
  { to: '/vehicles', icon: Car, label: 'Vehicles' },
  { to: '/insurance', icon: ShieldCheck, label: 'Insurance' },
  { to: '/puc', icon: Wind, label: 'PUC' },
  { to: '/transactions', icon: CreditCard, label: 'Transactions' },
  { to: '/wallet', icon: Wallet, label: 'Wallet' },
  { to: '/services', icon: Wrench, label: 'Goods & Services' },
  { to: '/bookings', icon: CalendarCheck, label: 'Billing' },
  { to: '/employees', icon: UserCog, label: 'Employees' },
  { to: '/targets', icon: Target, label: 'Targets' },
  { to: '/offers', icon: Tag, label: 'Offers' },
  { to: '/reports', icon: BarChart2, label: 'Reports' },
  { to: '/notifications', icon: Bell, label: 'Notifications' },
  { to: '/settings', icon: Settings, label: 'Settings' },
];

interface SidebarProps {
  isOpen: boolean;
  onClose: () => void;
}

const Sidebar: React.FC<SidebarProps> = ({ isOpen, onClose }) => {
  const { isAdmin, franchiseId, logout, user } = useAuth();
  const navigate = useNavigate();

  const handleLogout = async () => {
    logout();
    navigate('/login');
    onClose();
  };

  return (
    <>
      {/* Mobile overlay */}
      {isOpen && <div className="fixed inset-0 bg-black/50 z-20 lg:hidden" onClick={onClose} />}

      <aside className={`fixed top-0 left-0 h-full w-64 sidebar-gradient text-white z-30 transform transition-transform duration-300
        ${isOpen ? 'translate-x-0' : '-translate-x-full'} lg:translate-x-0 lg:static lg:z-auto shadow-2xl flex flex-col`}>

        {/* Logo */}
        <div className="flex items-center justify-between px-6 py-8">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-indigo-500 rounded-xl flex items-center justify-center shadow-lg shadow-indigo-500/30">
              <Car size={22} className="text-white" />
            </div>
            <div>
              <span className="text-xl font-extrabold tracking-tight block">Vehicle Sarthi</span>
              <span className="text-[9px] text-indigo-300 uppercase font-bold tracking-widest">{franchiseId} Office</span>
            </div>
          </div>
          <button onClick={onClose} className="lg:hidden p-1 rounded-full hover:bg-white/10">
            <X size={18} />
          </button>
        </div>

        {/* Nav */}
        <nav className="px-4 py-4 space-y-1.5 overflow-y-auto flex-1 custom-scrollbar">
          {navItems
            .filter(({ to }) => {
              if (isAdmin) return true; // Super admin sees everything
              return user?.allowedMenus?.includes(to); // Franchise admin sees only allowed menus
            })
            .map(({ to, icon: Icon, label }) => (
              <NavLink
                key={to}
                to={to}
                onClick={onClose}
                className={({ isActive }) =>
                  `flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-semibold transition-all duration-300
                ${isActive
                    ? 'bg-indigo-600/90 text-white shadow-lg shadow-indigo-600/20'
                    : 'text-slate-400 hover:bg-white/5 hover:text-white'}`
                }
              >
                <Icon size={18} className="shrink-0" />
                {label}
              </NavLink>
            ))}
          {/* Settings and Logout at bottom if needed */}
        </nav>

        {/* Footer / Logout */}
        <div className="p-4 border-t border-white/5">
          <button
            onClick={handleLogout}
            className="flex items-center gap-3 w-full px-4 py-3 rounded-xl text-sm font-semibold text-rose-300 hover:bg-rose-500/10 transition-all"
          >
            <LogOut size={18} className="shrink-0" />
            Logout
          </button>
        </div>
      </aside>
    </>
  );
};

export default Sidebar;
