import React from 'react';
import { useAuth } from '../contexts/AuthContext';
import { LogOut, User, ShoppingCart } from 'lucide-react';

const Header: React.FC = () => {
  const { currentUser, logout, isAdmin } = useAuth();

  return (
    <header className="bg-white shadow-md border-b border-blue-100">
      <div className="max-w-7xl mx-auto px-4 sm:px-8">
        <div className="flex items-center justify-between py-6">
          {/* Left: Logo and Title */}
          <div className="flex items-center gap-4">
            {/* Gradient Accent Bar + Icon */}
            <div className="flex items-center gap-3">
              <div className="h-12 w-2 rounded-xl bg-gradient-to-b from-cyan-400 via-indigo-400 to-fuchsia-400" />
              <div className="bg-white p-2 rounded-xl shadow flex items-center justify-center border border-blue-100">
                <ShoppingCart className="w-7 h-7 text-indigo-500" />
              </div>
            </div>
            {/* Title and Subtitle */}
            <div>
              <h1 className="text-2xl font-black text-[#222] tracking-tight font-sans">
                {isAdmin ? 'Admin Dashboard' : 'POS System'}
              </h1>
              <p className="text-xs text-blue-400 font-semibold tracking-wide font-mono">
                Inventory & Point of Sale Management
              </p>
            </div>
          </div>

          {/* Right: User Info and Logout */}
          <div className="flex items-center gap-4">
            {/* User Card */}
            <div className="flex items-center gap-2 bg-white rounded-2xl px-5 py-2 shadow border border-blue-100">
              <div className="w-10 h-10 rounded-full bg-gradient-to-br from-indigo-100 via-cyan-100 to-white flex items-center justify-center shadow">
                <User className="w-5 h-5 text-indigo-500" />
              </div>
              <div className="flex flex-col items-start">
                <span className="text-base font-bold text-indigo-700 leading-tight font-sans">
                  {currentUser?.username}
                </span>
                <span className="text-xs text-blue-400 capitalize font-semibold font-mono">
                  {currentUser?.role}
                </span>
              </div>
            </div>
            {/* Logout Button */}
            <button
              onClick={logout}
              className="flex items-center gap-2 px-6 py-2 rounded-2xl bg-gradient-to-r from-indigo-400 to-cyan-400 text-white font-bold shadow transition hover:from-indigo-500 hover:to-cyan-500 focus:outline-none"
              title="Logout"
            >
              <LogOut className="w-5 h-5" />
              <span className="text-sm font-semibold">Logout</span>
            </button>
          </div>
        </div>
      </div>
    </header>
  );
};

export default Header;