import React, { useState } from 'react';
import { 
  ShieldCheck, 
  Plus, 
  Edit3, 
  Trash2, 
  AlertTriangle, 
  CheckCircle2, 
  Building2, 
  Clock, 
  Calendar, 
  BookOpen, 
  Users, 
  Lock, 
  Sparkles,
  Layers,
  Wrench,
  RotateCcw,
  Info,
  X,
  Check
} from 'lucide-react';
import { Classroom, TimetableEntry, RoomType, RoomCondition, DayOfWeek } from '../types';
import { checkTimetableClash, formatTime12h, timeToMinutes } from '../utils/detectionEngine';

interface AdminPortalProps {
  classrooms: Classroom[];
  setClassrooms: React.Dispatch<React.SetStateAction<Classroom[]>>;
  timetables: TimetableEntry[];
  setTimetables: React.Dispatch<React.SetStateAction<TimetableEntry[]>>;
  onResetData: () => void;
  isAdmin: boolean;
  setIsAdmin: (val: boolean) => void;
}

const ROOM_TYPES: RoomType[] = [
  'Lecture Hall',
  'Seminar Hall',
  'Computer Lab',
  'Smart Classroom',
  'Physics Lab',
  'Chemistry Lab',
  'Tutorial Room'
];

const DAYS: DayOfWeek[] = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];

