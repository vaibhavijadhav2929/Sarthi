import React from 'react';
import { Menu, Bell } from 'lucide-react';

interface NavbarProps {
  onMenuClick: () => void;
  title: string;
}

const Navbar: React.FC<NavbarProps> = ({ onMenuClick, title }) => (
  <header className="bg-white/80 backdrop-blur-md border-b border-slate-100 px-8 py-4 flex items-center justify-between sticky top-0 z-10">
    <div className="flex items-center gap-4">
      <button onClick={onMenuClick} className="p-2.5 rounded-xl hover:bg-slate-100 lg:hidden transition-colors">
        <Menu size={20} className="text-slate-600" />
      </button>
      <h1 className="text-xl font-extrabold text-slate-800 tracking-tight">{title}</h1>
    </div>
    <div className="flex items-center gap-4">
      <button className="p-2.5 rounded-xl hover:bg-slate-100 relative transition-all duration-300 hover:scale-105 active:scale-95">
        <Bell size={20} className="text-slate-600" />
        <span className="absolute top-2.5 right-2.5 w-2.5 h-2.5 bg-rose-500 rounded-full border-2 border-white" />
      </button>
      <div className="flex items-center gap-3 pl-2 border-l border-slate-100">
        <div className="text-right hidden sm:block">
          <p className="text-xs font-bold text-slate-800">Admin User</p>
          <p className="text-[10px] text-slate-400 font-medium">Administrator</p>
        </div>
        <div className="w-10 h-10 bg-gradient-to-tr from-indigo-600 to-violet-500 rounded-xl flex items-center justify-center text-white text-sm font-bold shadow-lg shadow-indigo-200">
          AD
        </div>
      </div>
    </div>
  </header>
);

export default Navbar;
