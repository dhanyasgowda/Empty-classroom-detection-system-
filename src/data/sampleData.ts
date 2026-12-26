import { Classroom, TimetableEntry } from '../types';

export const INITIAL_CLASSROOMS: Classroom[] = [
  {
    id: 'room-1',
    roomNumber: 'LH-101',
    buildingName: 'Main Academic Block',
    floor: 1,
    capacity: 120,
    type: 'Lecture Hall',
    condition: 'Operational',
    facilities: ['Tiered Seating', 'Dual Projectors', 'Wireless Mic', 'Air Conditioning', 'High-Speed Wi-Fi'],
    department: 'Computer Science & Engineering',
    notes: 'Main auditorium-style lecture hall for large batches.'
  },
  {
    id: 'room-2',
    roomNumber: 'LH-102',
    buildingName: 'Main Academic Block',
    floor: 1,
    capacity: 90,
    type: 'Lecture Hall',
    condition: 'Operational',
    facilities: ['Single Projector', 'Whiteboard', 'Air Conditioning', 'Podium Mic'],
    department: 'Information Technology',
    notes: 'Standard lecture hall.'
  },
  {
    id: 'room-3',
    roomNumber: 'CS-LAB-1',
    buildingName: 'Turing Computer Wing',
    floor: 2,
    capacity: 45,
    type: 'Computer Lab',
    condition: 'Operational',
    facilities: ['45 High-Spec PCs', 'Ubuntu / Windows Dual Boot', 'Smart Projector', 'Air Conditioning', 'Gigabit LAN'],
    department: 'Computer Science',
    notes: 'Systems and Algorithms Programming Lab.'
  },
  {
    id: 'room-4',
    roomNumber: 'CS-LAB-2',
    buildingName: 'Turing Computer Wing',
    floor: 2,
    capacity: 40,
    type: 'Computer Lab',
    condition: 'Operational',
    facilities: ['40 AI Workstations', 'GPU cluster access', 'Interactive Whiteboard', 'Air Conditioning'],
    department: 'Artificial Intelligence & Data Science',
    notes: 'Dedicated Deep Learning & Data Science laboratory.'
  },
  {
    id: 'room-5',
    roomNumber: 'SC-201',
    buildingName: 'Science & Research Block',
    floor: 2,
    capacity: 60,
    type: 'Smart Classroom',
    condition: 'Operational',
    facilities: ['Interactive Touch Panel', 'Smart Camera Tracking', 'Surround Sound', 'Air Conditioning'],
    department: 'Electronics & Communication',
    notes: 'Hybrid enabled classroom with lecture capture.'
  },
  {
    id: 'room-6',
    roomNumber: 'PHY-LAB',
    buildingName: 'Science & Research Block',
    floor: 1,
    capacity: 35,
    type: 'Physics Lab',
    condition: 'Operational',
    facilities: ['Spectrometers', 'Dark Room Facility', 'Interferometers', 'Optical Benches'],
    department: 'Applied Sciences',
    notes: 'Optics and Modern Physics Lab.'
  },
  {
    id: 'room-7',
    roomNumber: 'AUD-SEM-1',
    buildingName: 'Main Academic Block',
    floor: 3,
    capacity: 250,
    type: 'Seminar Hall',
    condition: 'Operational',
    facilities: ['Dolby Sound', 'Stage Lighting', 'Dual 4K Screens', 'Central AC', 'Green Room'],
    department: 'Central University Facility',
    notes: 'Guest talks, department seminars, and symposiums.'
  },
  {
    id: 'room-8',
    roomNumber: 'ENG-304',
    buildingName: 'Engineering Tower',
    floor: 3,
    capacity: 70,
    type: 'Lecture Hall',
    condition: 'Operational',
    facilities: ['Projector', 'Whiteboard', 'Sound Bar', 'Ceiling Fans'],
    department: 'Mechanical Engineering',
    notes: 'Thermodynamics and CAD lecture hall.'
  },
  {
    id: 'room-9',
    roomNumber: 'ENG-305',
    buildingName: 'Engineering Tower',
    floor: 3,
    capacity: 50,
    type: 'Tutorial Room',
    condition: 'Operational',
    facilities: ['Modular Tables', 'Whiteboards on 3 walls', 'Wi-Fi'],
    department: 'Civil Engineering',
    notes: 'Group discussion and problem-solving sessions.'
  },
  {
    id: 'room-10',
    roomNumber: 'LH-103',
    buildingName: 'Main Academic Block',
    floor: 1,
    capacity: 85,
    type: 'Lecture Hall',
    condition: 'Maintenance',
    facilities: ['Projector (Repairs ongoing)', 'Ceiling AC (Off)'],
    department: 'Electrical Engineering',
    notes: 'Under HVAC duct renovation until weekend. Class occupancy status is UNKNOWN / Inactive.'
  },
  {
    id: 'room-11',
    roomNumber: 'CHEM-LAB',
    buildingName: 'Science & Research Block',
    floor: 1,
    capacity: 30,
    type: 'Chemistry Lab',
    condition: 'Operational',
    facilities: ['Fume Hoods', 'Digital Balances', 'Safety Eyewash Station', 'Centrifuges'],
    department: 'Applied Sciences',
    notes: 'Organic and Analytical Chemistry.'
  },
  {
    id: 'room-12',
    roomNumber: 'SMART-401',
    buildingName: 'Innovation Hub',
    floor: 4,
    capacity: 55,
    type: 'Smart Classroom',
    condition: 'Operational',
    facilities: ['Digital Whiteboard', 'Video Conferencing Kit', 'Wireless Display Casting', 'Air Conditioning'],
    department: 'Management Studies',
    notes: 'Case study discussion arena.'
  }
];

