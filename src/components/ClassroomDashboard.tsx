import React, { useState, useMemo } from 'react';
import { 
  LayoutGrid, 
  List, 
  Search, 
  Filter, 
  CheckCircle2, 
  XCircle, 
  HelpCircle, 
  Building2, 
  Users, 
  Calendar, 
  Clock, 
  ArrowUpDown, 
  Sparkles,
  ArrowRight,
  SlidersHorizontal,
  ChevronDown
} from 'lucide-react';
import { Classroom, TimetableEntry, AvailabilityStatus, RoomType, DayOfWeek } from '../types';
import { 
  checkClassroomAvailability, 
  getDayOfWeekFromDate, 
  getTodayDateString, 
  getCurrentTimeString,
  formatTime12h 
} from '../utils/detectionEngine';

interface ClassroomDashboardProps {
  classrooms: Classroom[];
  timetables: TimetableEntry[];
  onSelectClassroom: (room: Classroom) => void;
}

export const ClassroomDashboard: React.FC<ClassroomDashboardProps> = ({
  classrooms,
  timetables,
  onSelectClassroom
}) => {
  // Detection time controls
  const [targetDate, setTargetDate] = useState<string>(getTodayDateString());
  const [targetTime, setTargetTime] = useState<string>('10:00');

  // Filters
  const [statusFilter, setStatusFilter] = useState<'ALL' | AvailabilityStatus>('ALL');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [selectedBuilding, setSelectedBuilding] = useState<string>('ALL');
  const [selectedType, setSelectedType] = useState<string>('ALL');
  const [minCapacity, setMinCapacity] = useState<number>(0);
  const [viewMode, setViewMode] = useState<'grid' | 'table' | 'building'>('grid');

  const selectedDay: DayOfWeek = useMemo(() => {
    return getDayOfWeekFromDate(targetDate);
  }, [targetDate]);

  // Compute availability for every classroom
  const processedClassrooms = useMemo(() => {
    return classrooms.map((room) => {
      const result = checkClassroomAvailability(
        room,
        timetables,
        selectedDay,
        targetTime,
        targetDate
      );
      return {
        room,
        result
      };
    });
  }, [classrooms, timetables, selectedDay, targetTime, targetDate]);

  // Unique buildings
  const buildings = useMemo(() => {
    const set = new Set(classrooms.map((c) => c.buildingName));
    return Array.from(set);
  }, [classrooms]);

  // Stats calculation
  const stats = useMemo(() => {
    let availableCount = 0;
    let occupiedCount = 0;
    let unknownCount = 0;

    processedClassrooms.forEach((item) => {
      if (item.result.status === 'AVAILABLE') availableCount++;
      else if (item.result.status === 'OCCUPIED') occupiedCount++;
      else unknownCount++;
    });

    const total = processedClassrooms.length;
    const occupancyRate = total > 0 ? Math.round((occupiedCount / total) * 100) : 0;

    return {
      total,
      availableCount,
      occupiedCount,
      unknownCount,
      occupancyRate
    };
  }, [processedClassrooms]);

  // Filtered rooms
  const filteredRooms = useMemo(() => {
    return processedClassrooms.filter(({ room, result }) => {
      // Status filter
      if (statusFilter !== 'ALL' && result.status !== statusFilter) {
        return false;
      }
      // Building filter
      if (selectedBuilding !== 'ALL' && room.buildingName !== selectedBuilding) {
        return false;
      }
      // Type filter
      if (selectedType !== 'ALL' && room.type !== selectedType) {
        return false;
      }
      // Capacity filter
      if (minCapacity > 0 && room.capacity < minCapacity) {
        return false;
      }
      // Search query
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const matchesRoom = room.roomNumber.toLowerCase().includes(q);
        const matchesBuilding = room.buildingName.toLowerCase().includes(q);
        const matchesType = room.type.toLowerCase().includes(q);
        const matchesSubject = result.currentSchedule?.subject.toLowerCase().includes(q);
        const matchesClass = result.currentSchedule?.className.toLowerCase().includes(q);
        return matchesRoom || matchesBuilding || matchesType || matchesSubject || matchesClass;
      }
      return true;
    });
  }, [processedClassrooms, statusFilter, selectedBuilding, selectedType, minCapacity, searchQuery]);

  return (
    <div className="py-6 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6">
      
      {/* Top Banner / Time Selector Bar */}
      <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900 tracking-tight flex items-center gap-2">
            <Building2 className="w-6 h-6 text-blue-600" />
            <span>Campus Classroom Availability Dashboard</span>
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 mt-1">
            Displaying live occupancy status of all rooms for the chosen detection timestamp.
          </p>
        </div>

        {/* Global Time Selector Controls */}
        <div className="flex flex-wrap items-center gap-2.5 bg-slate-50 p-2 rounded-xl border border-slate-200 text-xs">
          <div className="flex items-center gap-1.5 font-semibold text-slate-700">
            <Calendar className="w-4 h-4 text-blue-600" />
            <input
              type="date"
              value={targetDate}
              onChange={(e) => setTargetDate(e.target.value)}
              className="bg-white border border-slate-200 rounded-md px-2 py-1 text-slate-900 font-medium"
            />
          </div>

          <div className="flex items-center gap-1.5 font-semibold text-slate-700">
            <Clock className="w-4 h-4 text-blue-600" />
            <input
              type="time"
              value={targetTime}
              onChange={(e) => setTargetTime(e.target.value)}
              className="bg-white border border-slate-200 rounded-md px-2 py-1 text-slate-900 font-medium"
            />
          </div>

          <button
            onClick={() => {
              setTargetDate(getTodayDateString());
              setTargetTime(getCurrentTimeString());
            }}
            className="px-2.5 py-1 bg-blue-600 hover:bg-blue-700 text-white rounded-md font-semibold transition-colors"
          >
            Detect Now
          </button>
        </div>
      </div>

      {/* KPI Stats Bar */}
      <div className="grid grid-cols-2 sm:grid-cols-2 lg:grid-cols-5 gap-3.5">
        
        {/* Total Classrooms */}
        <div 
          onClick={() => setStatusFilter('ALL')}
          className={`cursor-pointer rounded-2xl border p-4 transition-all ${
            statusFilter === 'ALL'
              ? 'bg-blue-50/80 border-blue-400 shadow-sm ring-2 ring-blue-500/20'
              : 'bg-white border-slate-200 hover:border-slate-300'
          }`}
        >
          <div className="text-xs font-bold text-slate-500 uppercase tracking-wider">Total Classrooms</div>
          <div className="text-2xl sm:text-3xl font-extrabold text-slate-900 mt-1">
            {stats.total}
          </div>
          <div className="text-[11px] text-slate-400 mt-1">Across {buildings.length} campus blocks</div>
        </div>

        {/* Available Right Now */}
        <div 
          onClick={() => setStatusFilter('AVAILABLE')}
          className={`cursor-pointer rounded-2xl border p-4 transition-all ${
            statusFilter === 'AVAILABLE'
              ? 'bg-emerald-50/90 border-emerald-400 shadow-sm ring-2 ring-emerald-500/20'
              : 'bg-white border-slate-200 hover:border-emerald-200'
          }`}
        >
          <div className="flex items-center justify-between">
            <div className="text-xs font-bold text-emerald-700 uppercase tracking-wider">Available</div>
            <CheckCircle2 className="w-4 h-4 text-emerald-600" />
          </div>
          <div className="text-2xl sm:text-3xl font-extrabold text-emerald-700 mt-1">
            {stats.availableCount}
          </div>
          <div className="text-[11px] text-emerald-600 font-medium mt-1">
            {stats.total > 0 ? Math.round((stats.availableCount / stats.total) * 100) : 0}% of rooms empty
          </div>
        </div>

        {/* Occupied */}
        <div 
          onClick={() => setStatusFilter('OCCUPIED')}
          className={`cursor-pointer rounded-2xl border p-4 transition-all ${
            statusFilter === 'OCCUPIED'
              ? 'bg-rose-50/90 border-rose-400 shadow-sm ring-2 ring-rose-500/20'
              : 'bg-white border-slate-200 hover:border-rose-200'
          }`}
        >
          <div className="flex items-center justify-between">
            <div className="text-xs font-bold text-rose-700 uppercase tracking-wider">Occupied</div>
            <XCircle className="w-4 h-4 text-rose-600" />
          </div>
          <div className="text-2xl sm:text-3xl font-extrabold text-rose-700 mt-1">
            {stats.occupiedCount}
          </div>
          <div className="text-[11px] text-rose-600 font-medium mt-1">In active lectures / labs</div>
        </div>

        {/* Unknown / Maintenance */}
        <div 
          onClick={() => setStatusFilter('UNKNOWN')}
          className={`cursor-pointer rounded-2xl border p-4 transition-all ${
            statusFilter === 'UNKNOWN'
              ? 'bg-amber-50/90 border-amber-400 shadow-sm ring-2 ring-amber-500/20'
              : 'bg-white border-slate-200 hover:border-amber-200'
          }`}
        >
          <div className="flex items-center justify-between">
            <div className="text-xs font-bold text-amber-700 uppercase tracking-wider">Unknown / Maint</div>
            <HelpCircle className="w-4 h-4 text-amber-600" />
          </div>
          <div className="text-2xl sm:text-3xl font-extrabold text-amber-700 mt-1">
            {stats.unknownCount}
          </div>
          <div className="text-[11px] text-amber-600 font-medium mt-1">Under service / inactive</div>
        </div>

        {/* Campus Occupancy % */}
        <div className="col-span-2 sm:col-span-1 rounded-2xl border border-slate-200 bg-white p-4">
          <div className="text-xs font-bold text-slate-500 uppercase tracking-wider">Campus Occupancy</div>
          <div className="text-2xl sm:text-3xl font-extrabold text-blue-600 mt-1">
            {stats.occupancyRate}%
          </div>
          <div className="w-full bg-slate-100 rounded-full h-1.5 mt-2 overflow-hidden">
            <div 
              className="bg-blue-600 h-full rounded-full transition-all duration-500"
              style={{ width: `${stats.occupancyRate}%` }}
            />
          </div>
        </div>

      </div>

      {/* Filter and View Controls Bar */}
      <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-xs space-y-3">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          
          {/* Search box */}
          <div className="relative flex-1 max-w-md">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search by room, building, subject, or class..."
              className="w-full pl-10 pr-4 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs sm:text-sm focus:bg-white focus:outline-hidden focus:ring-2 focus:ring-blue-500"
            />
          </div>

          {/* Quick Filter Selectors */}
          <div className="flex flex-wrap items-center gap-2 text-xs">
            
            {/* Building dropdown */}
            <select
              value={selectedBuilding}
              onChange={(e) => setSelectedBuilding(e.target.value)}
              className="bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-1.5 font-medium text-slate-700 focus:outline-hidden focus:ring-2 focus:ring-blue-500"
            >
              <option value="ALL">All Buildings ({buildings.length})</option>
              {buildings.map((b) => (
                <option key={b} value={b}>{b}</option>
              ))}
            </select>

            {/* Room Type dropdown */}
            <select
              value={selectedType}
              onChange={(e) => setSelectedType(e.target.value)}
              className="bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-1.5 font-medium text-slate-700 focus:outline-hidden focus:ring-2 focus:ring-blue-500"
            >
              <option value="ALL">All Types</option>
              <option value="Lecture Hall">Lecture Halls</option>
              <option value="Computer Lab">Computer Labs</option>
              <option value="Smart Classroom">Smart Classrooms</option>
              <option value="Physics Lab">Physics Labs</option>
              <option value="Chemistry Lab">Chemistry Labs</option>
              <option value="Seminar Hall">Seminar Halls</option>
              <option value="Tutorial Room">Tutorial Rooms</option>
            </select>

            {/* Capacity filter */}
            <select
              value={minCapacity}
              onChange={(e) => setMinCapacity(Number(e.target.value))}
              className="bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-1.5 font-medium text-slate-700 focus:outline-hidden focus:ring-2 focus:ring-blue-500"
            >
              <option value={0}>Any Capacity</option>
              <option value={40}>40+ Seats</option>
              <option value={60}>60+ Seats</option>
              <option value={100}>100+ Seats</option>
            </select>

            {/* View Mode Switcher */}
            <div className="flex items-center border border-slate-200 rounded-lg p-0.5 bg-slate-50 ml-auto">
              <button
                onClick={() => setViewMode('grid')}
                className={`p-1.5 rounded-md transition-colors ${
                  viewMode === 'grid' ? 'bg-white shadow-xs text-blue-600' : 'text-slate-500 hover:text-slate-900'
                }`}
                title="Grid Cards View"
              >
                <LayoutGrid className="w-4 h-4" />
              </button>
              <button
                onClick={() => setViewMode('table')}
                className={`p-1.5 rounded-md transition-colors ${
                  viewMode === 'table' ? 'bg-white shadow-xs text-blue-600' : 'text-slate-500 hover:text-slate-900'
                }`}
                title="Table View"
              >
                <List className="w-4 h-4" />
              </button>
            </div>

          </div>

        </div>

        {/* Status Filter Tabs */}
        <div className="flex flex-wrap items-center gap-1.5 pt-2 border-t border-slate-100 text-xs">
          <span className="text-slate-400 font-semibold mr-1">Status:</span>
          {(['ALL', 'AVAILABLE', 'OCCUPIED', 'UNKNOWN'] as const).map((st) => (
            <button
              key={st}
              onClick={() => setStatusFilter(st)}
              className={`px-3 py-1 rounded-full font-bold transition-all ${
                statusFilter === st
                  ? st === 'AVAILABLE'
                    ? 'bg-emerald-600 text-white shadow-xs'
                    : st === 'OCCUPIED'
                    ? 'bg-rose-600 text-white shadow-xs'
                    : st === 'UNKNOWN'
                    ? 'bg-amber-500 text-white shadow-xs'
                    : 'bg-slate-900 text-white shadow-xs'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              {st === 'ALL' ? `All (${processedClassrooms.length})` : st}
            </button>
          ))}
          <span className="text-slate-400 text-xs ml-auto">
            Showing {filteredRooms.length} of {processedClassrooms.length} rooms
          </span>
        </div>
      </div>

      {/* VIEW MODES */}

      {/* 1. GRID CARDS VIEW */}
      {viewMode === 'grid' && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredRooms.map(({ room, result }) => {
            const isAvail = result.status === 'AVAILABLE';
            const isOcc = result.status === 'OCCUPIED';
            const isUnk = result.status === 'UNKNOWN';

            return (
              <div
                key={room.id}
                className={`rounded-2xl border p-5 flex flex-col justify-between transition-all hover:shadow-md ${
                  isAvail
                    ? 'bg-white border-emerald-200/80 hover:border-emerald-300'
                    : isOcc
                    ? 'bg-white border-rose-200/80 hover:border-rose-300'
                    : 'bg-white border-amber-200/80 hover:border-amber-300'
                }`}
              >
                <div>
                  {/* Top Header: Room number & Status badge */}
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="flex items-baseline gap-2">
                        <span className="text-xl font-extrabold text-slate-900">{room.roomNumber}</span>
                        <span className="text-xs font-semibold text-slate-500">{room.type}</span>
                      </div>
                      <div className="text-xs text-slate-500 flex items-center gap-1 mt-0.5">
                        <Building2 className="w-3.5 h-3.5 text-slate-400" />
                        <span>{room.buildingName} &bull; Floor {room.floor}</span>
                      </div>
                    </div>

                    <span
                      className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-extrabold uppercase tracking-wider shrink-0 ${
                        isAvail
                          ? 'bg-emerald-100 text-emerald-800'
                          : isOcc
                          ? 'bg-rose-100 text-rose-800'
                          : 'bg-amber-100 text-amber-800'
                      }`}
                    >
                      {isAvail && <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />}
                      {isOcc && <XCircle className="w-3.5 h-3.5 text-rose-600" />}
                      {isUnk && <HelpCircle className="w-3.5 h-3.5 text-amber-600" />}
                      <span>{result.status}</span>
                    </span>
                  </div>

                  {/* Middle Content: Occupancy Details */}
                  <div className="my-3.5 pt-3 border-t border-slate-100 text-xs">
                    {isOcc && result.currentSchedule ? (
                      <div className="bg-rose-50/80 rounded-xl p-3 border border-rose-100 space-y-1">
                        <div className="font-bold text-rose-900 text-sm">
                          {result.currentSchedule.subject}
                        </div>
                        <div className="text-rose-700 flex justify-between">
                          <span>{result.currentSchedule.className}</span>
                          <span className="font-mono font-semibold">
                            {formatTime12h(result.currentSchedule.startTime)} - {formatTime12h(result.currentSchedule.endTime)}
                          </span>
                        </div>
                        <div className="text-[11px] text-rose-600">
                          Instructor: {result.currentSchedule.facultyName}
                        </div>
                      </div>
                    ) : isAvail ? (
                      <div className="bg-emerald-50/80 rounded-xl p-3 border border-emerald-100 space-y-1">
                        <div className="font-bold text-emerald-900 text-sm flex items-center gap-1">
                          <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                          <span>Empty and Available</span>
                        </div>
                        <div className="text-emerald-700 text-xs">
                          {result.freeUntil ? `Free until ${result.freeUntil}` : 'Free for rest of day'}
                        </div>
                      </div>
                    ) : (
                      <div className="bg-amber-50/80 rounded-xl p-3 border border-amber-100 space-y-1">
                        <div className="font-bold text-amber-900 text-sm">Under Maintenance / Closed</div>
                        <div className="text-amber-700 text-[11px]">{room.notes || 'Facility unavailable.'}</div>
                      </div>
                    )}
                  </div>

                  {/* Facilities Chips */}
                  <div className="flex flex-wrap gap-1 mb-3">
                    {room.facilities.slice(0, 3).map((f, i) => (
                      <span key={i} className="text-[10px] bg-slate-100 text-slate-600 px-2 py-0.5 rounded-md font-medium">
                        {f}
                      </span>
                    ))}
                    {room.facilities.length > 3 && (
                      <span className="text-[10px] bg-slate-100 text-slate-400 px-1.5 py-0.5 rounded-md">
                        +{room.facilities.length - 3}
                      </span>
                    )}
                  </div>
                </div>

                {/* Card Footer: Capacity & Inspect Button */}
                <div className="pt-3 border-t border-slate-100 flex items-center justify-between text-xs">
                  <span className="text-slate-500 font-medium flex items-center gap-1">
                    <Users className="w-3.5 h-3.5 text-slate-400" />
                    <span>{room.capacity} seats</span>
                  </span>

                  <button
                    onClick={() => onSelectClassroom(room)}
                    className="text-blue-600 hover:text-blue-800 font-bold flex items-center gap-1 transition-colors group"
                  >
                    <span>View Schedule</span>
                    <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition-transform" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* 2. TABLE VIEW */}
      {viewMode === 'table' && (
        <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-xs">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs sm:text-sm">
              <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 font-bold uppercase tracking-wider text-[11px]">
                <tr>
                  <th className="py-3 px-4">Classroom</th>
                  <th className="py-3 px-4">Building & Floor</th>
                  <th className="py-3 px-4">Type</th>
                  <th className="py-3 px-4">Capacity</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4">Current / Next Schedule</th>
                  <th className="py-3 px-4 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredRooms.map(({ room, result }) => {
                  const isAvail = result.status === 'AVAILABLE';
                  const isOcc = result.status === 'OCCUPIED';

                  return (
                    <tr key={room.id} className="hover:bg-slate-50/80 transition-colors">
                      <td className="py-3 px-4 font-extrabold text-slate-900 whitespace-nowrap">
                        {room.roomNumber}
                      </td>
                      <td className="py-3 px-4 text-slate-600 whitespace-nowrap">
                        {room.buildingName} (Floor {room.floor})
                      </td>
                      <td className="py-3 px-4 text-slate-600">
                        {room.type}
                      </td>
                      <td className="py-3 px-4 font-mono font-medium">
                        {room.capacity}
                      </td>
                      <td className="py-3 px-4 whitespace-nowrap">
                        <span
                          className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-extrabold ${
                            isAvail
                              ? 'bg-emerald-100 text-emerald-800'
                              : isOcc
                              ? 'bg-rose-100 text-rose-800'
                              : 'bg-amber-100 text-amber-800'
                          }`}
                        >
                          {result.status}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-xs">
                        {isOcc && result.currentSchedule ? (
                          <div>
                            <span className="font-bold text-rose-700">{result.currentSchedule.subject}</span>
                            <span className="text-slate-500"> ({result.currentSchedule.className}) &bull; {formatTime12h(result.currentSchedule.startTime)}-{formatTime12h(result.currentSchedule.endTime)}</span>
                          </div>
                        ) : isAvail ? (
                          <div className="text-emerald-700 font-medium">
                            {result.freeUntil ? `Free until ${result.freeUntil}` : 'Free rest of day'}
                          </div>
                        ) : (
                          <div className="text-amber-700">{room.notes || 'Maintenance'}</div>
                        )}
                      </td>
                      <td className="py-3 px-4 text-right">
                        <button
                          onClick={() => onSelectClassroom(room)}
                          className="px-2.5 py-1 bg-slate-100 hover:bg-slate-200 text-slate-800 rounded-md text-xs font-semibold transition-colors"
                        >
                          Inspect
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Empty State */}
      {filteredRooms.length === 0 && (
        <div className="bg-white rounded-2xl border border-slate-200 p-12 text-center space-y-3">
          <HelpCircle className="w-10 h-10 text-slate-400 mx-auto" />
          <h3 className="font-bold text-slate-800 text-base">No classrooms match your filter criteria</h3>
          <p className="text-xs sm:text-sm text-slate-500 max-w-sm mx-auto">
            Try resetting your status filter, capacity requirement, or building selection.
          </p>
          <button
            onClick={() => {
              setStatusFilter('ALL');
              setSelectedBuilding('ALL');
              setSelectedType('ALL');
              setMinCapacity(0);
              setSearchQuery('');
            }}
            className="px-4 py-2 bg-blue-600 text-white rounded-lg text-xs font-bold"
          >
            Clear All Filters
          </button>
        </div>
      )}

    </div>
  );
};
