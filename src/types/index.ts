export type RoomType = 
  | 'Lecture Hall'
  | 'Seminar Hall'
  | 'Computer Lab'
  | 'Smart Classroom'
  | 'Physics Lab'
  | 'Chemistry Lab'
  | 'Tutorial Room';

export type RoomCondition = 
  | 'Operational' 
  | 'Maintenance' 
  | 'Closed';

export type AvailabilityStatus = 
  | 'AVAILABLE' 
  | 'OCCUPIED' 
  | 'UNKNOWN';

export type DayOfWeek = 
  | 'Monday' 
  | 'Tuesday' 
  | 'Wednesday' 
  | 'Thursday' 
  | 'Friday' 
  | 'Saturday' 
  | 'Sunday';

export interface Classroom {
  id: string;
  roomNumber: string; // e.g. "LH-101", "LAB-204"
  buildingName: string; // e.g. "Main Academic Block"
  floor: number; // e.g. 1, 2, 3
  capacity: number;
  type: RoomType;
  condition: RoomCondition;
  facilities: string[]; // e.g. ["Projector", "Air Conditioning", "Smart Board", "Sound System", "Wi-Fi"]
  notes?: string;
  department?: string;
}

export interface TimetableEntry {
  id: string;
  classroomId: string; // Links to Classroom.id
  roomNumber: string; // denormalized for convenience
  subject: string;
  className: string; // e.g. "CS-3A", "B.Tech Mech 2nd Year"
  facultyName: string;
  dayOfWeek: DayOfWeek;
  specificDate?: string; // Optional YYYY-MM-DD for one-off exams/events
  startTime: string; // "HH:MM" in 24hr format e.g. "09:00"
  endTime: string; // "HH:MM" in 24hr format e.g. "10:30"
  sessionType?: 'Lecture' | 'Lab' | 'Tutorial' | 'Seminar' | 'Exam' | 'Reserved';
}

export interface AvailabilityResult {
  classroom: Classroom;
  status: AvailabilityStatus;
  statusReason: string;
  currentSchedule?: TimetableEntry;
  nextSchedule?: TimetableEntry;
  freeUntil?: string; // e.g., "11:30 AM" or "Rest of day"
  occupiedUntil?: string; // e.g., "10:30 AM"
  allSchedulesForDay: TimetableEntry[];
}

export interface ClashCheckResult {
  hasClash: boolean;
  conflictingEntry?: TimetableEntry;
  reason?: string;
}
