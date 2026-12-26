import { Classroom, TimetableEntry, AvailabilityResult, AvailabilityStatus, ClashCheckResult, DayOfWeek } from '../types';

export function timeToMinutes(timeStr: string): number {
  if (!timeStr) return 0;
  const [hours, minutes] = timeStr.split(':').map(Number);
  return (hours || 0) * 60 + (minutes || 0);
}

export function minutesToTime(minutes: number): string {
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  const pad = (n: number) => n.toString().padStart(2, '0');
  return `${pad(h)}:${pad(m)}`;
}

export function formatTime12h(timeStr: string): string {
  if (!timeStr) return '';
  const [hoursStr, minutesStr] = timeStr.split(':');
  let h = parseInt(hoursStr, 10);
  const m = minutesStr || '00';
  const ampm = h >= 12 ? 'PM' : 'AM';
  h = h % 12;
  h = h ? h : 12; // 0 becomes 12
  return `${h}:${m} ${ampm}`;
}

export function getDayOfWeekFromDate(dateStr: string): DayOfWeek {
  if (!dateStr) return 'Monday';
  const date = new Date(dateStr + 'T00:00:00');
  const days: DayOfWeek[] = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
  return days[date.getDay()];
}

export function getTodayDateString(): string {
  const now = new Date();
  const year = now.getFullYear();
  const month = (now.getMonth() + 1).toString().padStart(2, '0');
  const day = now.getDate().toString().padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function getCurrentTimeString(): string {
  const now = new Date();
  const hours = now.getHours().toString().padStart(2, '0');
  const minutes = now.getMinutes().toString().padStart(2, '0');
  return `${hours}:${minutes}`;
}

/**
 * Checks availability of a classroom at a given date/day and time
 */
export function checkClassroomAvailability(
  classroom: Classroom,
  timetables: TimetableEntry[],
  dayOfWeek: DayOfWeek,
  timeStr: string,
  specificDate?: string
): AvailabilityResult {
  const targetMinutes = timeToMinutes(timeStr);

  // 1. Check physical classroom status
  if (classroom.condition === 'Maintenance') {
    return {
      classroom,
      status: 'UNKNOWN',
      statusReason: `Classroom is currently closed for maintenance / renovations (${classroom.notes || 'HVAC/equipment servicing'}). Availability unconfirmed.`,
      allSchedulesForDay: []
    };
  }

  if (classroom.condition === 'Closed') {
    return {
      classroom,
      status: 'UNKNOWN',
      statusReason: 'Classroom is marked as closed or inactive by administration.',
      allSchedulesForDay: []
    };
  }

  // 2. Academic operational hours check (07:00 AM to 21:00 PM)
  const campusOpening = 7 * 60; // 07:00
  const campusClosing = 21 * 60; // 21:00

  if (targetMinutes < campusOpening || targetMinutes > campusClosing) {
    return {
      classroom,
      status: 'UNKNOWN',
      statusReason: `Selected time (${formatTime12h(timeStr)}) is outside normal academic building hours (07:00 AM – 09:00 PM). Classroom is locked.`,
      allSchedulesForDay: []
    };
  }

  // 3. Find schedules for this room on the specified day
  const roomSchedules = timetables.filter((entry) => {
    if (entry.classroomId !== classroom.id && entry.roomNumber !== classroom.roomNumber) {
      return false;
    }
    // Match date if specified, otherwise match recurring day of week
    if (specificDate && entry.specificDate) {
      return entry.specificDate === specificDate;
    }
    return entry.dayOfWeek === dayOfWeek;
  });

  // Sort chronologically
  roomSchedules.sort((a, b) => timeToMinutes(a.startTime) - timeToMinutes(b.startTime));

  // 4. Check if current time falls within any schedule
  const activeSchedule = roomSchedules.find((entry) => {
    const start = timeToMinutes(entry.startTime);
    const end = timeToMinutes(entry.endTime);
    return targetMinutes >= start && targetMinutes < end;
  });

  if (activeSchedule) {
    // Classroom is OCCUPIED
    const nextAfterThis = roomSchedules.find(
      (entry) => timeToMinutes(entry.startTime) >= timeToMinutes(activeSchedule.endTime)
    );

    return {
      classroom,
      status: 'OCCUPIED',
      statusReason: `Occupied by ${activeSchedule.subject} (${activeSchedule.className}) from ${formatTime12h(activeSchedule.startTime)} to ${formatTime12h(activeSchedule.endTime)}.`,
      currentSchedule: activeSchedule,
      nextSchedule: nextAfterThis,
      occupiedUntil: formatTime12h(activeSchedule.endTime),
      allSchedulesForDay: roomSchedules
    };
  }

  // 5. Classroom is AVAILABLE!
  // Find next upcoming schedule
  const nextSchedule = roomSchedules.find(
    (entry) => timeToMinutes(entry.startTime) > targetMinutes
  );

  let freeUntil = 'Rest of day (until 09:00 PM)';
  if (nextSchedule) {
    freeUntil = `${formatTime12h(nextSchedule.startTime)} (Next: ${nextSchedule.subject})`;
  }

  return {
    classroom,
    status: 'AVAILABLE',
    statusReason: `Classroom is empty and available for study, faculty booking, or ad-hoc sessions. Free until ${freeUntil}.`,
    nextSchedule,
    freeUntil,
    allSchedulesForDay: roomSchedules
  };
}

/**
 * Validates whether a new or updated timetable entry clashes with existing entries
 */
export function checkTimetableClash(
  entryToValidate: {
    id?: string;
    classroomId: string;
    dayOfWeek: DayOfWeek;
    startTime: string;
    endTime: string;
    specificDate?: string;
  },
  existingEntries: TimetableEntry[]
): ClashCheckResult {
  const newStart = timeToMinutes(entryToValidate.startTime);
  const newEnd = timeToMinutes(entryToValidate.endTime);

  if (newEnd <= newStart) {
    return {
      hasClash: true,
      reason: 'End time must be later than start time.'
    };
  }

  for (const existing of existingEntries) {
    // Skip self if editing
    if (entryToValidate.id && existing.id === entryToValidate.id) {
      continue;
    }

    // Must be same classroom
    if (existing.classroomId !== entryToValidate.classroomId) {
      continue;
    }

    // Check day/date match
    let daysOverlap = false;
    if (entryToValidate.specificDate && existing.specificDate) {
      daysOverlap = entryToValidate.specificDate === existing.specificDate;
    } else {
      daysOverlap = existing.dayOfWeek === entryToValidate.dayOfWeek;
    }

    if (!daysOverlap) {
      continue;
    }

    // Check time overlap: newStart < existingEnd && newEnd > existingStart
    const exStart = timeToMinutes(existing.startTime);
    const exEnd = timeToMinutes(existing.endTime);

    const isOverlapping = newStart < exEnd && newEnd > exStart;

    if (isOverlapping) {
      return {
        hasClash: true,
        conflictingEntry: existing,
        reason: `Timetable Clash! This classroom is already scheduled for "${existing.subject}" (${existing.className}) from ${formatTime12h(existing.startTime)} to ${formatTime12h(existing.endTime)} on ${existing.dayOfWeek}.`
      };
    }
  }

  return {
    hasClash: false
  };
}
