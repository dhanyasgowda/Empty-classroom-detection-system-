import React, { useState, useMemo } from 'react';
import { 
  CalendarDays, 
  Clock, 
  DoorOpen, 
  Users, 
  ChevronLeft, 
  ChevronRight, 
  Info,
  Layers,
  Sparkles
} from 'lucide-react';
import { Classroom, TimetableEntry, DayOfWeek } from '../types';
import { timeToMinutes, formatTime12h } from '../utils/detectionEngine';

interface TimetableMatrixProps {
  classrooms: Classroom[];
  timetables: TimetableEntry[];
  onSelectClassroom: (room: Classroom) => void;
}

const DAYS: DayOfWeek[] = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'];
const TIME_SLOTS = [
  { start: '08:00', end: '09:00', label: '08:00 AM' },
  { start: '09:00', end: '10:00', label: '09:00 AM' },
  { start: '10:00', end: '11:00', label: '10:00 AM' },
  { start: '11:00', end: '12:00', label: '11:00 AM' },
  { start: '12:00', end: '13:00', label: '12:00 PM (Lunch)' },
  { start: '13:00', end: '14:00', label: '01:00 PM' },
  { start: '14:00', end: '15:00', label: '02:00 PM' },
  { start: '15:00', end: '16:00', label: '03:00 PM' },
  { start: '16:00', end: '17:00', label: '04:00 PM' },
];