export const INITIAL_TIMETABLE: TimetableEntry[] = [
  // Monday schedules
  {
    id: 'tt-1',
    classroomId: 'room-1',
    roomNumber: 'LH-101',
    subject: 'Data Structures & Algorithms',
    className: 'CS-3A (3rd Sem CSE)',
    facultyName: 'Dr. Ramesh Sharma',
    dayOfWeek: 'Monday',
    startTime: '09:00',
    endTime: '10:30',
    sessionType: 'Lecture'
  },
  {
    id: 'tt-2',
    classroomId: 'room-1',
    roomNumber: 'LH-101',
    subject: 'Operating Systems & System Calls',
    className: 'CS-4B (4th Sem CSE)',
    facultyName: 'Prof. Priya Menon',
    dayOfWeek: 'Monday',
    startTime: '11:00',
    endTime: '12:30',
    sessionType: 'Lecture'
  },
  {
    id: 'tt-3',
    classroomId: 'room-1',
    roomNumber: 'LH-101',
    subject: 'Computer Networks',
    className: 'IT-3A (3rd Sem IT)',
    facultyName: 'Dr. Vivek Kulkarni',
    dayOfWeek: 'Monday',
    startTime: '14:00',
    endTime: '15:30',
    sessionType: 'Lecture'
  },

  // LH-102
  {
    id: 'tt-4',
    classroomId: 'room-2',
    roomNumber: 'LH-102',
    subject: 'Database Management Systems',
    className: 'CS-3B (3rd Sem CSE)',
    facultyName: 'Dr. Ananya Roy',
    dayOfWeek: 'Monday',
    startTime: '09:30',
    endTime: '11:00',
    sessionType: 'Lecture'
  },
  {
    id: 'tt-5',
    classroomId: 'room-2',
    roomNumber: 'LH-102',
    subject: 'Software Engineering & Agile Methodologies',
    className: 'IT-4A (4th Sem IT)',
    facultyName: 'Prof. Suresh Nair',
    dayOfWeek: 'Monday',
    startTime: '13:30',
    endTime: '15:00',
    sessionType: 'Lecture'
  },

  // CS-LAB-1
  {
    id: 'tt-6',
    classroomId: 'room-3',
    roomNumber: 'CS-LAB-1',
    subject: 'Web Technologies & Full Stack Lab',
    className: 'CS-5A (5th Sem CSE)',
    facultyName: 'Prof. Neha Gupta',
    dayOfWeek: 'Monday',
    startTime: '09:00',
    endTime: '12:00',
    sessionType: 'Lab'
  },
  {
    id: 'tt-7',
    classroomId: 'room-3',
    roomNumber: 'CS-LAB-1',
    subject: 'Data Structures Practicals',
    className: 'CS-3A (Batch 1)',
    facultyName: 'Dr. Ramesh Sharma',
    dayOfWeek: 'Monday',
    startTime: '13:00',
    endTime: '16:00',
    sessionType: 'Lab'
  },

  // CS-LAB-2
  {
    id: 'tt-8',
    classroomId: 'room-4',
    roomNumber: 'CS-LAB-2',
    subject: 'Deep Learning & PyTorch Hands-On',
    className: 'AI-7A (7th Sem AI/DS)',
    facultyName: 'Dr. Arjun Varma',
    dayOfWeek: 'Monday',
    startTime: '10:00',
    endTime: '13:00',
    sessionType: 'Lab'
  },
  {
    id: 'tt-9',
    classroomId: 'room-4',
    roomNumber: 'CS-LAB-2',
    subject: 'Computer Vision & OpenCV Lab',
    className: 'AI-7B (7th Sem AI/DS)',
    facultyName: 'Dr. Arjun Varma',
    dayOfWeek: 'Monday',
    startTime: '14:00',
    endTime: '17:00',
    sessionType: 'Lab'
  },

  // SC-201
  {
    id: 'tt-10',
    classroomId: 'room-5',
    roomNumber: 'SC-201',
    subject: 'Digital Signal Processing',
    className: 'ECE-5A (5th Sem ECE)',
    facultyName: 'Prof. Meenakshi Sundaram',
    dayOfWeek: 'Monday',
    startTime: '10:00',
    endTime: '11:30',
    sessionType: 'Lecture'
  },
  {
    id: 'tt-11',
    classroomId: 'room-5',
    roomNumber: 'SC-201',
    subject: 'VLSI Design & Embedded Systems',
    className: 'ECE-6A (6th Sem ECE)',
    facultyName: 'Dr. Harish Patel',
    dayOfWeek: 'Monday',
    startTime: '14:30',
    endTime: '16:00',
    sessionType: 'Lecture'
  },

  // PHY-LAB
  {
    id: 'tt-12',
    classroomId: 'room-6',
    roomNumber: 'PHY-LAB',
    subject: 'Engineering Physics Lab',
    className: 'B.Tech 1st Year (Group B)',
    facultyName: 'Dr. Sunita Rao',
    dayOfWeek: 'Monday',
    startTime: '09:00',
    endTime: '11:00',
    sessionType: 'Lab'
  },

  // AUD-SEM-1
  {
    id: 'tt-13',
    classroomId: 'room-7',
    roomNumber: 'AUD-SEM-1',
    subject: 'Distinguished Guest Lecture: AI in Healthcare',
    className: 'Open to All Engineering Students',
    facultyName: 'Keynote Speaker: Dr. Sarah Lin (Stanford)',
    dayOfWeek: 'Monday',
    startTime: '14:00',
    endTime: '16:30',
    sessionType: 'Seminar'
  },

  // ENG-304
  {
    id: 'tt-14',
    classroomId: 'room-8',
    roomNumber: 'ENG-304',
    subject: 'Fluid Dynamics & Hydraulics',
    className: 'MECH-4A (4th Sem Mechanical)',
    facultyName: 'Prof. Rajesh Khanna',
    dayOfWeek: 'Monday',
    startTime: '09:00',
    endTime: '10:30',
    sessionType: 'Lecture'
  },
  {
    id: 'tt-15',
    classroomId: 'room-8',
    roomNumber: 'ENG-304',
    subject: 'Kinematics of Machinery',
    className: 'MECH-4B (4th Sem Mechanical)',
    facultyName: 'Prof. Sandeep Joshi',
    dayOfWeek: 'Monday',
    startTime: '11:30',
    endTime: '13:00',
    sessionType: 'Lecture'
  },

  // Tuesday schedules
  {
    id: 'tt-16',
    classroomId: 'room-1',
    roomNumber: 'LH-101',
    subject: 'Artificial Intelligence & Search Algorithms',
    className: 'CS-5B (5th Sem CSE)',
    facultyName: 'Dr. Arjun Varma',
    dayOfWeek: 'Tuesday',
    startTime: '09:00',
    endTime: '10:30',
    sessionType: 'Lecture'
  },
  {
    id: 'tt-17',
    classroomId: 'room-1',
    roomNumber: 'LH-101',
    subject: 'Compiler Design',
    className: 'CS-6A (6th Sem CSE)',
    facultyName: 'Prof. Neha Gupta',
    dayOfWeek: 'Tuesday',
    startTime: '11:00',
    endTime: '12:30',
    sessionType: 'Lecture'
  },
  {
    id: 'tt-18',
    classroomId: 'room-2',
    roomNumber: 'LH-102',
    subject: 'Discrete Mathematics',
    className: 'CS-2A (2nd Sem CSE)',
    facultyName: 'Dr. Vandana Joshi',
    dayOfWeek: 'Tuesday',
    startTime: '10:00',
    endTime: '11:30',
    sessionType: 'Lecture'
  },

  // Wednesday schedules
  {
    id: 'tt-19',
    classroomId: 'room-1',
    roomNumber: 'LH-101',
    subject: 'Data Structures & Algorithms',
    className: 'CS-3A (3rd Sem CSE)',
    facultyName: 'Dr. Ramesh Sharma',
    dayOfWeek: 'Wednesday',
    startTime: '09:00',
    endTime: '10:30',
    sessionType: 'Lecture'
  },
  {
    id: 'tt-20',
    classroomId: 'room-3',
    roomNumber: 'CS-LAB-1',
    subject: 'Cloud Computing & AWS Lab',
    className: 'CS-7A (7th Sem CSE)',
    facultyName: 'Prof. Suresh Nair',
    dayOfWeek: 'Wednesday',
    startTime: '10:00',
    endTime: '13:00',
    sessionType: 'Lab'
  },

  // Thursday schedules
  {
    id: 'tt-21',
    classroomId: 'room-1',
    roomNumber: 'LH-101',
    subject: 'Computer Networks',
    className: 'IT-3A (3rd Sem IT)',
    facultyName: 'Dr. Vivek Kulkarni',
    dayOfWeek: 'Thursday',
    startTime: '11:00',
    endTime: '12:30',
    sessionType: 'Lecture'
  },
  {
    id: 'tt-22',
    classroomId: 'room-5',
    roomNumber: 'SC-201',
    subject: 'Microprocessors & Microcontrollers',
    className: 'ECE-4A (4th Sem ECE)',
    facultyName: 'Prof. Meenakshi Sundaram',
    dayOfWeek: 'Thursday',
    startTime: '13:30',
    endTime: '15:00',
    sessionType: 'Lecture'
  },

  // Friday schedules
  {
    id: 'tt-23',
    classroomId: 'room-1',
    roomNumber: 'LH-101',
    subject: 'Cyber Security & Cryptography',
    className: 'CS-7A (7th Sem CSE)',
    facultyName: 'Dr. Ananya Roy',
    dayOfWeek: 'Friday',
    startTime: '09:30',
    endTime: '11:00',
    sessionType: 'Lecture'
  },
  {
    id: 'tt-24',
    classroomId: 'room-8',
    roomNumber: 'ENG-304',
    subject: 'Heat Transfer & Thermodynamics',
    className: 'MECH-5A (5th Sem Mechanical)',
    facultyName: 'Prof. Rajesh Khanna',
    dayOfWeek: 'Friday',
    startTime: '10:00',
    endTime: '11:30',
    sessionType: 'Lecture'
  }
];
