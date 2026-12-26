import React, { useState, useMemo } from 'react';
import { 
  X, 
  DoorOpen, 
  Users, 
  Building2, 
  Layers, 
  CheckCircle2, 
  XCircle, 
  HelpCircle, 
  Calendar, 
  Clock, 
  BookOpen, 
  User, 
  Sparkles,
  Tag
} from 'lucide-react';
import { Classroom, TimetableEntry, DayOfWeek } from '../types';
import { 
  checkClassroomAvailability, 
  getTodayDateString, 
  getCurrentTimeString, 
  getDayOfWeekFromDate, 
  formatTime12h, 
  timeToMinutes 
} from '../utils/detectionEngine';

interface ClassroomDetailModalProps {
  classroom: Classroom | null;
  onClose: () => void;
  timetables: TimetableEntry[];
  onEditClassroom?: (room: Classroom) => void;
}

const DAYS: DayOfWeek[] = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];

export const ClassroomDetailModal: React.FC<ClassroomDetailModalProps> = ({
  classroom,
  onClose,
  timetables,
  onEditClassroom
}) => {
  if (!classroom) return null;

  const [activeDay, setActiveDay] = useState<DayOfWeek>('Monday');
  const [testTime, setTestTime] = useState<string>('10:00');

  // Compute test availability
  const availability = useMemo(() => {
    return checkClassroomAvailability(classroom, timetables, activeDay, testTime);
  }, [classroom, timetables, activeDay, testTime]);

  // Schedules for active day
  const daySchedules = useMemo(() => {
    return timetables
      .filter((t) => (t.classroomId === classroom.id || t.roomNumber === classroom.roomNumber) && t.dayOfWeek === activeDay)
      .sort((a, b) => timeToMinutes(a.startTime) - timeToMinutes(b.endTime));
  }, [classroom, timetables, activeDay]);

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-white rounded-3xl max-w-2xl w-full max-h-[92vh] overflow-y-auto shadow-2xl border border-slate-200 animate-scale-in flex flex-col">
        
        {/* Modal Header */}
        <div className="p-6 border-b border-slate-100 flex items-start justify-between bg-slate-50/70 rounded-t-3xl">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <span className="text-xs font-bold uppercase tracking-wider text-blue-600 bg-blue-50 px-2.5 py-0.5 rounded-md border border-blue-200">
                {classroom.type}
              </span>
              <span
                className={`text-xs font-bold px-2 py-0.5 rounded-md ${
                  classroom.condition === 'Operational'
                    ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                    : 'bg-amber-50 text-amber-700 border border-amber-200'
                }`}
              >
                {classroom.condition}
              </span>
            </div>

            <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
              Classroom {classroom.roomNumber}
            </h2>

            <div className="flex flex-wrap items-center gap-3 text-xs text-slate-500 font-medium">
              <span className="flex items-center gap-1">
                <Building2 className="w-3.5 h-3.5 text-slate-400" />
                <span>{classroom.buildingName}</span>
              </span>
              <span>&bull;</span>
              <span className="flex items-center gap-1">
                <Layers className="w-3.5 h-3.5 text-slate-400" />
                <span>Floor {classroom.floor}</span>
              </span>
              <span>&bull;</span>
              <span className="flex items-center gap-1">
                <Users className="w-3.5 h-3.5 text-slate-400" />
                <span>{classroom.capacity} Seats</span>
              </span>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-2 rounded-xl text-slate-400 hover:text-slate-700 hover:bg-slate-200/60 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Modal Body */}
        <div className="p-6 space-y-6">
          
          {/* Facilities Pill Badges */}
          <div className="space-y-2">
            <h4 className="text-xs font-bold text-slate-500 uppercase tracking-wider">
              Equipped Facilities
            </h4>
            <div className="flex flex-wrap gap-1.5">
              {classroom.facilities.map((fac, idx) => (
                <span
                  key={idx}
                  className="px-2.5 py-1 rounded-lg bg-slate-100 border border-slate-200/80 text-slate-700 text-xs font-medium"
                >
                  {fac}
                </span>
              ))}
            </div>
            {classroom.notes && (
              <p className="text-xs text-slate-500 italic pt-1">
                Note: {classroom.notes}
              </p>
            )}
          </div>

          {/* Quick Check Bar */}
          <div className="bg-slate-50 rounded-2xl border border-slate-200 p-4 space-y-3">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
              <span className="font-bold text-slate-700">Check Availability at Time:</span>

              <div className="flex items-center gap-2">
                <input
                  type="time"
                  value={testTime}
                  onChange={(e) => setTestTime(e.target.value)}
                  className="bg-white border border-slate-200 rounded-lg px-2.5 py-1 font-mono text-slate-800 font-bold"
                />
                <button
                  onClick={() => setTestTime(getCurrentTimeString())}
                  className="px-2.5 py-1 bg-slate-200 hover:bg-slate-300 text-slate-700 rounded-lg font-semibold"
                >
                  Now
                </button>
              </div>
            </div>

            {/* Test Result Ribbon */}
            <div
              className={`p-3 rounded-xl border flex items-center justify-between gap-2 text-xs font-bold ${
                availability.status === 'AVAILABLE'
                  ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                  : availability.status === 'OCCUPIED'
                  ? 'bg-rose-50 text-rose-800 border-rose-200'
                  : 'bg-amber-50 text-amber-800 border-amber-200'
              }`}
            >
              <div className="flex items-center gap-2">
                {availability.status === 'AVAILABLE' && <CheckCircle2 className="w-4 h-4 text-emerald-600" />}
                {availability.status === 'OCCUPIED' && <XCircle className="w-4 h-4 text-rose-600" />}
                {availability.status === 'UNKNOWN' && <HelpCircle className="w-4 h-4 text-amber-600" />}
                <span>
                  Status at {formatTime12h(testTime)}: {availability.status}
                </span>
              </div>
              <span className="font-normal text-[11px] truncate max-w-xs">
                {availability.statusReason}
              </span>
            </div>
          </div>

          {/* Day of week tabs & Timetable List */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <h4 className="text-xs font-bold text-slate-500 uppercase tracking-wider">
                Weekly Class Timetable
              </h4>
              <span className="text-[11px] text-slate-400">
                {daySchedules.length} classes on {activeDay}
              </span>
            </div>

            {/* Day Selector pills */}
            <div className="flex overflow-x-auto gap-1 pb-1 text-xs">
              {DAYS.map((d) => (
                <button
                  key={d}
                  onClick={() => setActiveDay(d)}
                  className={`px-3 py-1.5 rounded-lg font-bold whitespace-nowrap transition-colors ${
                    activeDay === d
                      ? 'bg-blue-600 text-white shadow-xs'
                      : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                  }`}
                >
                  {d}
                </button>
              ))}
            </div>

            {/* Timetable Items */}
            <div className="space-y-2 max-h-56 overflow-y-auto pr-1">
              {daySchedules.length === 0 ? (
                <div className="p-6 text-center bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-500">
                  No classes scheduled on {activeDay}. This room remains empty all day!
                </div>
              ) : (
                daySchedules.map((entry) => (
                  <div
                    key={entry.id}
                    className="p-3 bg-white border border-slate-200 rounded-xl flex items-center justify-between gap-3 text-xs hover:border-slate-300 transition-colors"
                  >
                    <div className="space-y-0.5">
                      <div className="font-bold text-slate-900 text-sm">{entry.subject}</div>
                      <div className="text-slate-500 flex items-center gap-2">
                        <span>{entry.className}</span>
                        <span>&bull;</span>
                        <span className="flex items-center gap-1">
                          <User className="w-3 h-3 text-slate-400" />
                          <span>{entry.facultyName}</span>
                        </span>
                      </div>
                    </div>

                    <div className="text-right shrink-0">
                      <span className="font-mono font-bold text-blue-700 bg-blue-50 px-2 py-0.5 rounded-md border border-blue-200">
                        {formatTime12h(entry.startTime)} &ndash; {formatTime12h(entry.endTime)}
                      </span>
                      <div className="text-[10px] text-slate-400 mt-1 uppercase font-semibold">
                        {entry.sessionType || 'Lecture'}
                      </div>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>

        </div>

        {/* Modal Footer */}
        <div className="p-4 border-t border-slate-100 bg-slate-50/50 flex items-center justify-between rounded-b-3xl">
          {onEditClassroom ? (
            <button
              onClick={() => {
                onClose();
                onEditClassroom(classroom);
              }}
              className="px-4 py-2 bg-blue-50 hover:bg-blue-100 text-blue-700 border border-blue-200 text-xs font-bold rounded-xl transition-colors inline-flex items-center gap-1.5"
            >
              <span>Edit Classroom in Admin</span>
            </button>
          ) : <div />}

          <button
            onClick={onClose}
            className="px-5 py-2 bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold rounded-xl transition-colors"
          >
            Close Details
          </button>
        </div>

      </div>
    </div>
  );
};