export const TimetableMatrix: React.FC<TimetableMatrixProps> = ({
  classrooms,
  timetables,
  onSelectClassroom
}) => {
  const [selectedRoomId, setSelectedRoomId] = useState<string>(classrooms[0]?.id || '');
  const [activeDay, setActiveDay] = useState<DayOfWeek>('Monday');
  const [matrixMode, setMatrixMode] = useState<'byRoom' | 'byDay'>('byRoom');

  const selectedClassroom = useMemo(() => {
    return classrooms.find((c) => c.id === selectedRoomId) || classrooms[0];
  }, [classrooms, selectedRoomId]);

  return (
    <div className="py-6 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6">
      
      {/* Header */}
      <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900 tracking-tight flex items-center gap-2">
            <CalendarDays className="w-6 h-6 text-blue-600" />
            <span>Interactive Timetable Matrix</span>
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 mt-1">
            Visual weekly occupancy grid. Green blocks indicate empty rooms; blue/rose blocks show occupied classes.
          </p>
        </div>

        {/* Mode Toggle & Selectors */}
        <div className="flex flex-wrap items-center gap-2.5">
          <div className="flex bg-slate-100 p-1 rounded-xl text-xs font-semibold">
            <button
              onClick={() => setMatrixMode('byRoom')}
              className={`px-3 py-1.5 rounded-lg transition-all ${
                matrixMode === 'byRoom' ? 'bg-white text-blue-700 shadow-xs' : 'text-slate-600'
              }`}
            >
              Room Schedule (Weekly)
            </button>
            <button
              onClick={() => setMatrixMode('byDay')}
              className={`px-3 py-1.5 rounded-lg transition-all ${
                matrixMode === 'byDay' ? 'bg-white text-blue-700 shadow-xs' : 'text-slate-600'
              }`}
            >
              All Rooms (Day Heatmap)
            </button>
          </div>

          {matrixMode === 'byRoom' ? (
            <select
              value={selectedRoomId}
              onChange={(e) => setSelectedRoomId(e.target.value)}
              className="bg-white border border-slate-200 rounded-xl px-3 py-2 text-xs font-bold text-slate-800 focus:outline-hidden focus:ring-2 focus:ring-blue-500"
            >
              {classrooms.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.roomNumber} - {c.buildingName} ({c.type})
                </option>
              ))}
            </select>
          ) : (
            <div className="flex items-center gap-1 bg-white border border-slate-200 rounded-xl p-1 text-xs">
              {DAYS.map((d) => (
                <button
                  key={d}
                  onClick={() => setActiveDay(d)}
                  className={`px-2.5 py-1 rounded-lg font-bold transition-colors ${
                    activeDay === d ? 'bg-blue-600 text-white' : 'text-slate-600 hover:bg-slate-100'
                  }`}
                >
                  {d.slice(0, 3)}
                </button>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* MATRIX VIEW 1: BY ROOM (Monday through Friday) */}
      {matrixMode === 'byRoom' && selectedClassroom && (
        <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-xs">
          
          {/* Room Banner */}
          <div className="p-4 bg-slate-50 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2 text-xs">
            <div className="flex items-center gap-3">
              <span className="text-base font-extrabold text-slate-900">{selectedClassroom.roomNumber}</span>
              <span className="text-slate-500">{selectedClassroom.buildingName} &bull; Floor {selectedClassroom.floor}</span>
              <span className="bg-blue-100 text-blue-800 px-2 py-0.5 rounded-md font-semibold">{selectedClassroom.type}</span>
              <span className="text-slate-500">{selectedClassroom.capacity} seats</span>
            </div>
            
            <div className="flex items-center gap-4 text-slate-500 font-medium">
              <span className="flex items-center gap-1.5">
                <span className="w-3 h-3 rounded-sm bg-emerald-100 border border-emerald-300"></span>
                <span>Empty / Free</span>
              </span>
              <span className="flex items-center gap-1.5">
                <span className="w-3 h-3 rounded-sm bg-blue-600"></span>
                <span>Class / Lecture</span>
              </span>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="bg-slate-100/70 border-b border-slate-200 text-slate-700 font-bold uppercase text-[11px]">
                  <th className="p-3 w-32 border-r border-slate-200">Time Slot</th>
                  {DAYS.map((day) => (
                    <th key={day} className="p-3 border-r border-slate-200 min-w-[150px]">
                      {day}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 font-medium">
                {TIME_SLOTS.map((slot) => {
                  const slotStartMin = timeToMinutes(slot.start);
                  const slotEndMin = timeToMinutes(slot.end);

                  return (
                    <tr key={slot.start} className="hover:bg-slate-50/50">
                      <td className="p-3 border-r border-slate-200 font-mono text-slate-600 bg-slate-50/40 whitespace-nowrap">
                        {slot.label}
                      </td>
                      {DAYS.map((day) => {
                        // Find matching entry
                        const entry = timetables.find((e) => {
                          if (e.classroomId !== selectedClassroom.id && e.roomNumber !== selectedClassroom.roomNumber) {
                            return false;
                          }
                          if (e.dayOfWeek !== day) return false;
                          const s = timeToMinutes(e.startTime);
                          const end = timeToMinutes(e.endTime);
                          return Math.max(s, slotStartMin) < Math.min(end, slotEndMin);
                        });

                        return (
                          <td key={day} className="p-2 border-r border-slate-200">
                            {entry ? (
                              <div className="p-2 rounded-lg bg-blue-50 border border-blue-200 text-blue-950 space-y-0.5 shadow-2xs">
                                <div className="font-extrabold text-[12px] truncate" title={entry.subject}>
                                  {entry.subject}
                                </div>
                                <div className="text-[11px] text-blue-700 font-semibold truncate">
                                  {entry.className}
                                </div>
                                <div className="text-[10px] text-slate-500 font-mono">
                                  {formatTime12h(entry.startTime)} &ndash; {formatTime12h(entry.endTime)}
                                </div>
                              </div>
                            ) : (
                              <div className="h-14 rounded-lg bg-emerald-50/50 border border-dashed border-emerald-200/80 p-2 flex flex-col justify-center items-center text-center text-emerald-700/80 hover:bg-emerald-100/60 transition-colors">
                                <span className="font-bold text-[11px]">Empty</span>
                                <span className="text-[9px] text-emerald-600/70">Available</span>
                              </div>
                            )}
                          </td>
                        );
                      })}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

        </div>
      )}

      {/* MATRIX VIEW 2: BY DAY (All rooms at once for selected day) */}
      {matrixMode === 'byDay' && (
        <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-xs">
          <div className="p-4 bg-slate-50 border-b border-slate-200 flex items-center justify-between text-xs">
            <span className="font-bold text-slate-800 text-sm">
              All Rooms Schedule for <span className="text-blue-600">{activeDay}</span>
            </span>
            <span className="text-slate-500">Scroll horizontally to inspect all campus classrooms</span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="bg-slate-100/70 border-b border-slate-200 text-slate-700 font-bold uppercase text-[11px]">
                  <th className="p-3 w-32 border-r border-slate-200 sticky left-0 bg-slate-100 z-10 shadow-xs">
                    Time Slot
                  </th>
                  {classrooms.map((room) => (
                    <th key={room.id} className="p-3 border-r border-slate-200 min-w-[170px]">
                      <div className="font-extrabold text-slate-900">{room.roomNumber}</div>
                      <div className="text-[10px] text-slate-500 font-normal">{room.type} ({room.capacity} seats)</div>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 font-medium">
                {TIME_SLOTS.map((slot) => {
                  const slotStartMin = timeToMinutes(slot.start);
                  const slotEndMin = timeToMinutes(slot.end);

                  return (
                    <tr key={slot.start} className="hover:bg-slate-50/50">
                      <td className="p-3 border-r border-slate-200 font-mono text-slate-600 bg-slate-50 sticky left-0 z-10 shadow-xs whitespace-nowrap">
                        {slot.label}
                      </td>
                      {classrooms.map((room) => {
                        const entry = timetables.find((e) => {
                          if (e.classroomId !== room.id && e.roomNumber !== room.roomNumber) return false;
                          if (e.dayOfWeek !== activeDay) return false;
                          const s = timeToMinutes(e.startTime);
                          const end = timeToMinutes(e.endTime);
                          return Math.max(s, slotStartMin) < Math.min(end, slotEndMin);
                        });

                        return (
                          <td key={room.id} className="p-2 border-r border-slate-200">
                            {entry ? (
                              <div className="p-2 rounded-lg bg-rose-50 border border-rose-200 text-rose-950 space-y-0.5">
                                <div className="font-bold text-[11px] truncate" title={entry.subject}>
                                  {entry.subject}
                                </div>
                                <div className="text-[10px] text-rose-700 truncate">
                                  {entry.className}
                                </div>
                                <div className="text-[9px] text-slate-500 font-mono">
                                  {formatTime12h(entry.startTime)} - {formatTime12h(entry.endTime)}
                                </div>
                              </div>
                            ) : (
                              <div className="h-12 rounded-lg bg-emerald-50/40 border border-emerald-200/60 p-1 flex items-center justify-center text-[10px] font-bold text-emerald-700">
                                Available
                              </div>
                            )}
                          </td>
                        );
                      })}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

    </div>
  );
};