export const AdminPortal: React.FC<AdminPortalProps> = ({
  classrooms,
  setClassrooms,
  timetables,
  setTimetables,
  onResetData,
  isAdmin,
  setIsAdmin
}) => {
  const [activeTab, setActiveTab] = useState<'classrooms' | 'timetables' | 'clashTester'>('classrooms');

  // Flash Feedback Banners
  const [successBanner, setSuccessBanner] = useState<string>('');

  const triggerSuccess = (msg: string) => {
    setSuccessBanner(msg);
    setTimeout(() => setSuccessBanner(''), 4500);
  };

  // ----------------------------------------------------
  // Classroom Form State (Add / Edit)
  // ----------------------------------------------------
  const [showRoomModal, setShowRoomModal] = useState<boolean>(false);
  const [editingRoomId, setEditingRoomId] = useState<string | null>(null);
  const [roomFormData, setRoomFormData] = useState<{
    roomNumber: string;
    buildingName: string;
    floor: number;
    capacity: number;
    type: RoomType;
    condition: RoomCondition;
    facilities: string;
    department: string;
    notes: string;
  }>({
    roomNumber: '',
    buildingName: 'Main Academic Block',
    floor: 1,
    capacity: 60,
    type: 'Lecture Hall',
    condition: 'Operational',
    facilities: 'Projector, Air Conditioning, Wi-Fi',
    department: 'Computer Science',
    notes: ''
  });
  const [roomFormError, setRoomFormError] = useState<string>('');

  // ----------------------------------------------------
  // Timetable Form State (Add / Edit)
  // ----------------------------------------------------
  const [showTimetableModal, setShowTimetableModal] = useState<boolean>(false);
  const [editingTimetableId, setEditingTimetableId] = useState<string | null>(null);
  const [timetableFormData, setTimetableFormData] = useState<{
    classroomId: string;
    subject: string;
    className: string;
    facultyName: string;
    dayOfWeek: DayOfWeek;
    startTime: string;
    endTime: string;
    sessionType: 'Lecture' | 'Lab' | 'Tutorial' | 'Seminar' | 'Exam';
    specificDate: string;
  }>({
    classroomId: classrooms[0]?.id || '',
    subject: '',
    className: '',
    facultyName: '',
    dayOfWeek: 'Monday',
    startTime: '09:00',
    endTime: '10:30',
    sessionType: 'Lecture',
    specificDate: ''
  });
  const [timetableFormError, setTimetableFormError] = useState<string>('');

  // ----------------------------------------------------
  // In-App Delete Modals State (NEVER use window.confirm!)
  // ----------------------------------------------------
  const [deleteRoomTarget, setDeleteRoomTarget] = useState<Classroom | null>(null);
  const [deleteTimetableTarget, setDeleteTimetableTarget] = useState<TimetableEntry | null>(null);
  const [showResetConfirm, setShowResetConfirm] = useState<boolean>(false);

  // ----------------------------------------------------
  // Clash Simulator Sandbox Result State
  // ----------------------------------------------------
  const [simulatorResult, setSimulatorResult] = useState<{
    scenarioName: string;
    hasClash: boolean;
    message: string;
  } | null>(null);

  // Filter for timetable view
  const [timetableFilterRoom, setTimetableFilterRoom] = useState<string>('ALL');

  // ====================================================
  // Classroom Handlers
  // ====================================================
  const handleOpenAddRoom = () => {
    setEditingRoomId(null);
    setRoomFormData({
      roomNumber: '',
      buildingName: 'Main Academic Block',
      floor: 1,
      capacity: 60,
      type: 'Lecture Hall',
      condition: 'Operational',
      facilities: 'Projector, Air Conditioning, Wi-Fi',
      department: 'Computer Science',
      notes: ''
    });
    setRoomFormError('');
    setShowRoomModal(true);
  };

  const handleOpenEditRoom = (room: Classroom) => {
    setEditingRoomId(room.id);
    setRoomFormData({
      roomNumber: room.roomNumber,
      buildingName: room.buildingName,
      floor: room.floor,
      capacity: room.capacity,
      type: room.type,
      condition: room.condition,
      facilities: room.facilities.join(', '),
      department: room.department || '',
      notes: room.notes || ''
    });
    setRoomFormError('');
    setShowRoomModal(true);
  };

  const handleSaveClassroom = (e: React.FormEvent) => {
    e.preventDefault();
    if (!roomFormData.roomNumber.trim()) {
      setRoomFormError('Room number is required.');
      return;
    }

    const trimmedNumber = roomFormData.roomNumber.trim();

    // Check duplicate room number
    const duplicate = classrooms.find(
      (c) => c.roomNumber.toLowerCase() === trimmedNumber.toLowerCase() && c.id !== editingRoomId
    );
    if (duplicate) {
      setRoomFormError(`A classroom with number "${trimmedNumber}" already exists.`);
      return;
    }

    const facilitiesArray = roomFormData.facilities
      .split(',')
      .map((f) => f.trim())
      .filter(Boolean);

    if (editingRoomId) {
      // UPDATE existing classroom
      setClassrooms((prev) =>
        prev.map((c) =>
          c.id === editingRoomId
            ? {
                ...c,
                roomNumber: trimmedNumber,
                buildingName: roomFormData.buildingName.trim(),
                floor: Number(roomFormData.floor),
                capacity: Number(roomFormData.capacity),
                type: roomFormData.type,
                condition: roomFormData.condition,
                facilities: facilitiesArray,
                department: roomFormData.department.trim(),
                notes: roomFormData.notes.trim()
              }
            : c
        )
      );

      // Also update denormalized roomNumber in existing timetable entries
      setTimetables((prev) =>
        prev.map((tt) =>
          tt.classroomId === editingRoomId
            ? { ...tt, roomNumber: trimmedNumber }
            : tt
        )
      );

      triggerSuccess(`Classroom details for "${trimmedNumber}" updated successfully!`);
    } else {
      // CREATE new classroom
      const newRoom: Classroom = {
        id: `room-${Date.now()}`,
        roomNumber: trimmedNumber,
        buildingName: roomFormData.buildingName.trim(),
        floor: Number(roomFormData.floor),
        capacity: Number(roomFormData.capacity),
        type: roomFormData.type,
        condition: roomFormData.condition,
        facilities: facilitiesArray,
        department: roomFormData.department.trim(),
        notes: roomFormData.notes.trim()
      };
      setClassrooms((prev) => [newRoom, ...prev]);
      triggerSuccess(`New classroom "${trimmedNumber}" created successfully!`);
    }

    setShowRoomModal(false);
  };

  // Immediate in-app delete execution
  const executeDeleteClassroom = (roomId: string, roomNum: string) => {
    setClassrooms((prev) => prev.filter((c) => c.id !== roomId));
    setTimetables((prev) => prev.filter((tt) => tt.classroomId !== roomId));
    setDeleteRoomTarget(null);
    triggerSuccess(`Classroom "${roomNum}" and all associated schedules were deleted.`);
  };

  // ====================================================
  // Timetable Handlers
  // ====================================================
  const handleOpenAddTimetable = () => {
    setEditingTimetableId(null);
    setTimetableFormData({
      classroomId: classrooms[0]?.id || '',
      subject: '',
      className: '',
      facultyName: '',
      dayOfWeek: 'Monday',
      startTime: '09:00',
      endTime: '10:30',
      sessionType: 'Lecture',
      specificDate: ''
    });
    setTimetableFormError('');
    setShowTimetableModal(true);
  };

  const handleOpenEditTimetable = (entry: TimetableEntry) => {
    setEditingTimetableId(entry.id);
    setTimetableFormData({
      classroomId: entry.classroomId,
      subject: entry.subject,
      className: entry.className,
      facultyName: entry.facultyName,
      dayOfWeek: entry.dayOfWeek,
      startTime: entry.startTime,
      endTime: entry.endTime,
      sessionType: (entry.sessionType as any) || 'Lecture',
      specificDate: entry.specificDate || ''
    });
    setTimetableFormError('');
    setShowTimetableModal(true);
  };

  const handleSaveTimetable = (e: React.FormEvent) => {
    e.preventDefault();
    setTimetableFormError('');

    if (!timetableFormData.subject.trim() || !timetableFormData.className.trim()) {
      setTimetableFormError('Subject and Class Name are required.');
      return;
    }

    const startMin = timeToMinutes(timetableFormData.startTime);
    const endMin = timeToMinutes(timetableFormData.endTime);

    if (endMin <= startMin) {
      setTimetableFormError('End time must be strictly later than start time.');
      return;
    }

    // CHECK OVERLAP CLASH (Pass editingTimetableId so it doesn't clash with itself)
    const clashCheck = checkTimetableClash(
      {
        id: editingTimetableId || undefined,
        classroomId: timetableFormData.classroomId,
        dayOfWeek: timetableFormData.dayOfWeek,
        startTime: timetableFormData.startTime,
        endTime: timetableFormData.endTime,
        specificDate: timetableFormData.specificDate || undefined
      },
      timetables
    );

    if (clashCheck.hasClash) {
      setTimetableFormError(
        clashCheck.reason || 'Timetable clash detected! An overlapping entry already exists for this classroom.'
      );
      return;
    }

    const matchedRoom = classrooms.find((c) => c.id === timetableFormData.classroomId);
    const roomNum = matchedRoom ? matchedRoom.roomNumber : 'Classroom';

    if (editingTimetableId) {
      // Update existing timetable entry
      setTimetables((prev) =>
        prev.map((t) =>
          t.id === editingTimetableId
            ? {
                ...t,
                classroomId: timetableFormData.classroomId,
                roomNumber: roomNum,
                subject: timetableFormData.subject.trim(),
                className: timetableFormData.className.trim(),
                facultyName: timetableFormData.facultyName.trim() || 'Staff',
                dayOfWeek: timetableFormData.dayOfWeek,
                startTime: timetableFormData.startTime,
                endTime: timetableFormData.endTime,
                sessionType: timetableFormData.sessionType,
                specificDate: timetableFormData.specificDate || undefined
              }
            : t
        )
      );
      triggerSuccess(`Timetable entry for "${timetableFormData.subject}" updated successfully!`);
    } else {
      // Create new timetable entry
      const newEntry: TimetableEntry = {
        id: `tt-${Date.now()}`,
        classroomId: timetableFormData.classroomId,
        roomNumber: roomNum,
        subject: timetableFormData.subject.trim(),
        className: timetableFormData.className.trim(),
        facultyName: timetableFormData.facultyName.trim() || 'Staff',
        dayOfWeek: timetableFormData.dayOfWeek,
        startTime: timetableFormData.startTime,
        endTime: timetableFormData.endTime,
        sessionType: timetableFormData.sessionType,
        specificDate: timetableFormData.specificDate || undefined
      };
      setTimetables((prev) => [...prev, newEntry]);
      triggerSuccess(`Scheduled "${newEntry.subject}" for ${newEntry.roomNumber} on ${newEntry.dayOfWeek}!`);
    }

    setShowTimetableModal(false);
  };

  // Immediate in-app delete timetable execution
  const executeDeleteTimetable = (entryId: string) => {
    setTimetables((prev) => prev.filter((t) => t.id !== entryId));
    setDeleteTimetableTarget(null);
    triggerSuccess('Timetable entry deleted successfully.');
  };

  // Filtered timetable list
  const filteredTimetableList = timetables.filter((t) => {
    if (timetableFilterRoom === 'ALL') return true;
    return t.classroomId === timetableFilterRoom || t.roomNumber === timetableFilterRoom;
  });

  return (
    <div className="py-6 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6">
      
      {/* Top Banner */}
      <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2.5">
            <div className="p-2.5 bg-amber-500 text-white rounded-xl shadow-xs">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <div>
              <h1 className="text-2xl font-extrabold text-slate-900 tracking-tight">
                Administrator Control Panel
              </h1>
              <p className="text-xs text-slate-500 mt-0.5">
                Full authority to add, edit, and delete classroom specifications and timetable schedules.
              </p>
            </div>
          </div>
        </div>

        {/* Global Action buttons */}
        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={() => setShowResetConfirm(true)}
            className="flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-200 hover:bg-slate-50 text-slate-700 text-xs font-semibold transition-colors"
            title="Reset classrooms and timetable to default campus records"
          >
            <RotateCcw className="w-3.5 h-3.5 text-slate-500" />
            <span>Reset Demo Data</span>
          </button>

          <button
            onClick={() => setIsAdmin(false)}
            className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold transition-colors"
          >
            <span>Exit Admin Mode</span>
          </button>
        </div>
      </div>

      {/* Success Notification Banner */}
      {successBanner && (
        <div className="p-4 bg-emerald-50 border border-emerald-300 rounded-2xl text-emerald-900 text-xs sm:text-sm font-semibold flex items-center justify-between gap-2 shadow-xs transition-all animate-fade-in">
          <div className="flex items-center gap-2.5">
            <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
            <span>{successBanner}</span>
          </div>
          <button
            onClick={() => setSuccessBanner('')}
            className="p-1 text-emerald-700 hover:text-emerald-950 rounded-md"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Navigation Tabs */}
      <div className="flex border-b border-slate-200 bg-white rounded-t-2xl px-4 pt-2 gap-2 text-xs sm:text-sm font-bold">
        <button
          onClick={() => setActiveTab('classrooms')}
          className={`py-3 px-4 border-b-2 transition-all flex items-center gap-2 ${
            activeTab === 'classrooms'
              ? 'border-blue-600 text-blue-600'
              : 'border-transparent text-slate-500 hover:text-slate-900'
          }`}
        >
          <Building2 className="w-4 h-4" />
          <span>Classroom Management ({classrooms.length})</span>
        </button>

        <button
          onClick={() => setActiveTab('timetables')}
          className={`py-3 px-4 border-b-2 transition-all flex items-center gap-2 ${
            activeTab === 'timetables'
              ? 'border-blue-600 text-blue-600'
              : 'border-transparent text-slate-500 hover:text-slate-900'
          }`}
        >
          <Calendar className="w-4 h-4" />
          <span>Timetable Schedules ({timetables.length})</span>
        </button>

        <button
          onClick={() => setActiveTab('clashTester')}
          className={`py-3 px-4 border-b-2 transition-all flex items-center gap-2 ${
            activeTab === 'clashTester'
              ? 'border-rose-600 text-rose-600'
              : 'border-transparent text-slate-500 hover:text-slate-900'
          }`}
        >
          <AlertTriangle className="w-4 h-4 text-rose-500" />
          <span>Overlap Clash Simulator</span>
        </button>
      </div>

      {/* ================================================================ */}
      {/* TAB 1: CLASSROOM MANAGEMENT (Add, Edit, Delete)                   */}
      {/* ================================================================ */}
      {activeTab === 'classrooms' && (
        <div className="bg-white rounded-b-2xl border-x border-b border-slate-200 p-5 space-y-4 shadow-xs">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-2 border-b border-slate-100">
            <div>
              <h2 className="text-base font-extrabold text-slate-900">Registered Campus Classrooms</h2>
              <p className="text-xs text-slate-500">
                Click <span className="font-bold text-blue-600">"Edit"</span> to modify specifications or <span className="font-bold text-rose-600">"Delete"</span> to remove any classroom.
              </p>
            </div>

            <button
              onClick={handleOpenAddRoom}
              className="px-4 py-2.5 bg-blue-600 hover:bg-blue-700 active:bg-blue-800 text-white rounded-xl text-xs font-bold flex items-center gap-1.5 shadow-md shadow-blue-500/20 transition-all self-start sm:self-auto"
            >
              <Plus className="w-4 h-4" />
              <span>Add New Classroom</span>
            </button>
          </div>

          <div className="overflow-x-auto border border-slate-200 rounded-xl">
            <table className="w-full text-left text-xs sm:text-sm">
              <thead className="bg-slate-50 text-slate-600 font-bold uppercase text-[11px] border-b border-slate-200">
                <tr>
                  <th className="p-3">Room Number</th>
                  <th className="p-3">Building & Floor</th>
                  <th className="p-3">Type</th>
                  <th className="p-3">Capacity</th>
                  <th className="p-3">Condition Status</th>
                  <th className="p-3">Facilities</th>
                  <th className="p-3 text-right">Admin Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {classrooms.map((room) => {
                  const scheduleCount = timetables.filter(
                    (t) => t.classroomId === room.id || t.roomNumber === room.roomNumber
                  ).length;

                  return (
                    <tr key={room.id} className="hover:bg-slate-50/80 transition-colors">
                      <td className="p-3 whitespace-nowrap">
                        <div className="font-extrabold text-slate-900 text-sm">{room.roomNumber}</div>
                        <div className="text-[11px] text-slate-400">{scheduleCount} scheduled classes</div>
                      </td>

                      <td className="p-3 text-slate-700 whitespace-nowrap">
                        <div className="font-semibold">{room.buildingName}</div>
                        <div className="text-[11px] text-slate-500">Floor {room.floor}</div>
                      </td>

                      <td className="p-3 text-slate-700 font-medium">
                        {room.type}
                      </td>

                      <td className="p-3 font-mono font-bold text-slate-800">
                        {room.capacity} seats
                      </td>

                      <td className="p-3 whitespace-nowrap">
                        <span
                          className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-extrabold ${
                            room.condition === 'Operational'
                              ? 'bg-emerald-100 text-emerald-800'
                              : room.condition === 'Maintenance'
                              ? 'bg-amber-100 text-amber-800'
                              : 'bg-rose-100 text-rose-800'
                          }`}
                        >
                          {room.condition}
                        </span>
                      </td>

                      <td className="p-3 text-xs text-slate-600 max-w-xs truncate">
                        {room.facilities.length > 0 ? room.facilities.join(', ') : 'None listed'}
                      </td>

                      {/* Prominent Edit and Working Delete Buttons */}
                      <td className="p-3 text-right whitespace-nowrap">
                        <div className="flex items-center justify-end gap-2">
                          
                          {/* EDIT BUTTON */}
                          <button
                            onClick={() => handleOpenEditRoom(room)}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-blue-50 hover:bg-blue-100 text-blue-700 rounded-lg text-xs font-bold border border-blue-200 transition-colors"
                            title="Edit Classroom Details"
                          >
                            <Edit3 className="w-3.5 h-3.5" />
                            <span>Edit</span>
                          </button>

                          {/* DELETE BUTTON */}
                          <button
                            onClick={() => setDeleteRoomTarget(room)}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-rose-50 hover:bg-rose-100 text-rose-700 rounded-lg text-xs font-bold border border-rose-200 transition-colors"
                            title="Delete Classroom"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                            <span>Delete</span>
                          </button>

                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ================================================================ */}
      {/* TAB 2: TIMETABLE MANAGEMENT (Add, Edit, Delete)                   */}
      {/* ================================================================ */}
      {activeTab === 'timetables' && (
        <div className="bg-white rounded-b-2xl border-x border-b border-slate-200 p-5 space-y-4 shadow-xs">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-2 border-b border-slate-100">
            <div>
              <h2 className="text-base font-extrabold text-slate-900">Class Timetable Schedules</h2>
              <p className="text-xs text-slate-500">
                Manage occupied sessions. Overlapping schedules for the same classroom are strictly prevented.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <select
                value={timetableFilterRoom}
                onChange={(e) => setTimetableFilterRoom(e.target.value)}
                className="bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs font-semibold text-slate-700"
              >
                <option value="ALL">All Classrooms ({timetables.length})</option>
                {classrooms.map((c) => (
                  <option key={c.id} value={c.id}>{c.roomNumber} - {c.buildingName}</option>
                ))}
              </select>

              <button
                onClick={handleOpenAddTimetable}
                className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-bold flex items-center gap-1.5 shadow-md shadow-blue-500/20 transition-all"
              >
                <Plus className="w-4 h-4" />
                <span>Add Timetable Entry</span>
              </button>
            </div>
          </div>

          <div className="overflow-x-auto border border-slate-200 rounded-xl">
            <table className="w-full text-left text-xs sm:text-sm">
              <thead className="bg-slate-50 text-slate-600 font-bold uppercase text-[11px] border-b border-slate-200">
                <tr>
                  <th className="p-3">Room</th>
                  <th className="p-3">Subject</th>
                  <th className="p-3">Class / Batch</th>
                  <th className="p-3">Faculty</th>
                  <th className="p-3">Day of Week</th>
                  <th className="p-3">Time Window</th>
                  <th className="p-3">Type</th>
                  <th className="p-3 text-right">Admin Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredTimetableList.map((entry) => (
                  <tr key={entry.id} className="hover:bg-slate-50/80 transition-colors">
                    <td className="p-3 font-extrabold text-slate-900 whitespace-nowrap">
                      {entry.roomNumber}
                    </td>

                    <td className="p-3 font-bold text-slate-800">
                      {entry.subject}
                    </td>

                    <td className="p-3 text-slate-600">
                      {entry.className}
                    </td>

                    <td className="p-3 text-slate-600">
                      {entry.facultyName}
                    </td>

                    <td className="p-3 font-medium text-slate-700 whitespace-nowrap">
                      {entry.dayOfWeek}
                    </td>

                    <td className="p-3 font-mono text-xs font-bold text-blue-700 whitespace-nowrap">
                      {formatTime12h(entry.startTime)} &ndash; {formatTime12h(entry.endTime)}
                    </td>

                    <td className="p-3 whitespace-nowrap">
                      <span className="bg-slate-100 text-slate-700 px-2 py-0.5 rounded-md text-xs font-semibold">
                        {entry.sessionType || 'Lecture'}
                      </span>
                    </td>

                    <td className="p-3 text-right whitespace-nowrap">
                      <div className="flex items-center justify-end gap-2">
                        {/* Edit Timetable Entry */}
                        <button
                          onClick={() => handleOpenEditTimetable(entry)}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 bg-blue-50 hover:bg-blue-100 text-blue-700 rounded-lg text-xs font-bold border border-blue-200 transition-colors"
                          title="Edit Schedule Entry"
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                          <span>Edit</span>
                        </button>

                        {/* Delete Timetable Entry */}
                        <button
                          onClick={() => setDeleteTimetableTarget(entry)}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 bg-rose-50 hover:bg-rose-100 text-rose-700 rounded-lg text-xs font-bold border border-rose-200 transition-colors"
                          title="Delete Schedule Entry"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          <span>Delete</span>
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ================================================================ */}
      {/* TAB 3: OVERLAP CLASH TESTER (Without window.alert!)               */}
      {/* ================================================================ */}
      {activeTab === 'clashTester' && (
        <div className="bg-white rounded-b-2xl border-x border-b border-slate-200 p-6 space-y-6 shadow-xs">
          <div className="space-y-1">
            <div className="flex items-center gap-2 text-rose-600 font-extrabold text-base">
              <AlertTriangle className="w-5 h-5" />
              <span>Timetable Overlap Prevention Engine</span>
            </div>
            <p className="text-xs sm:text-sm text-slate-600">
              The detection system enforces: <code>(New_Start &lt; Existing_End) AND (New_End &gt; Existing_Start)</code> for the same classroom and day.
            </p>
          </div>

          {/* Interactive in-app feedback box for simulator */}
          {simulatorResult && (
            <div
              className={`p-4 rounded-xl border flex items-start gap-3 animate-fade-in ${
                simulatorResult.hasClash
                  ? 'bg-rose-50 border-rose-300 text-rose-900'
                  : 'bg-emerald-50 border-emerald-300 text-emerald-900'
              }`}
            >
              {simulatorResult.hasClash ? (
                <AlertTriangle className="w-5 h-5 text-rose-600 shrink-0 mt-0.5" />
              ) : (
                <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
              )}
              <div className="space-y-1">
                <div className="font-extrabold text-sm">
                  {simulatorResult.scenarioName}: {simulatorResult.hasClash ? 'BLOCKED BY CLASH GUARD' : 'ALLOWED'}
                </div>
                <div className="text-xs leading-relaxed">
                  {simulatorResult.message}
                </div>
              </div>
            </div>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Live simulator card */}
            <div className="bg-slate-50 rounded-2xl border border-slate-200 p-5 space-y-4">
              <h3 className="font-bold text-slate-900 text-sm">Conflict Simulation Sandbox</h3>

              <div className="text-xs text-slate-600 space-y-1 bg-white p-3 rounded-xl border border-slate-200">
                <div><span className="font-bold text-slate-800">Anchor Booking:</span> LH-101</div>
                <div><span className="font-bold text-slate-800">Existing Class:</span> Data Structures & Algorithms</div>
                <div><span className="font-bold text-slate-800">Scheduled:</span> Monday, 09:00 AM &ndash; 10:30 AM</div>
              </div>

              <div className="space-y-2">
                <span className="text-xs font-bold text-slate-700">Click to Test Overlap Collision:</span>
                
                <div className="flex flex-col gap-2">
                  <button
                    onClick={() => {
                      const check = checkTimetableClash(
                        {
                          classroomId: classrooms[0]?.id || 'room-1',
                          dayOfWeek: 'Monday',
                          startTime: '09:30',
                          endTime: '11:00'
                        },
                        timetables
                      );
                      setSimulatorResult({
                        scenarioName: 'Scenario A (09:30 - 11:00 AM)',
                        hasClash: check.hasClash,
                        message: check.reason || 'No clash found.'
                      });
                    }}
                    className="p-3 text-left rounded-xl bg-white border border-rose-200 hover:bg-rose-50 text-xs transition-colors"
                  >
                    <div className="font-bold text-rose-700">Scenario A: Partial Overlap (09:30 &ndash; 11:00 AM)</div>
                    <div className="text-slate-500 text-[11px]">Starts while 09:00-10:30 lecture is running. Clash guard catches it!</div>
                  </button>

                  <button
                    onClick={() => {
                      const check = checkTimetableClash(
                        {
                          classroomId: classrooms[0]?.id || 'room-1',
                          dayOfWeek: 'Monday',
                          startTime: '09:15',
                          endTime: '10:00'
                        },
                        timetables
                      );
                      setSimulatorResult({
                        scenarioName: 'Scenario B (09:15 - 10:00 AM)',
                        hasClash: check.hasClash,
                        message: check.reason || 'No clash found.'
                      });
                    }}
                    className="p-3 text-left rounded-xl bg-white border border-rose-200 hover:bg-rose-50 text-xs transition-colors"
                  >
                    <div className="font-bold text-rose-700">Scenario B: Inside Overlap (09:15 &ndash; 10:00 AM)</div>
                    <div className="text-slate-500 text-[11px]">Completely inside 09:00-10:30. Clash guard catches it!</div>
                  </button>

                  <button
                    onClick={() => {
                      const check = checkTimetableClash(
                        {
                          classroomId: classrooms[0]?.id || 'room-1',
                          dayOfWeek: 'Monday',
                          startTime: '10:30',
                          endTime: '11:00'
                        },
                        timetables
                      );
                      setSimulatorResult({
                        scenarioName: 'Scenario C: Adjacent Time (10:30 - 11:00 AM)',
                        hasClash: check.hasClash,
                        message: check.hasClash
                          ? (check.reason || 'Clash')
                          : 'Valid! 10:30 AM starts right when 09:00-10:30 ends and before 11:00 AM starts. No overlap.'
                      });
                    }}
                    className="p-3 text-left rounded-xl bg-white border border-emerald-200 hover:bg-emerald-50 text-xs transition-colors"
                  >
                    <div className="font-bold text-emerald-700">Scenario C: Adjacent Slot (10:30 &ndash; 11:00 AM) [Valid]</div>
                    <div className="text-slate-500 text-[11px]">Starts exactly as previous class finishes. Allowed without clash.</div>
                  </button>
                </div>
              </div>
            </div>

            {/* Explanation card */}
            <div className="bg-slate-900 text-white rounded-2xl p-6 space-y-4">
              <h3 className="font-bold text-sm text-blue-400 flex items-center gap-2">
                <ShieldCheck className="w-4 h-4 text-emerald-400" />
                <span>Django ORM & Frontend Validation Sync</span>
              </h3>
              <p className="text-xs text-slate-300 leading-relaxed">
                In production, this check is enforced at both the <strong>Frontend UI layer</strong> (instant user feedback) and in the <strong>Django Model <code>clean()</code> method</strong> (server-side database integrity):
              </p>
              
              <pre className="bg-slate-950 p-3 rounded-xl text-[11px] font-mono text-emerald-400 overflow-x-auto border border-slate-800">
{`# classroom_app/models.py
def clean(self):
    clash = TimetableEntry.objects.filter(
        classroom=self.classroom,
        day_of_week=self.day_of_week,
        start_time__lt=self.end_time,
        end_time__gt=self.start_time
    ).first()
    if clash:
        raise ValidationError("Timetable clash!")`}
              </pre>

              <div className="text-xs text-slate-400">
                This guarantees zero scheduling overlaps or classroom double-booking on MySQL.
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ================================================================ */}
      {/* MODAL: ADD / EDIT CLASSROOM                                       */}
      {/* ================================================================ */}
      {showRoomModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-lg w-full p-6 shadow-2xl border border-slate-200 animate-scale-in max-h-[90vh] overflow-y-auto">
            <div className="flex items-start justify-between pb-3 border-b border-slate-100">
              <div>
                <h3 className="text-lg font-extrabold text-slate-900">
                  {editingRoomId ? `Edit Classroom: ${roomFormData.roomNumber}` : 'Add New Classroom'}
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Update classroom number, building, seating capacity, condition, and facilities.
                </p>
              </div>
              <button
                onClick={() => setShowRoomModal(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {roomFormError && (
              <div className="mt-4 p-3 bg-rose-50 border border-rose-200 text-rose-700 text-xs font-semibold rounded-xl flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 text-rose-500 shrink-0" />
                <span>{roomFormError}</span>
              </div>
            )}

            <form onSubmit={handleSaveClassroom} className="mt-4 space-y-3.5 text-xs">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Room Number *</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. LH-205"
                    value={roomFormData.roomNumber}
                    onChange={(e) => setRoomFormData({ ...roomFormData, roomNumber: e.target.value })}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-slate-900 font-bold focus:bg-white focus:outline-hidden focus:ring-2 focus:ring-blue-500"
                  />
                </div>

                <div>
                  <label className="block font-bold text-slate-700 mb-1">Seating Capacity *</label>
                  <input
                    type="number"
                    min={1}
                    required
                    value={roomFormData.capacity}
                    onChange={(e) => setRoomFormData({ ...roomFormData, capacity: Number(e.target.value) })}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-slate-900 font-semibold focus:bg-white focus:outline-hidden focus:ring-2 focus:ring-blue-500"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Building Name *</label>
                  <input
                    type="text"
                    required
                    value={roomFormData.buildingName}
                    onChange={(e) => setRoomFormData({ ...roomFormData, buildingName: e.target.value })}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-slate-900 focus:bg-white focus:outline-hidden focus:ring-2 focus:ring-blue-500"
                  />
                </div>

                <div>
                  <label className="block font-bold text-slate-700 mb-1">Floor Number *</label>
                  <input
                    type="number"
                    min={0}
                    required
                    value={roomFormData.floor}
                    onChange={(e) => setRoomFormData({ ...roomFormData, floor: Number(e.target.value) })}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-slate-900 focus:bg-white focus:outline-hidden focus:ring-2 focus:ring-blue-500"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Room Type</label>
                  <select
                    value={roomFormData.type}
                    onChange={(e) => setRoomFormData({ ...roomFormData, type: e.target.value as RoomType })}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-slate-900 focus:outline-hidden focus:ring-2 focus:ring-blue-500 font-medium"
                  >
                    {ROOM_TYPES.map((t) => (
                      <option key={t} value={t}>{t}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block font-bold text-slate-700 mb-1">Condition Status</label>
                  <select
                    value={roomFormData.condition}
                    onChange={(e) => setRoomFormData({ ...roomFormData, condition: e.target.value as RoomCondition })}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-slate-900 focus:outline-hidden focus:ring-2 focus:ring-blue-500 font-medium"
                  >
                    <option value="Operational">Operational (Active)</option>
                    <option value="Maintenance">Under Maintenance (Unknown)</option>
                    <option value="Closed">Closed / Inactive</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">Facilities (comma-separated)</label>
                <input
                  type="text"
                  placeholder="Projector, Air Conditioning, Smart Board, Wi-Fi"
                  value={roomFormData.facilities}
                  onChange={(e) => setRoomFormData({ ...roomFormData, facilities: e.target.value })}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-slate-900 focus:bg-white focus:outline-hidden focus:ring-2 focus:ring-blue-500"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">Department</label>
                <input
                  type="text"
                  placeholder="e.g. Computer Science & Engineering"
                  value={roomFormData.department}
                  onChange={(e) => setRoomFormData({ ...roomFormData, department: e.target.value })}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-slate-900 focus:bg-white focus:outline-hidden focus:ring-2 focus:ring-blue-500"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">Notes / Maintenance Description</label>
                <textarea
                  rows={2}
                  placeholder="Notes about room equipment, projector servicing, etc."
                  value={roomFormData.notes}
                  onChange={(e) => setRoomFormData({ ...roomFormData, notes: e.target.value })}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-slate-900 focus:bg-white focus:outline-hidden focus:ring-2 focus:ring-blue-500"
                />
              </div>

              <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setShowRoomModal(false)}
                  className="px-4 py-2 border border-slate-200 hover:bg-slate-100 text-slate-700 font-semibold rounded-xl"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-xl shadow-xs"
                >
                  {editingRoomId ? 'Save Changes' : 'Create Classroom'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ================================================================ */}
      {/* MODAL: ADD / EDIT TIMETABLE ENTRY                                 */}
      {/* ================================================================ */}
      {showTimetableModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-lg w-full p-6 shadow-2xl border border-slate-200 animate-scale-in max-h-[90vh] overflow-y-auto">
            <div className="flex items-start justify-between pb-3 border-b border-slate-100">
              <div>
                <h3 className="text-lg font-extrabold text-slate-900">
                  {editingTimetableId ? 'Edit Timetable Schedule' : 'Add Timetable Schedule'}
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Overlapping time slots for the same room will be flagged and rejected.
                </p>
              </div>
              <button
                onClick={() => setShowTimetableModal(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {timetableFormError && (
              <div className="mt-4 p-3 bg-rose-50 border border-rose-300 text-rose-800 text-xs font-semibold rounded-xl flex items-start gap-2">
                <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
                <div>
                  <span className="font-bold block">Scheduling Conflict:</span>
                  {timetableFormError}
                </div>
              </div>
            )}

            <form onSubmit={handleSaveTimetable} className="mt-4 space-y-3.5 text-xs">
              <div>
                <label className="block font-bold text-slate-700 mb-1">Classroom *</label>
                <select
                  required
                  value={timetableFormData.classroomId}
                  onChange={(e) => setTimetableFormData({ ...timetableFormData, classroomId: e.target.value })}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-slate-900 font-bold focus:outline-hidden focus:ring-2 focus:ring-blue-500"
                >
                  {classrooms.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.roomNumber} &mdash; {c.buildingName} ({c.type})
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Subject Name *</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Operating Systems"
                    value={timetableFormData.subject}
                    onChange={(e) => setTimetableFormData({ ...timetableFormData, subject: e.target.value })}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-slate-900 focus:bg-white focus:outline-hidden focus:ring-2 focus:ring-blue-500 font-medium"
                  />
                </div>

                <div>
                  <label className="block font-bold text-slate-700 mb-1">Class / Batch *</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. CS-3A"
                    value={timetableFormData.className}
                    onChange={(e) => setTimetableFormData({ ...timetableFormData, className: e.target.value })}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-slate-900 focus:bg-white focus:outline-hidden focus:ring-2 focus:ring-blue-500 font-medium"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Faculty / Instructor</label>
                  <input
                    type="text"
                    placeholder="e.g. Dr. Alan Turing"
                    value={timetableFormData.facultyName}
                    onChange={(e) => setTimetableFormData({ ...timetableFormData, facultyName: e.target.value })}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-slate-900 focus:bg-white focus:outline-hidden focus:ring-2 focus:ring-blue-500"
                  />
                </div>

                <div>
                  <label className="block font-bold text-slate-700 mb-1">Session Type</label>
                  <select
                    value={timetableFormData.sessionType}
                    onChange={(e) =>
                      setTimetableFormData({
                        ...timetableFormData,
                        sessionType: e.target.value as any
                      })
                    }
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-slate-900 focus:outline-hidden focus:ring-2 focus:ring-blue-500"
                  >
                    <option value="Lecture">Lecture</option>
                    <option value="Lab">Lab Practical</option>
                    <option value="Tutorial">Tutorial</option>
                    <option value="Seminar">Seminar</option>
                    <option value="Exam">Examination</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Day of Week</label>
                  <select
                    value={timetableFormData.dayOfWeek}
                    onChange={(e) => setTimetableFormData({ ...timetableFormData, dayOfWeek: e.target.value as DayOfWeek })}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-slate-900 font-medium focus:outline-hidden focus:ring-2 focus:ring-blue-500"
                  >
                    {DAYS.map((d) => (
                      <option key={d} value={d}>{d}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block font-bold text-slate-700 mb-1">Specific Date (Optional)</label>
                  <input
                    type="date"
                    value={timetableFormData.specificDate}
                    onChange={(e) => setTimetableFormData({ ...timetableFormData, specificDate: e.target.value })}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-slate-900 focus:outline-hidden focus:ring-2 focus:ring-blue-500"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Start Time *</label>
                  <input
                    type="time"
                    required
                    value={timetableFormData.startTime}
                    onChange={(e) => setTimetableFormData({ ...timetableFormData, startTime: e.target.value })}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-slate-900 focus:outline-hidden focus:ring-2 focus:ring-blue-500 font-mono font-bold"
                  />
                </div>

                <div>
                  <label className="block font-bold text-slate-700 mb-1">End Time *</label>
                  <input
                    type="time"
                    required
                    value={timetableFormData.endTime}
                    onChange={(e) => setTimetableFormData({ ...timetableFormData, endTime: e.target.value })}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-slate-900 focus:outline-hidden focus:ring-2 focus:ring-blue-500 font-mono font-bold"
                  />
                </div>
              </div>

              <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setShowTimetableModal(false)}
                  className="px-4 py-2 border border-slate-200 hover:bg-slate-100 text-slate-700 font-semibold rounded-xl"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-xl shadow-xs"
                >
                  {editingTimetableId ? 'Save Schedule' : 'Schedule Timetable'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ================================================================ */}
      {/* IN-APP CONFIRMATION MODAL: DELETE CLASSROOM                      */}
      {/* ================================================================ */}
      {deleteRoomTarget && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl border border-slate-200 animate-scale-in space-y-4">
            <div className="w-12 h-12 rounded-2xl bg-rose-100 text-rose-600 flex items-center justify-center">
              <Trash2 className="w-6 h-6" />
            </div>

            <div>
              <h3 className="text-lg font-extrabold text-slate-900">
                Delete Classroom "{deleteRoomTarget.roomNumber}"?
              </h3>
              <p className="text-xs sm:text-sm text-slate-600 mt-1.5 leading-relaxed">
                Are you sure you want to delete <strong>{deleteRoomTarget.roomNumber}</strong> ({deleteRoomTarget.buildingName})? 
                This will permanently delete this classroom along with all its scheduled timetable entries from the database.
              </p>
            </div>

            <div className="flex items-center justify-end gap-2.5 pt-2 border-t border-slate-100">
              <button
                type="button"
                onClick={() => setDeleteRoomTarget(null)}
                className="px-4 py-2 border border-slate-200 hover:bg-slate-100 text-slate-700 font-semibold text-xs rounded-xl transition-colors"
              >
                No, Keep Classroom
              </button>
              <button
                type="button"
                onClick={() => executeDeleteClassroom(deleteRoomTarget.id, deleteRoomTarget.roomNumber)}
                className="px-4 py-2 bg-rose-600 hover:bg-rose-700 text-white font-bold text-xs rounded-xl shadow-md shadow-rose-500/20 transition-all"
              >
                Yes, Delete Classroom
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ================================================================ */}
      {/* IN-APP CONFIRMATION MODAL: DELETE TIMETABLE ENTRY                */}
      {/* ================================================================ */}
      {deleteTimetableTarget && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl border border-slate-200 animate-scale-in space-y-4">
            <div className="w-12 h-12 rounded-2xl bg-rose-100 text-rose-600 flex items-center justify-center">
              <Trash2 className="w-6 h-6" />
            </div>

            <div>
              <h3 className="text-lg font-extrabold text-slate-900">
                Delete Timetable Entry?
              </h3>
              <p className="text-xs sm:text-sm text-slate-600 mt-1.5 leading-relaxed">
                Remove schedule for <strong>"{deleteTimetableTarget.subject}"</strong> ({deleteTimetableTarget.roomNumber} &bull; {deleteTimetableTarget.dayOfWeek} {formatTime12h(deleteTimetableTarget.startTime)}-{formatTime12h(deleteTimetableTarget.endTime)})?
              </p>
            </div>

            <div className="flex items-center justify-end gap-2.5 pt-2 border-t border-slate-100">
              <button
                type="button"
                onClick={() => setDeleteTimetableTarget(null)}
                className="px-4 py-2 border border-slate-200 hover:bg-slate-100 text-slate-700 font-semibold text-xs rounded-xl transition-colors"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => executeDeleteTimetable(deleteTimetableTarget.id)}
                className="px-4 py-2 bg-rose-600 hover:bg-rose-700 text-white font-bold text-xs rounded-xl shadow-md shadow-rose-500/20 transition-all"
              >
                Yes, Delete Entry
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ================================================================ */}
      {/* IN-APP CONFIRMATION MODAL: RESET DEMO DATA                       */}
      {/* ================================================================ */}
      {showResetConfirm && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl border border-slate-200 animate-scale-in space-y-4">
            <div className="w-12 h-12 rounded-2xl bg-amber-100 text-amber-700 flex items-center justify-center">
              <RotateCcw className="w-6 h-6" />
            </div>

            <div>
              <h3 className="text-lg font-extrabold text-slate-900">
                Reset to Default Campus Data?
              </h3>
              <p className="text-xs sm:text-sm text-slate-600 mt-1.5 leading-relaxed">
                This will reset all classrooms and timetable entries back to the standard sample dataset. Any custom classrooms you added will be reverted.
              </p>
            </div>

            <div className="flex items-center justify-end gap-2.5 pt-2 border-t border-slate-100">
              <button
                type="button"
                onClick={() => setShowResetConfirm(false)}
                className="px-4 py-2 border border-slate-200 hover:bg-slate-100 text-slate-700 font-semibold text-xs rounded-xl transition-colors"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  onResetData();
                  setShowResetConfirm(false);
                  triggerSuccess('All records reset to default university dataset.');
                }}
                className="px-4 py-2 bg-amber-600 hover:bg-amber-700 text-white font-bold text-xs rounded-xl shadow-md shadow-amber-500/20 transition-all"
              >
                Yes, Reset Everything
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
};
