import React, { useState, useMemo } from 'react';
import { 
  Search, 
  Calendar, 
  Clock, 
  CheckCircle2, 
  XCircle, 
  HelpCircle, 
  Users, 
  MapPin, 
  Layers, 
  BookOpen, 
  User, 
  ArrowRight, 
  Sparkles,
  Info,
  ChevronRight,
  ShieldAlert,
  Flame
} from 'lucide-react';
import { Classroom, TimetableEntry, AvailabilityResult, DayOfWeek } from '../types';
import { 
  checkClassroomAvailability, 
  getDayOfWeekFromDate, 
  getTodayDateString, 
  getCurrentTimeString,
  formatTime12h,
  timeToMinutes
} from '../utils/detectionEngine';

interface ClassroomSearchProps {
  classrooms: Classroom[];
  timetables: TimetableEntry[];
  onSelectClassroom: (room: Classroom) => void;
  onOpenDashboard: () => void;
}

export const ClassroomSearch: React.FC<ClassroomSearchProps> = ({
  classrooms,
  timetables,
  onSelectClassroom,
  onOpenDashboard
}) => {
  const [roomQuery, setRoomQuery] = useState<string>('LH-101');
  const [selectedDate, setSelectedDate] = useState<string>(getTodayDateString());
  const [selectedTime, setSelectedTime] = useState<string>(() => {
    // default to 10:00 for reliable sample testing, or current time if available
    return '10:00';
  });

  // Calculate day of week from selected date
  const selectedDay: DayOfWeek = useMemo(() => {
    return getDayOfWeekFromDate(selectedDate);
  }, [selectedDate]);

  // Find target classroom
  const targetClassroom = useMemo(() => {
    const q = roomQuery.trim().toLowerCase();
    if (!q) return null;
    return classrooms.find(
      (c) => c.roomNumber.toLowerCase() === q || c.roomNumber.toLowerCase().includes(q)
    ) || null;
  }, [roomQuery, classrooms]);

  // Availability result
  const availabilityResult: AvailabilityResult | null = useMemo(() => {
    if (!targetClassroom) return null;
    return checkClassroomAvailability(
      targetClassroom,
      timetables,
      selectedDay,
      selectedTime,
      selectedDate
    );
  }, [targetClassroom, timetables, selectedDay, selectedTime, selectedDate]);

  // Quick preset handlers
  const handleSetTimePreset = (timeStr: string) => {
    setSelectedTime(timeStr);
  };

  const handleSetNow = () => {
    setSelectedDate(getTodayDateString());
    setSelectedTime(getCurrentTimeString());
  };

  // Popular quick rooms for instant click
  const popularRooms = useMemo(() => {
    return classrooms.slice(0, 7);
  }, [classrooms]);

  return (
    <div className="py-6 sm:py-10 space-y-8 max-w-5xl mx-auto px-4 sm:px-6">
      
      {/* Hero Header */}
      <div className="text-center space-y-3">
        <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-blue-50 border border-blue-200 text-blue-700 text-xs font-semibold uppercase tracking-wider shadow-xs">
          <Sparkles className="w-3.5 h-3.5" />
          <span>Real-Time Campus Space Intelligence</span>
        </div>
        <h1 className="text-3xl sm:text-5xl font-extrabold text-slate-900 tracking-tight">
          Find an <span className="text-blue-600 underline decoration-blue-300 underline-offset-6">Empty Classroom</span> Instantly
        </h1>
        <p className="text-base sm:text-lg text-slate-600 max-w-2xl mx-auto leading-relaxed">
          Search any campus classroom, lecture hall, or lab to check its current status &mdash; 
          <span className="font-semibold text-emerald-600"> Available</span>, 
          <span className="font-semibold text-rose-600"> Occupied</span>, or 
          <span className="font-semibold text-amber-600"> Unknown</span>.
        </p>
      </div>

      {/* Main Search Bar Card */}
      <div className="bg-white rounded-2xl shadow-xl shadow-slate-200/60 border border-slate-200/80 p-5 sm:p-7 transition-all">
        <form onSubmit={(e) => e.preventDefault()} className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-12 gap-3.5">
            
            {/* Classroom Input with Datalist */}
            <div className="md:col-span-5 relative">
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5 flex items-center justify-between">
                <span>Classroom Number / Name</span>
                <span className="text-[11px] text-blue-600 font-normal">e.g. LH-101, CS-LAB-1</span>
              </label>
              <div className="relative">
                <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                <input
                  type="text"
                  value={roomQuery}
                  onChange={(e) => setRoomQuery(e.target.value)}
                  placeholder="Enter classroom (e.g. LH-101, CS-LAB-1)"
                  list="classroomSuggestions"
                  className="w-full pl-10 pr-4 py-3 bg-slate-50 border border-slate-200 rounded-xl text-slate-900 font-medium placeholder-slate-400 focus:bg-white focus:outline-hidden focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all"
                />
                <datalist id="classroomSuggestions">
                  {classrooms.map((c) => (
                    <option key={c.id} value={c.roomNumber}>
                      {c.roomNumber} - {c.buildingName} ({c.type})
                    </option>
                  ))}
                </datalist>
              </div>
            </div>

            {/* Date Picker */}
            <div className="md:col-span-3">
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5 flex items-center justify-between">
                <span>Date</span>
                <span className="text-[11px] text-slate-500 font-medium">({selectedDay})</span>
              </label>
              <div className="relative">
                <Calendar className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                <input
                  type="date"
                  value={selectedDate}
                  onChange={(e) => setSelectedDate(e.target.value)}
                  className="w-full pl-10 pr-3 py-3 bg-slate-50 border border-slate-200 rounded-xl text-slate-900 font-medium focus:bg-white focus:outline-hidden focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all"
                />
              </div>
            </div>

            {/* Time Picker */}
            <div className="md:col-span-2">
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                <span>Time Slot</span>
              </label>
              <div className="relative">
                <Clock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                <input
                  type="time"
                  value={selectedTime}
                  onChange={(e) => setSelectedTime(e.target.value)}
                  className="w-full pl-9 pr-2 py-3 bg-slate-50 border border-slate-200 rounded-xl text-slate-900 font-medium focus:bg-white focus:outline-hidden focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all"
                />
              </div>
            </div>

            {/* "Now" Button */}
            <div className="md:col-span-2 flex items-end">
              <button
                type="button"
                onClick={handleSetNow}
                className="w-full py-3 px-3 bg-blue-600 hover:bg-blue-700 active:bg-blue-800 text-white font-bold rounded-xl shadow-md shadow-blue-500/25 transition-all flex items-center justify-center gap-1.5"
                title="Detect availability right now at current system time"
              >
                <Clock className="w-4 h-4" />
                <span>Right Now</span>
              </button>
            </div>

          </div>

          {/* Quick Shortcuts */}
          <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-slate-100 text-xs">
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="text-slate-500 font-medium">Quick Time Slots:</span>
              <button
                type="button"
                onClick={() => handleSetTimePreset('09:15')}
                className={`px-2.5 py-1 rounded-md font-mono transition-colors ${
                  selectedTime === '09:15' ? 'bg-blue-600 text-white' : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                }`}
              >
                09:15 AM
              </button>
              <button
                type="button"
                onClick={() => handleSetTimePreset('10:00')}
                className={`px-2.5 py-1 rounded-md font-mono transition-colors ${
                  selectedTime === '10:00' ? 'bg-blue-600 text-white' : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                }`}
              >
                10:00 AM
              </button>
              <button
                type="button"
                onClick={() => handleSetTimePreset('12:45')}
                className={`px-2.5 py-1 rounded-md font-mono transition-colors ${
                  selectedTime === '12:45' ? 'bg-blue-600 text-white' : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                }`}
              >
                12:45 PM (Lunch)
              </button>
              <button
                type="button"
                onClick={() => handleSetTimePreset('14:15')}
                className={`px-2.5 py-1 rounded-md font-mono transition-colors ${
                  selectedTime === '14:15' ? 'bg-blue-600 text-white' : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                }`}
              >
                02:15 PM
              </button>
              <button
                type="button"
                onClick={() => handleSetTimePreset('16:00')}
                className={`px-2.5 py-1 rounded-md font-mono transition-colors ${
                  selectedTime === '16:00' ? 'bg-blue-600 text-white' : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                }`}
              >
                04:00 PM
              </button>
            </div>

            <button
              type="button"
              onClick={onOpenDashboard}
              className="text-blue-600 hover:text-blue-800 font-semibold flex items-center gap-1 hover:underline ml-auto"
            >
              <span>View All {classrooms.length} Rooms Dashboard</span>
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </form>

        {/* Quick Room Badges */}
        <div className="flex flex-wrap items-center gap-1.5 mt-3 pt-2 text-xs">
          <span className="text-slate-400 font-medium">Try Room:</span>
          {popularRooms.map((r) => (
            <button
              key={r.id}
              onClick={() => setRoomQuery(r.roomNumber)}
              className={`px-2.5 py-0.5 rounded-full text-xs font-medium border transition-colors ${
                roomQuery.toUpperCase() === r.roomNumber.toUpperCase()
                  ? 'bg-blue-600 text-white border-blue-600'
                  : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
              }`}
            >
              {r.roomNumber}
              {r.condition === 'Maintenance' && ' (Maint)'}
            </button>
          ))}
        </div>
      </div>

      {/* DETECTED AVAILABILITY RESULT CARD */}
      {targetClassroom && availabilityResult ? (
        <div className="space-y-4">
          
          {/* Main Status Hero */}
          <div
            className={`rounded-2xl border p-6 sm:p-8 transition-all shadow-md ${
              availabilityResult.status === 'AVAILABLE'
                ? 'bg-emerald-50/70 border-emerald-200 shadow-emerald-500/10'
                : availabilityResult.status === 'OCCUPIED'
                ? 'bg-rose-50/70 border-rose-200 shadow-rose-500/10'
                : 'bg-amber-50/70 border-amber-200 shadow-amber-500/10'
            }`}
          >
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
              
              {/* Left Column: Room info + Big Badge */}
              <div className="space-y-2">
                <div className="flex flex-wrap items-center gap-2.5">
                  <span
                    className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-extrabold uppercase tracking-wider ${
                      availabilityResult.status === 'AVAILABLE'
                        ? 'bg-emerald-600 text-white shadow-xs'
                        : availabilityResult.status === 'OCCUPIED'
                        ? 'bg-rose-600 text-white shadow-xs'
                        : 'bg-amber-500 text-white shadow-xs'
                    }`}
                  >
                    {availabilityResult.status === 'AVAILABLE' && <CheckCircle2 className="w-4 h-4" />}
                    {availabilityResult.status === 'OCCUPIED' && <XCircle className="w-4 h-4" />}
                    {availabilityResult.status === 'UNKNOWN' && <HelpCircle className="w-4 h-4" />}
                    <span>{availabilityResult.status}</span>
                  </span>

                  <span className="text-xs font-semibold px-2.5 py-0.5 rounded-md bg-white/80 border border-slate-200 text-slate-700">
                    {targetClassroom.type}
                  </span>

                  <span className="text-xs font-semibold px-2.5 py-0.5 rounded-md bg-white/80 border border-slate-200 text-slate-700 flex items-center gap-1">
                    <Users className="w-3.5 h-3.5 text-slate-400" />
                    <span>{targetClassroom.capacity} seats</span>
                  </span>
                </div>

                <div className="flex items-baseline gap-3">
                  <h2 className="text-3xl sm:text-4xl font-extrabold text-slate-900 tracking-tight">
                    {targetClassroom.roomNumber}
                  </h2>
                  <span className="text-sm font-medium text-slate-500">
                    Floor {targetClassroom.floor} &bull; {targetClassroom.buildingName}
                  </span>
                </div>

                <p className="text-slate-700 font-medium text-base pt-1">
                  {availabilityResult.statusReason}
                </p>
              </div>

              {/* Right Column: Time Checked & Action */}
              <div className="flex flex-col sm:flex-row lg:flex-col items-start lg:items-end justify-between gap-3 shrink-0">
                <div className="text-left lg:text-right bg-white/90 px-4 py-2.5 rounded-xl border border-slate-200/80 shadow-xs">
                  <div className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">Detection Time Target</div>
                  <div className="text-base font-extrabold text-slate-900">
                    {formatTime12h(selectedTime)}
                  </div>
                  <div className="text-xs font-semibold text-blue-600">
                    {selectedDay}, {selectedDate}
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => onSelectClassroom(targetClassroom)}
                  className="px-4 py-2 bg-slate-900 hover:bg-slate-800 text-white rounded-xl text-xs font-bold flex items-center gap-1.5 transition-colors"
                >
                  <span>Full Room Details</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>

            </div>

            {/* OCCUPIED DETAILS BOX */}
            {availabilityResult.status === 'OCCUPIED' && availabilityResult.currentSchedule && (
              <div className="mt-6 pt-5 border-t border-rose-200/80">
                <div className="bg-white/95 rounded-xl p-4 sm:p-5 border border-rose-200 shadow-xs space-y-3">
                  <div className="flex items-center gap-2 text-rose-700 font-bold text-sm">
                    <BookOpen className="w-4 h-4" />
                    <span>Current Class in Session:</span>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 text-sm">
                    <div className="bg-slate-50 p-3 rounded-lg border border-slate-100">
                      <div className="text-xs text-slate-400 font-bold uppercase">Subject</div>
                      <div className="font-extrabold text-slate-900 text-base">
                        {availabilityResult.currentSchedule.subject}
                      </div>
                    </div>

                    <div className="bg-slate-50 p-3 rounded-lg border border-slate-100">
                      <div className="text-xs text-slate-400 font-bold uppercase">Class / Batch</div>
                      <div className="font-bold text-slate-800">
                        {availabilityResult.currentSchedule.className}
                      </div>
                    </div>

                    <div className="bg-slate-50 p-3 rounded-lg border border-slate-100">
                      <div className="text-xs text-slate-400 font-bold uppercase">Faculty / Teacher</div>
                      <div className="font-bold text-slate-800 flex items-center gap-1.5">
                        <User className="w-3.5 h-3.5 text-slate-400" />
                        <span>{availabilityResult.currentSchedule.facultyName}</span>
                      </div>
                    </div>

                    <div className="bg-rose-50 p-3 rounded-lg border border-rose-100">
                      <div className="text-xs text-rose-500 font-bold uppercase">Time Duration</div>
                      <div className="font-mono font-bold text-rose-700">
                        {formatTime12h(availabilityResult.currentSchedule.startTime)} &ndash; {formatTime12h(availabilityResult.currentSchedule.endTime)}
                      </div>
                    </div>
                  </div>

                  {availabilityResult.occupiedUntil && (
                    <div className="text-xs text-slate-600 flex items-center gap-1.5 pt-1">
                      <Clock className="w-3.5 h-3.5 text-blue-600" />
                      <span>
                        This room will become free at <strong className="text-slate-900">{availabilityResult.occupiedUntil}</strong>.
                      </span>
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* AVAILABLE DETAILS BOX */}
            {availabilityResult.status === 'AVAILABLE' && (
              <div className="mt-5 pt-4 border-t border-emerald-200/80">
                <div className="bg-white/95 rounded-xl p-4 border border-emerald-200 text-xs sm:text-sm text-slate-700 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
                  <div className="flex items-center gap-2">
                    <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
                    <div>
                      <span className="font-bold text-slate-900">Good news!</span> This room has no scheduled classes at this hour.
                      {availabilityResult.freeUntil && (
                        <span className="block text-xs text-slate-500">
                          {availabilityResult.freeUntil}
                        </span>
                      )}
                    </div>
                  </div>

                  {availabilityResult.nextSchedule && (
                    <div className="text-xs bg-slate-100 text-slate-700 px-3 py-1.5 rounded-lg border border-slate-200">
                      <span className="font-bold">Next Class:</span> {availabilityResult.nextSchedule.subject} at {formatTime12h(availabilityResult.nextSchedule.startTime)}
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* UNKNOWN DETAILS BOX */}
            {availabilityResult.status === 'UNKNOWN' && (
              <div className="mt-5 pt-4 border-t border-amber-200/80">
                <div className="bg-white/95 rounded-xl p-4 border border-amber-200 text-xs sm:text-sm text-amber-900 flex items-center gap-2.5">
                  <ShieldAlert className="w-5 h-5 text-amber-600 shrink-0" />
                  <div>
                    <span className="font-bold">Notice:</span> {targetClassroom.notes || 'Contact campus administration or facility manager for access permissions.'}
                  </div>
                </div>
              </div>
            )}

          </div>

          {/* DAY SCHEDULE TIMELINE BAR */}
          <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="font-bold text-slate-900 text-sm flex items-center gap-2">
                <Clock className="w-4 h-4 text-blue-600" />
                <span>Full Day Timeline for {targetClassroom.roomNumber} ({selectedDay})</span>
              </h3>
              <span className="text-xs text-slate-400">Campus Hours: 08:00 AM &ndash; 06:00 PM</span>
            </div>

            {/* Visual Timeline block */}
            <div className="space-y-1.5">
              <div className="h-6 w-full bg-slate-100 rounded-lg flex overflow-hidden border border-slate-200 relative">
                {/* Visual blocks */}
                {availabilityResult.allSchedulesForDay.length === 0 ? (
                  <div className="w-full h-full bg-emerald-100 text-emerald-800 text-[10px] font-bold flex items-center justify-center">
                    Completely Free All Day!
                  </div>
                ) : (
                  Array.from({ length: 10 }).map((_, idx) => {
                    const slotHour = 8 + idx; // 8 to 17
                    const slotStartMin = slotHour * 60;
                    const slotEndMin = (slotHour + 1) * 60;

                    const match = availabilityResult.allSchedulesForDay.find((sch) => {
                      const s = timeToMinutes(sch.startTime);
                      const e = timeToMinutes(sch.endTime);
                      return Math.max(s, slotStartMin) < Math.min(e, slotEndMin);
                    });

                    return (
                      <div
                        key={idx}
                        title={
                          match
                            ? `${match.subject} (${formatTime12h(match.startTime)} - ${formatTime12h(match.endTime)})`
                            : `${slotHour}:00 - Empty / Free`
                        }
                        className={`flex-1 h-full border-r border-white/40 flex items-center justify-center text-[9px] font-bold transition-all cursor-pointer ${
                          match
                            ? 'bg-rose-500 text-white hover:bg-rose-600'
                            : 'bg-emerald-400 text-white hover:bg-emerald-500'
                        }`}
                      >
                        {slotHour}h
                      </div>
                    );
                  })
                )}
              </div>
              
              <div className="flex justify-between text-[10px] text-slate-400 font-mono px-0.5">
                <span>08:00 AM</span>
                <span>10:00 AM</span>
                <span>12:00 PM</span>
                <span>02:00 PM</span>
                <span>04:00 PM</span>
                <span>06:00 PM</span>
              </div>
            </div>

            {/* List of day's scheduled classes */}
            <div className="pt-2">
              <div className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">
                Today's Class Schedule ({availabilityResult.allSchedulesForDay.length} sessions)
              </div>
              {availabilityResult.allSchedulesForDay.length === 0 ? (
                <div className="text-xs text-slate-500 italic py-2">
                  No classes scheduled on {selectedDay}. This classroom is unoccupied all day.
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
                  {availabilityResult.allSchedulesForDay.map((sch) => {
                    const isNow = availabilityResult.currentSchedule?.id === sch.id;
                    return (
                      <div
                        key={sch.id}
                        className={`p-2.5 rounded-lg border text-xs transition-all ${
                          isNow
                            ? 'bg-rose-50 border-rose-300 ring-2 ring-rose-400'
                            : 'bg-slate-50 border-slate-200'
                        }`}
                      >
                        <div className="flex justify-between items-start font-bold">
                          <span className="text-slate-900 truncate">{sch.subject}</span>
                          <span className="font-mono text-[11px] text-slate-500 shrink-0 ml-1">
                            {formatTime12h(sch.startTime)} &ndash; {formatTime12h(sch.endTime)}
                          </span>
                        </div>
                        <div className="text-slate-500 text-[11px] mt-0.5">
                          {sch.className} &bull; {sch.facultyName}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

          </div>

        </div>
      ) : (
        /* Classroom Not Found Prompt */
        <div className="bg-white rounded-2xl border border-slate-200 p-8 text-center space-y-3">
          <Info className="w-8 h-8 text-slate-400 mx-auto" />
          <h3 className="font-bold text-slate-800 text-lg">No classroom found for "{roomQuery}"</h3>
          <p className="text-sm text-slate-500 max-w-md mx-auto">
            Please pick a classroom from the suggestions or check our full campus directory to find room numbers.
          </p>
          <button
            onClick={() => setRoomQuery('LH-101')}
            className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold rounded-lg shadow-xs"
          >
            Reset to LH-101
          </button>
        </div>
      )}

    </div>
  );
};
