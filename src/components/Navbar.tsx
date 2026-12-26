import React, { useState, useEffect } from 'react';
import { 
  DoorOpen, 
  Search, 
  LayoutGrid, 
  CalendarDays, 
  ShieldCheck, 
  Code2, 
  Clock, 
  Building2,
  Lock,
  Unlock
} from 'lucide-react';

interface NavbarProps {
  activeTab: 'search' | 'dashboard' | 'matrix' | 'admin' | 'code';
  setActiveTab: (tab: 'search' | 'dashboard' | 'matrix' | 'admin' | 'code') => void;
  isAdmin: boolean;
  setIsAdmin: (val: boolean) => void;
  openAdminLogin: () => void;
}

export const Navbar: React.FC<NavbarProps> = ({
  activeTab,
  setActiveTab,
  isAdmin,
  setIsAdmin,
  openAdminLogin
}) => {
  const [currentTime, setCurrentTime] = useState<string>('');

  useEffect(() => {
    const updateTime = () => {
      const now = new Date();
      setCurrentTime(
        now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })
      );
    };
    updateTime();
    const interval = setInterval(updateTime, 1000);
    return () => clearInterval(interval);
  }, []);

  return (
    <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-md border-b border-slate-200 shadow-xs">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">
          
          {/* Logo & System Brand */}
          <div className="flex items-center gap-3">
            <button 
              onClick={() => setActiveTab('search')}
              className="flex items-center gap-2.5 text-left group focus:outline-hidden"
            >
              <div className="w-10 h-10 rounded-xl bg-blue-600 text-white flex items-center justify-center shadow-md shadow-blue-500/20 group-hover:scale-105 transition-transform">
                <DoorOpen className="w-5 h-5" />
              </div>
              <div>
                <span className="font-extrabold text-slate-900 tracking-tight text-lg block leading-tight">
                  Empty Classroom
                </span>
                <span className="text-xs font-semibold text-blue-600 uppercase tracking-wider block">
                  Detection System
                </span>
              </div>
            </button>
          </div>

          {/* Desktop Navigation Links */}
          <nav className="hidden md:flex items-center gap-1">
            <button
              onClick={() => setActiveTab('search')}
              className={`flex items-center gap-2 px-3.5 py-2 rounded-lg text-sm font-semibold transition-all ${
                activeTab === 'search'
                  ? 'bg-blue-50 text-blue-700 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
              }`}
            >
              <Search className="w-4 h-4" />
              <span>Search & Check</span>
            </button>

            <button
              onClick={() => setActiveTab('dashboard')}
              className={`flex items-center gap-2 px-3.5 py-2 rounded-lg text-sm font-semibold transition-all ${
                activeTab === 'dashboard'
                  ? 'bg-blue-50 text-blue-700 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
              }`}
            >
              <LayoutGrid className="w-4 h-4" />
              <span>All Classrooms</span>
            </button>

            <button
              onClick={() => setActiveTab('matrix')}
              className={`flex items-center gap-2 px-3.5 py-2 rounded-lg text-sm font-semibold transition-all ${
                activeTab === 'matrix'
                  ? 'bg-blue-50 text-blue-700 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
              }`}
            >
              <CalendarDays className="w-4 h-4" />
              <span>Timetable Matrix</span>
            </button>

            <button
              onClick={() => {
                if (isAdmin) {
                  setActiveTab('admin');
                } else {
                  openAdminLogin();
                }
              }}
              className={`flex items-center gap-2 px-3.5 py-2 rounded-lg text-sm font-semibold transition-all ${
                activeTab === 'admin'
                  ? 'bg-amber-50 text-amber-800 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
              }`}
            >
              {isAdmin ? (
                <ShieldCheck className="w-4 h-4 text-emerald-600" />
              ) : (
                <Lock className="w-4 h-4 text-slate-400" />
              )}
              <span>Admin Portal</span>
              {isAdmin && (
                <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>
              )}
            </button>

            <button
              onClick={() => setActiveTab('code')}
              className={`flex items-center gap-2 px-3.5 py-2 rounded-lg text-sm font-semibold transition-all ${
                activeTab === 'code'
                  ? 'bg-indigo-50 text-indigo-700 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
              }`}
            >
              <Code2 className="w-4 h-4 text-indigo-600" />
              <span>Django & MySQL Code</span>
            </button>
          </nav>

          {/* Right Area: Campus Live Clock & Role Switcher */}
          <div className="flex items-center gap-3">
            {/* Live Campus Clock */}
            <div className="hidden sm:flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-100 text-slate-700 text-xs font-mono font-medium border border-slate-200">
              <Clock className="w-3.5 h-3.5 text-blue-600" />
              <span>{currentTime || '10:00:00 AM'}</span>
            </div>

            {/* Role Switcher Pill */}
            {isAdmin ? (
              <div className="flex items-center gap-2 bg-emerald-50 border border-emerald-200 px-3 py-1.5 rounded-lg">
                <ShieldCheck className="w-4 h-4 text-emerald-600" />
                <span className="text-xs font-bold text-emerald-800">Admin Mode</span>
                <button
                  onClick={() => setIsAdmin(false)}
                  title="Switch to Student / General User Mode"
                  className="ml-1 text-xs text-emerald-700 hover:text-emerald-950 underline font-medium"
                >
                  Exit
                </button>
              </div>
            ) : (
              <button
                onClick={openAdminLogin}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold shadow-xs transition-colors"
              >
                <Lock className="w-3.5 h-3.5 text-slate-300" />
                <span>Admin Login</span>
              </button>
            )}
          </div>

        </div>

        {/* Mobile Navigation bar */}
        <div className="flex md:hidden items-center justify-around py-2 border-t border-slate-200 overflow-x-auto text-xs">
          <button
            onClick={() => setActiveTab('search')}
            className={`px-3 py-1.5 rounded-md font-medium whitespace-nowrap ${
              activeTab === 'search' ? 'bg-blue-100 text-blue-700 font-bold' : 'text-slate-600'
            }`}
          >
            Search
          </button>
          <button
            onClick={() => setActiveTab('dashboard')}
            className={`px-3 py-1.5 rounded-md font-medium whitespace-nowrap ${
              activeTab === 'dashboard' ? 'bg-blue-100 text-blue-700 font-bold' : 'text-slate-600'
            }`}
          >
            All Rooms
          </button>
          <button
            onClick={() => setActiveTab('matrix')}
            className={`px-3 py-1.5 rounded-md font-medium whitespace-nowrap ${
              activeTab === 'matrix' ? 'bg-blue-100 text-blue-700 font-bold' : 'text-slate-600'
            }`}
          >
            Timetable
          </button>
          <button
            onClick={() => {
              if (isAdmin) setActiveTab('admin');
              else openAdminLogin();
            }}
            className={`px-3 py-1.5 rounded-md font-medium whitespace-nowrap ${
              activeTab === 'admin' ? 'bg-amber-100 text-amber-800 font-bold' : 'text-slate-600'
            }`}
          >
            Admin {isAdmin && '✓'}
          </button>
          <button
            onClick={() => setActiveTab('code')}
            className={`px-3 py-1.5 rounded-md font-medium whitespace-nowrap ${
              activeTab === 'code' ? 'bg-indigo-100 text-indigo-700 font-bold' : 'text-slate-600'
            }`}
          >
            Django/MySQL
          </button>
        </div>

      </div>
    </header>
  );
};
