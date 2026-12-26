import React, { useState, useEffect } from 'react';
import { Navbar } from './components/Navbar';
import { ClassroomSearch } from './components/ClassroomSearch';
import { ClassroomDashboard } from './components/ClassroomDashboard';
import { TimetableMatrix } from './components/TimetableMatrix';
import { AdminPortal } from './components/AdminPortal';
import { ClassroomDetailModal } from './components/ClassroomDetailModal';
import { DjangoCodeModal } from './components/DjangoCodeModal';
import { AdminLoginModal } from './components/AdminLoginModal';
import { INITIAL_CLASSROOMS, INITIAL_TIMETABLE } from './data/sampleData';
import { Classroom, TimetableEntry } from './types';
import { DoorOpen, Terminal, Database, Heart, BookOpen } from 'lucide-react';

export default function App() {
  const [activeTab, setActiveTab] = useState<'search' | 'dashboard' | 'matrix' | 'admin' | 'code'>('search');
  const [isAdmin, setIsAdmin] = useState<boolean>(false);
  const [showAdminLogin, setShowAdminLogin] = useState<boolean>(false);
  const [selectedClassroom, setSelectedClassroom] = useState<Classroom | null>(null);

  // Persistence in localStorage
  const [classrooms, setClassrooms] = useState<Classroom[]>(() => {
    try {
      const saved = localStorage.getItem('empty_classrooms_data');
      if (saved) return JSON.parse(saved);
    } catch (e) {
      console.error(e);
    }
    return INITIAL_CLASSROOMS;
  });

  const [timetables, setTimetables] = useState<TimetableEntry[]>(() => {
    try {
      const saved = localStorage.getItem('empty_timetables_data');
      if (saved) return JSON.parse(saved);
    } catch (e) {
      console.error(e);
    }
    return INITIAL_TIMETABLE;
  });

  useEffect(() => {
    try {
      localStorage.setItem('empty_classrooms_data', JSON.stringify(classrooms));
    } catch (e) {
      console.error(e);
    }
  }, [classrooms]);

  useEffect(() => {
    try {
      localStorage.setItem('empty_timetables_data', JSON.stringify(timetables));
    } catch (e) {
      console.error(e);
    }
  }, [timetables]);

  const handleResetData = () => {
    setClassrooms(INITIAL_CLASSROOMS);
    setTimetables(INITIAL_TIMETABLE);
    localStorage.removeItem('empty_classrooms_data');
    localStorage.removeItem('empty_timetables_data');
  };

  const handleAdminAuthSuccess = () => {
    setIsAdmin(true);
    setActiveTab('admin');
  };

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col selection:bg-blue-600 selection:text-white">
      {/* Top Navbar */}
      <Navbar
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        isAdmin={isAdmin}
        setIsAdmin={setIsAdmin}
        openAdminLogin={() => setShowAdminLogin(true)}
      />

      {/* Main Content Area */}
      <main className="flex-1">
        {activeTab === 'search' && (
          <ClassroomSearch
            classrooms={classrooms}
            timetables={timetables}
            onSelectClassroom={(room) => setSelectedClassroom(room)}
            onOpenDashboard={() => setActiveTab('dashboard')}
          />
        )}

        {activeTab === 'dashboard' && (
          <ClassroomDashboard
            classrooms={classrooms}
            timetables={timetables}
            onSelectClassroom={(room) => setSelectedClassroom(room)}
          />
        )}

        {activeTab === 'matrix' && (
          <TimetableMatrix
            classrooms={classrooms}
            timetables={timetables}
            onSelectClassroom={(room) => setSelectedClassroom(room)}
          />
        )}

        {activeTab === 'admin' && (
          <AdminPortal
            classrooms={classrooms}
            setClassrooms={setClassrooms}
            timetables={timetables}
            setTimetables={setTimetables}
            onResetData={handleResetData}
            isAdmin={isAdmin}
            setIsAdmin={setIsAdmin}
          />
        )}

        {activeTab === 'code' && (
          <DjangoCodeModal />
        )}
      </main>

      {/* Classroom Detail Modal */}
      <ClassroomDetailModal
        classroom={selectedClassroom}
        onClose={() => setSelectedClassroom(null)}
        timetables={timetables}
        onEditClassroom={(room) => {
          setIsAdmin(true);
          setActiveTab('admin');
        }}
      />

      {/* Admin Login Modal */}
      <AdminLoginModal
        isOpen={showAdminLogin}
        onClose={() => setShowAdminLogin(false)}
        onSuccess={handleAdminAuthSuccess}
      />

      {/* University Footer */}
      <footer className="mt-auto border-t border-slate-200 bg-white py-8 text-xs text-slate-500">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col md:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-2 font-semibold text-slate-700">
            <DoorOpen className="w-4 h-4 text-blue-600" />
            <span>Empty Classroom Detection System &bull; Campus Academic Infrastructure</span>
          </div>

          <div className="flex flex-wrap items-center gap-4 text-slate-500">
            <span className="flex items-center gap-1">
              <Database className="w-3.5 h-3.5 text-blue-600" />
              <span>MySQL 8.0 &bull; Python Django 5.0</span>
            </span>
            <span>&bull;</span>
            <button
              onClick={() => setActiveTab('code')}
              className="text-blue-600 hover:text-blue-800 font-bold underline"
            >
              VS Code Setup Guide & Codebase
            </button>
            <span>&bull;</span>
            <button
              onClick={() => {
                if (isAdmin) setActiveTab('admin');
                else setShowAdminLogin(true);
              }}
              className="hover:text-slate-800"
            >
              Admin Portal
            </button>
          </div>
        </div>
      </footer>
    </div>
  );
}
