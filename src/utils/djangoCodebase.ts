export interface DjangoFile {
  name: string;
  path: string;
  language: string;
  description: string;
  content: string;
}

export const DJANGO_FILES: DjangoFile[] = [
  {
    name: 'models.py',
    path: 'classroom_app/models.py',
    language: 'python',
    description: 'Django ORM Models for Classroom and TimetableEntry with clean() overlap validation method',
    content: `from django.db import models
from django.core.exceptions import ValidationError
from django.utils.translation import gettext_lazy as _

class Classroom(models.Model):
    ROOM_TYPES = [
        ('Lecture Hall', 'Lecture Hall'),
        ('Seminar Hall', 'Seminar Hall'),
        ('Computer Lab', 'Computer Lab'),
        ('Smart Classroom', 'Smart Classroom'),
        ('Physics Lab', 'Physics Lab'),
        ('Chemistry Lab', 'Chemistry Lab'),
        ('Tutorial Room', 'Tutorial Room'),
    ]

    CONDITION_CHOICES = [
        ('Operational', 'Operational'),
        ('Maintenance', 'Under Maintenance'),
        ('Closed', 'Closed / Inactive'),
    ]

    room_number = models.CharField(max_length=50, unique=True, help_text="e.g. LH-101, LAB-204")
    building_name = models.CharField(max_length=100, help_text="e.g. Main Academic Block")
    floor = models.IntegerField(default=1)
    capacity = models.PositiveIntegerField(help_text="Seating capacity")
    room_type = models.CharField(max_length=50, choices=ROOM_TYPES, default='Lecture Hall')
    condition = models.CharField(max_length=30, choices=CONDITION_CHOICES, default='Operational')
    facilities = models.TextField(blank=True, help_text="Comma-separated: Projector, AC, Wi-Fi, Smart Board")
    department = models.CharField(max_length=100, blank=True)
    notes = models.TextField(blank=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        db_table = 'classrooms'
        ordering = ['building_name', 'floor', 'room_number']

    def __str__(self):
        return f"{self.room_number} ({self.building_name} - Floor {self.floor})"

    def get_facilities_list(self):
        if not self.facilities:
            return []
        return [f.strip() for f in self.facilities.split(',') if f.strip()]


class TimetableEntry(models.Model):
    DAYS_OF_WEEK = [
        ('Monday', 'Monday'),
        ('Tuesday', 'Tuesday'),
        ('Wednesday', 'Wednesday'),
        ('Thursday', 'Thursday'),
        ('Friday', 'Friday'),
        ('Saturday', 'Saturday'),
        ('Sunday', 'Sunday'),
    ]

    SESSION_TYPES = [
        ('Lecture', 'Lecture'),
        ('Lab', 'Lab Practical'),
        ('Tutorial', 'Tutorial'),
        ('Seminar', 'Seminar / Talk'),
        ('Exam', 'Examination'),
    ]

    classroom = models.ForeignKey(Classroom, on_delete=models.CASCADE, related_name='timetables')
    subject = models.CharField(max_length=150, help_text="e.g. Data Structures & Algorithms")
    class_name = models.CharField(max_length=100, help_text="Batch or section e.g. CS-3A")
    faculty_name = models.CharField(max_length=120, help_text="Instructor name")
    day_of_week = models.CharField(max_length=20, choices=DAYS_OF_WEEK)
    specific_date = models.DateField(null=True, blank=True, help_text="Optional for one-off exams/events")
    start_time = models.TimeField(help_text="Class start time (e.g. 09:00:00)")
    end_time = models.TimeField(help_text="Class end time (e.g. 10:30:00)")
    session_type = models.CharField(max_length=30, choices=SESSION_TYPES, default='Lecture')

    class Meta:
        db_table = 'timetable_entries'
        ordering = ['day_of_week', 'start_time']

    def clean(self):
        """
        Custom validation to prevent overlapping timetable entries for the same classroom.
        Formula: (New_Start < Existing_End) AND (New_End > Existing_Start)
        """
        super().clean()

        if self.start_time and self.end_time and self.end_time <= self.start_time:
            raise ValidationError({'end_time': _('End time must be after start time.')})

        # Check existing entries for the same classroom and matching day/date
        conflicts = TimetableEntry.objects.filter(classroom=self.classroom)

        if self.specific_date:
            conflicts = conflicts.filter(specific_date=self.specific_date)
        else:
            conflicts = conflicts.filter(day_of_week=self.day_of_week, specific_date__isnull=True)

        if self.pk:
            conflicts = conflicts.exclude(pk=self.pk)

        # Overlap condition check
        clashing_entry = conflicts.filter(
            start_time__lt=self.end_time,
            end_time__gt=self.start_time
        ).first()

        if clashing_entry:
            raise ValidationError(
                _(f"Overlapping Entry Conflict! Classroom {self.classroom.room_number} is already booked for "
                  f"'{clashing_entry.subject}' ({clashing_entry.class_name}) on {self.day_of_week} "
                  f"from {clashing_entry.start_time.strftime('%H:%M')} to {clashing_entry.end_time.strftime('%H:%M')}.")
            )

    def save(self, *args, **kwargs):
        self.full_clean()
        super().save(*args, **kwargs)

    def __str__(self):
        return f"{self.classroom.room_number} | {self.subject} ({self.day_of_week} {self.start_time}-{self.end_time})"
`
  },
  {
    name: 'views.py',
    path: 'classroom_app/views.py',
    language: 'python',
    description: 'Django View controllers for Search, Availability Check, Dashboard, and Admin CRUD operations',
    content: `from django.shortcuts import render, get_object_or_404, redirect
from django.contrib import messages
from django.contrib.auth.decorators import login_required, user_passes_test
from django.http import JsonResponse
from datetime import datetime, time
from .models import Classroom, TimetableEntry
from .forms import ClassroomForm, TimetableEntryForm

def is_admin_user(user):
    return user.is_authenticated and (user.is_staff or user.is_superuser)

def home(request):
    """
    Homepage with main search bar, quick filters, and recent availability stats
    """
    all_classrooms = Classroom.objects.all()
    buildings = Classroom.objects.values_list('building_name', flat=True).distinct()
    
    current_time_str = datetime.now().strftime('%H:%M')
    current_day_str = datetime.now().strftime('%A')
    current_date_str = datetime.now().strftime('%Y-%m-%d')

    context = {
        'all_classrooms': all_classrooms,
        'buildings': buildings,
        'default_time': current_time_str,
        'default_day': current_day_str,
        'default_date': current_date_str,
    }
    return render(request, 'classroom_app/home.html', context)


def check_availability_logic(classroom, day_of_week, target_time, target_date=None):
    """
    Core business logic that calculates whether a classroom is Available, Occupied, or Unknown
    """
    # 1. Condition check
    if classroom.condition == 'Maintenance':
        return {
            'status': 'UNKNOWN',
            'badge_class': 'warning',
            'reason': f"Classroom under maintenance ({classroom.notes or 'Maintenance ongoing'}). Status unknown.",
            'active_schedule': None,
            'next_schedule': None
        }
    
    if classroom.condition == 'Closed':
        return {
            'status': 'UNKNOWN',
            'badge_class': 'secondary',
            'reason': "Classroom is closed/inactive by administration.",
            'active_schedule': None,
            'next_schedule': None
        }

    # 2. Operating hours check (07:00 to 21:00)
    campus_open = time(7, 0)
    campus_close = time(21, 0)
    if target_time < campus_open or target_time > campus_close:
        return {
            'status': 'UNKNOWN',
            'badge_class': 'secondary',
            'reason': f"Selected time {target_time.strftime('%H:%M')} is outside campus operational hours (07:00-21:00).",
            'active_schedule': None,
            'next_schedule': None
        }

    # 3. Query timetable
    qs = TimetableEntry.objects.filter(classroom=classroom)
    if target_date:
        qs = qs.filter(models.Q(specific_date=target_date) | models.Q(day_of_week=day_of_week, specific_date__isnull=True))
    else:
        qs = qs.filter(day_of_week=day_of_week)

    schedules = list(qs.order_by('start_time'))

    # Active match: start_time <= target_time < end_time
    active = next((s for s in schedules if s.start_time <= target_time < s.end_time), None)

    if active:
        next_entry = next((s for s in schedules if s.start_time >= active.end_time), None)
        return {
            'status': 'OCCUPIED',
            'badge_class': 'danger',
            'reason': f"Occupied by {active.subject} ({active.class_name})",
            'active_schedule': active,
            'next_schedule': next_entry
        }

    # If no active schedule -> AVAILABLE!
    next_entry = next((s for s in schedules if s.start_time > target_time), None)
    return {
        'status': 'AVAILABLE',
        'badge_class': 'success',
        'reason': "Classroom is currently empty and available.",
        'active_schedule': None,
        'next_schedule': next_entry
    }


def search_classroom(request):
    """
    Search classroom status for a given classroom query, date, and time
    """
    room_query = request.GET.get('room_number', '').strip()
    date_str = request.GET.get('date', '').strip()
    time_str = request.GET.get('time', '').strip()
    day_str = request.GET.get('day', '').strip()

    classroom = None
    result = None

    if room_query:
        classroom = Classroom.objects.filter(room_number__iexact=room_query).first()
        if not classroom:
            classroom = Classroom.objects.filter(room_number__icontains=room_query).first()

    if classroom and (time_str or date_str):
        try:
            target_time = datetime.strptime(time_str, '%H:%M').time() if time_str else datetime.now().time()
        except ValueError:
            target_time = datetime.now().time()

        if date_str:
            try:
                target_date = datetime.strptime(date_str, '%Y-%m-%d').date()
                day_of_week = target_date.strftime('%A')
            except ValueError:
                target_date = None
                day_of_week = day_str or datetime.now().strftime('%A')
        else:
            target_date = None
            day_of_week = day_str or datetime.now().strftime('%A')

        result = check_availability_logic(classroom, day_of_week, target_time, target_date)
        result['all_day_schedules'] = TimetableEntry.objects.filter(
            classroom=classroom,
            day_of_week=day_of_week
        ).order_by('start_time')

    context = {
        'classroom': classroom,
        'result': result,
        'room_query': room_query,
        'selected_date': date_str,
        'selected_time': time_str,
        'selected_day': day_str,
    }
    return render(request, 'classroom_app/search_result.html', context)


def dashboard(request):
    """
    Comprehensive dashboard listing all classrooms with real-time availability badges
    """
    date_str = request.GET.get('date', datetime.now().strftime('%Y-%m-%d'))
    time_str = request.GET.get('time', datetime.now().strftime('%H:%M'))
    building_filter = request.GET.get('building', '')
    status_filter = request.GET.get('status', '')

    try:
        target_time = datetime.strptime(time_str, '%H:%M').time()
    except ValueError:
        target_time = datetime.now().time()

    try:
        target_date = datetime.strptime(date_str, '%Y-%m-%d').date()
        day_of_week = target_date.strftime('%A')
    except ValueError:
        day_of_week = datetime.now().strftime('%A')
        target_date = None

    classrooms_qs = Classroom.objects.all()
    if building_filter:
        classrooms_qs = classrooms_qs.filter(building_name=building_filter)

    classroom_cards = []
    total_available = 0
    total_occupied = 0
    total_unknown = 0

    for room in classrooms_qs:
        res = check_availability_logic(room, day_of_week, target_time, target_date)
        
        if res['status'] == 'AVAILABLE':
            total_available += 1
        elif res['status'] == 'OCCUPIED':
            total_occupied += 1
        else:
            total_unknown += 1

        if not status_filter or status_filter == res['status']:
            classroom_cards.append({
                'classroom': room,
                'status': res['status'],
                'badge_class': res['badge_class'],
                'reason': res['reason'],
                'active_schedule': res['active_schedule'],
                'next_schedule': res['next_schedule']
            })

    buildings = Classroom.objects.values_list('building_name', flat=True).distinct()

    context = {
        'classroom_cards': classroom_cards,
        'buildings': buildings,
        'selected_building': building_filter,
        'selected_status': status_filter,
        'date_str': date_str,
        'time_str': time_str,
        'day_of_week': day_of_week,
        'stats': {
            'total': classrooms_qs.count(),
            'available': total_available,
            'occupied': total_occupied,
            'unknown': total_unknown,
        }
    }
    return render(request, 'classroom_app/dashboard.html', context)


# ==================== ADMINISTRATOR VIEWS ====================

@user_passes_test(is_admin_user, login_url='/accounts/login/')
def admin_panel(request):
    """
    Admin control center: manage classrooms and timetables with clash warnings
    """
    classrooms = Classroom.objects.all()
    timetables = TimetableEntry.objects.select_related('classroom').all()
    
    room_form = ClassroomForm()
    timetable_form = TimetableEntryForm()

    context = {
        'classrooms': classrooms,
        'timetables': timetables,
        'room_form': room_form,
        'timetable_form': timetable_form,
    }
    return render(request, 'classroom_app/admin_panel.html', context)


@user_passes_test(is_admin_user, login_url='/accounts/login/')
def add_classroom(request):
    if request.method == 'POST':
        form = ClassroomForm(request.POST)
        if form.is_valid():
            room = form.save()
            messages.success(request, f"Classroom {room.room_number} added successfully!")
            return redirect('admin_panel')
        else:
            messages.error(request, "Failed to add classroom. Please check errors.")
    return redirect('admin_panel')


@user_passes_test(is_admin_user, login_url='/accounts/login/')
def edit_classroom(request, room_id):
    classroom = get_object_or_404(Classroom, pk=room_id)
    if request.method == 'POST':
        form = ClassroomForm(request.POST, instance=classroom)
        if form.is_valid():
            form.save()
            messages.success(request, f"Classroom {classroom.room_number} updated successfully!")
            return redirect('admin_panel')
    else:
        form = ClassroomForm(instance=classroom)
    return render(request, 'classroom_app/edit_classroom.html', {'form': form, 'classroom': classroom})


@user_passes_test(is_admin_user, login_url='/accounts/login/')
def delete_classroom(request, room_id):
    classroom = get_object_or_404(Classroom, pk=room_id)
    room_number = classroom.room_number
    classroom.delete()
    messages.success(request, f"Classroom {room_number} and all its schedules were deleted.")
    return redirect('admin_panel')


@user_passes_test(is_admin_user, login_url='/accounts/login/')
def add_timetable(request):
    if request.method == 'POST':
        form = TimetableEntryForm(request.POST)
        if form.is_valid():
            entry = form.save()
            messages.success(request, f"Scheduled {entry.subject} for {entry.classroom.room_number} successfully!")
            return redirect('admin_panel')
        else:
            # Overlap errors caught here
            error_msgs = "; ".join([f"{k}: {', '.join(v)}" for k, v in form.errors.items()])
            messages.error(request, f"Cannot save timetable entry: {error_msgs}")
    return redirect('admin_panel')


@user_passes_test(is_admin_user, login_url='/accounts/login/')
def delete_timetable(request, entry_id):
    entry = get_object_or_404(TimetableEntry, pk=entry_id)
    entry.delete()
    messages.success(request, "Timetable entry removed successfully.")
    return redirect('admin_panel')
`
  },
  {
    name: 'forms.py',
    path: 'classroom_app/forms.py',
    language: 'python',
    description: 'Django Bootstrap 5 forms with field validation and timetable overlap checking',
    content: `from django import forms
from .models import Classroom, TimetableEntry

class ClassroomForm(forms.ModelForm):
    class Meta:
        model = Classroom
        fields = ['room_number', 'building_name', 'floor', 'capacity', 'room_type', 'condition', 'facilities', 'department', 'notes']
        widgets = {
            'room_number': forms.TextInput(attrs={'class': 'form-control', 'placeholder': 'e.g. LH-101'}),
            'building_name': forms.TextInput(attrs={'class': 'form-control', 'placeholder': 'e.g. Main Academic Block'}),
            'floor': forms.NumberInput(attrs={'class': 'form-control', 'min': 0}),
            'capacity': forms.NumberInput(attrs={'class': 'form-control', 'min': 1}),
            'room_type': forms.Select(attrs={'class': 'form-select'}),
            'condition': forms.Select(attrs={'class': 'form-select'}),
            'facilities': forms.TextInput(attrs={'class': 'form-control', 'placeholder': 'Projector, AC, Smart Board, Wi-Fi'}),
            'department': forms.TextInput(attrs={'class': 'form-control', 'placeholder': 'Computer Science'}),
            'notes': forms.Textarea(attrs={'class': 'form-control', 'rows': 2, 'placeholder': 'Special notes or equipment notes'}),
        }


class TimetableEntryForm(forms.ModelForm):
    class Meta:
        model = TimetableEntry
        fields = ['classroom', 'subject', 'class_name', 'faculty_name', 'day_of_week', 'specific_date', 'start_time', 'end_time', 'session_type']
        widgets = {
            'classroom': forms.Select(attrs={'class': 'form-select'}),
            'subject': forms.TextInput(attrs={'class': 'form-control', 'placeholder': 'e.g. Data Structures & Algorithms'}),
            'class_name': forms.TextInput(attrs={'class': 'form-control', 'placeholder': 'e.g. CS-3A'}),
            'faculty_name': forms.TextInput(attrs={'class': 'form-control', 'placeholder': 'e.g. Dr. Alan Turing'}),
            'day_of_week': forms.Select(attrs={'class': 'form-select'}),
            'specific_date': forms.DateInput(attrs={'class': 'form-control', 'type': 'date'}),
            'start_time': forms.TimeInput(attrs={'class': 'form-control', 'type': 'time'}),
            'end_time': forms.TimeInput(attrs={'class': 'form-control', 'type': 'time'}),
            'session_type': forms.Select(attrs={'class': 'form-select'}),
        }

    def clean(self):
        cleaned_data = super().clean()
        start = cleaned_data.get('start_time')
        end = cleaned_data.get('end_time')
        classroom = cleaned_data.get('classroom')
        day = cleaned_data.get('day_of_week')
        specific_date = cleaned_data.get('specific_date')

        if start and end and end <= start:
            self.add_error('end_time', "End time must be strictly after start time.")

        if classroom and start and end:
            # Overlap query
            conflicts = TimetableEntry.objects.filter(classroom=classroom)
            if specific_date:
                conflicts = conflicts.filter(specific_date=specific_date)
            else:
                conflicts = conflicts.filter(day_of_week=day, specific_date__isnull=True)

            if self.instance and self.instance.pk:
                conflicts = conflicts.exclude(pk=self.instance.pk)

            clash = conflicts.filter(start_time__lt=end, end_time__gt=start).first()
            if clash:
                self.add_error(None, f"Conflict: {classroom.room_number} is already booked from {clash.start_time.strftime('%H:%M')} to {clash.end_time.strftime('%H:%M')} for {clash.subject} ({clash.class_name}).")

        return cleaned_data
`
  },
  {
    name: 'urls.py',
    path: 'classroom_app/urls.py',
    language: 'python',
    description: 'URL routing connecting views to clean URL endpoints',
    content: `from django.urls import path
from . import views

urlpatterns = [
    # Public User Routes
    path('', views.home, name='home'),
    path('search/', views.search_classroom, name='search_classroom'),
    path('dashboard/', views.dashboard, name='dashboard'),

    # Admin Management Routes
    path('admin-panel/', views.admin_panel, name='admin_panel'),
    path('admin-panel/classroom/add/', views.add_classroom, name='add_classroom'),
    path('admin-panel/classroom/<int:room_id>/edit/', views.edit_classroom, name='edit_classroom'),
    path('admin-panel/classroom/<int:room_id>/delete/', views.delete_classroom, name='delete_classroom'),
    path('admin-panel/timetable/add/', views.add_timetable, name='add_timetable'),
    path('admin-panel/timetable/<int:entry_id>/delete/', views.delete_timetable, name='delete_timetable'),
]
`
  },
  {
    name: 'settings.py',
    path: 'empty_classroom_system/settings.py',
    language: 'python',
    description: 'Django Project Settings configured for MySQL Database connection',
    content: `import os
from pathlib import Path

BASE_DIR = Path(__file__).resolve().parent.parent

SECRET_KEY = 'django-insecure-empty-classroom-detection-system-secret-key'
DEBUG = True
ALLOWED_HOSTS = ['*']

INSTALLED_APPS = [
    'django.contrib.admin',
    'django.contrib.auth',
    'django.contrib.contenttypes',
    'django.contrib.sessions',
    'django.contrib.messages',
    'django.contrib.staticfiles',
    'classroom_app',
]

MIDDLEWARE = [
    'django.middleware.security.SecurityMiddleware',
    'django.contrib.sessions.middleware.SessionMiddleware',
    'django.middleware.common.CommonMiddleware',
    'django.middleware.csrf.CsrfViewMiddleware',
    'django.contrib.auth.middleware.AuthenticationMiddleware',
    'django.contrib.messages.middleware.MessageMiddleware',
    'django.middleware.clickjacking.XFrameOptionsMiddleware',
]

ROOT_URLCONF = 'empty_classroom_system.urls'

TEMPLATES = [
    {
        'BACKEND': 'django.template.backends.django.DjangoTemplates',
        'DIRS': [BASE_DIR / 'templates'],
        'APP_DIRS': True,
        'OPTIONS': {
            'context_processors': [
                'django.template.context_processors.debug',
                'django.template.context_processors.request',
                'django.contrib.auth.context_processors.auth',
                'django.contrib.messages.context_processors.messages',
            ],
        },
    },
]

WSGI_APPLICATION = 'empty_classroom_system.wsgi.application'

# ==================== MYSQL DATABASE CONFIGURATION ====================
# Configure your MySQL database credentials below (or use XAMPP defaults: root / no password)
DATABASES = {
    'default': {
        'ENGINE': 'django.db.backends.mysql',
        'NAME': 'empty_classroom_db',
        'USER': 'root',
        'PASSWORD': '',       # Enter your MySQL password here
        'HOST': '127.0.0.1',
        'PORT': '3306',
        'OPTIONS': {
            'init_command': "SET sql_mode='STRICT_TRANS_TABLES'",
            'charset': 'utf8mb4',
        }
    }
}

AUTH_PASSWORD_VALIDATORS = [
    {'NAME': 'django.contrib.auth.password_validation.MinimumLengthValidator', 'OPTIONS': {'min_length': 6}},
]

LANGUAGE_CODE = 'en-us'
TIME_ZONE = 'UTC'
USE_I18N = True
USE_TZ = True

STATIC_URL = '/static/'
STATICFILES_DIRS = [BASE_DIR / 'static']
DEFAULT_AUTO_FIELD = 'django.db.models.BigAutoField'
LOGIN_REDIRECT_URL = '/'
LOGOUT_REDIRECT_URL = '/'
`
  },
  {
    name: 'schema.sql',
    path: 'database/schema.sql',
    language: 'sql',
    description: 'Complete MySQL database schema creation script with seed data',
    content: `-- Empty Classroom Detection System - MySQL Database Schema & Sample Data
-- Create Database
CREATE DATABASE IF NOT EXISTS empty_classroom_db CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE empty_classroom_db;

-- 1. Classrooms Table
CREATE TABLE IF NOT EXISTS classrooms (
    id INT AUTO_INCREMENT PRIMARY KEY,
    room_number VARCHAR(50) NOT NULL UNIQUE,
    building_name VARCHAR(100) NOT NULL,
    floor INT NOT NULL DEFAULT 1,
    capacity INT UNSIGNED NOT NULL,
    room_type VARCHAR(50) NOT NULL DEFAULT 'Lecture Hall',
    \`condition\` VARCHAR(30) NOT NULL DEFAULT 'Operational',
    facilities TEXT,
    department VARCHAR(100),
    notes TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    INDEX idx_room_number (room_number),
    INDEX idx_building (building_name)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- 2. Timetable Entries Table
CREATE TABLE IF NOT EXISTS timetable_entries (
    id INT AUTO_INCREMENT PRIMARY KEY,
    classroom_id INT NOT NULL,
    subject VARCHAR(150) NOT NULL,
    class_name VARCHAR(100) NOT NULL,
    faculty_name VARCHAR(120) NOT NULL,
    day_of_week ENUM('Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday') NOT NULL,
    specific_date DATE NULL,
    start_time TIME NOT NULL,
    end_time TIME NOT NULL,
    session_type VARCHAR(30) DEFAULT 'Lecture',
    FOREIGN KEY (classroom_id) REFERENCES classrooms(id) ON DELETE CASCADE,
    INDEX idx_day_time (day_of_week, start_time, end_time),
    INDEX idx_room_day (classroom_id, day_of_week)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- ==================== SEED SAMPLE DATA ====================
INSERT INTO classrooms (room_number, building_name, floor, capacity, room_type, \`condition\`, facilities, department, notes) VALUES
('LH-101', 'Main Academic Block', 1, 120, 'Lecture Hall', 'Operational', 'Tiered Seating, Dual Projectors, Mic, AC, Wi-Fi', 'Computer Science', 'Main auditorium style hall.'),
('LH-102', 'Main Academic Block', 1, 90, 'Lecture Hall', 'Operational', 'Projector, Whiteboard, AC, Podium Mic', 'Information Technology', 'Standard lecture hall.'),
('CS-LAB-1', 'Turing Computer Wing', 2, 45, 'Computer Lab', 'Operational', '45 High-Spec PCs, Dual Boot OS, Projector, AC', 'Computer Science', 'Full Stack & Systems programming lab.'),
('CS-LAB-2', 'Turing Computer Wing', 2, 40, 'Computer Lab', 'Operational', '40 AI Workstations, GPU cluster access, AC', 'AI & Data Science', 'Deep Learning laboratory.'),
('SC-201', 'Science & Research Block', 2, 60, 'Smart Classroom', 'Operational', 'Touch Panel, Tracking Camera, AC', 'Electronics', 'Hybrid lecture capture enabled.'),
('PHY-LAB', 'Science & Research Block', 1, 35, 'Physics Lab', 'Operational', 'Spectrometers, Optical Benches, Dark Room', 'Applied Sciences', 'Optics & Mechanics Lab.'),
('AUD-SEM-1', 'Main Academic Block', 3, 250, 'Seminar Hall', 'Operational', 'Dolby Sound, 4K Screens, Central AC', 'Central Facility', 'University symposiums and guest lectures.'),
('LH-103', 'Main Academic Block', 1, 85, 'Lecture Hall', 'Maintenance', 'Projector under repair, AC servicing', 'Electrical Eng', 'Closed for maintenance.');

INSERT INTO timetable_entries (classroom_id, subject, class_name, faculty_name, day_of_week, start_time, end_time, session_type) VALUES
(1, 'Data Structures & Algorithms', 'CS-3A', 'Dr. Ramesh Sharma', 'Monday', '09:00:00', '10:30:00', 'Lecture'),
(1, 'Operating Systems', 'CS-4B', 'Prof. Priya Menon', 'Monday', '11:00:00', '12:30:00', 'Lecture'),
(1, 'Computer Networks', 'IT-3A', 'Dr. Vivek Kulkarni', 'Monday', '14:00:00', '15:30:00', 'Lecture'),
(2, 'Database Management Systems', 'CS-3B', 'Dr. Ananya Roy', 'Monday', '09:30:00', '11:00:00', 'Lecture'),
(3, 'Web Technologies Lab', 'CS-5A', 'Prof. Neha Gupta', 'Monday', '09:00:00', '12:00:00', 'Lab'),
(3, 'Data Structures Practicals', 'CS-3A', 'Dr. Ramesh Sharma', 'Monday', '13:00:00', '16:00:00', 'Lab');
`
  },
  {
    name: 'requirements.txt',
    path: 'requirements.txt',
    language: 'plaintext',
    description: 'Python package requirements for Django and MySQL connectivity',
    content: `Django>=5.0.0
mysqlclient>=2.2.0
PyMySQL>=1.1.0
cryptography>=41.0.0
python-dotenv>=1.0.0
`
  },
  {
    name: 'templates/base.html',
    path: 'templates/base.html',
    language: 'html',
    description: 'Main Bootstrap 5 layout template with navbar, messages, and footer',
    content: `<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>{% block title %}Empty Classroom Detection System{% endblock %}</title>
    <!-- Bootstrap 5 CSS -->
    <link href="https://cdn.jsdelivr.net/npm/bootstrap@5.3.2/dist/css/bootstrap.min.css" rel="stylesheet">
    <!-- Bootstrap Icons -->
    <link href="https://cdn.jsdelivr.net/npm/bootstrap-icons@1.11.1/font/bootstrap-icons.css" rel="stylesheet">
    <style>
        body { font-family: system-ui, -apple-system, sans-serif; background-color: #f8fafc; }
        .badge-status-available { background-color: #10b981; color: white; }
        .badge-status-occupied { background-color: #ef4444; color: white; }
        .badge-status-unknown { background-color: #f59e0b; color: white; }
    </style>
</head>
<body>
    <!-- Navbar -->
    <nav class="navbar navbar-expand-lg navbar-dark bg-primary shadow-sm">
        <div class="container">
            <a class="navbar-brand fw-bold" href="{% url 'home' %}">
                <i class="bi bi-door-open-fill me-2"></i>Empty Classroom Detector
            </a>
            <button class="navbar-toggler" type="button" data-bs-toggle="collapse" data-bs-target="#navMenu">
                <span class="navbar-toggler-icon"></span>
            </button>
            <div class="collapse navbar-collapse" id="navMenu">
                <ul class="navbar-nav me-auto">
                    <li class="nav-item"><a class="nav-link" href="{% url 'home' %}"><i class="bi bi-search me-1"></i>Search Room</a></li>
                    <li class="nav-item"><a class="nav-link" href="{% url 'dashboard' %}"><i class="bi bi-grid-3x3-gap me-1"></i>All Classrooms</a></li>
                    <li class="nav-item"><a class="nav-link" href="{% url 'admin_panel' %}"><i class="bi bi-shield-lock me-1"></i>Admin Portal</a></li>
                </ul>
                <span class="navbar-text text-white-50 small">
                    <i class="bi bi-database me-1"></i>Django + MySQL
                </span>
            </div>
        </div>
    </nav>

    <!-- Flash Messages -->
    <div class="container mt-3">
        {% if messages %}
            {% for message in messages %}
                <div class="alert alert-{{ message.tags|default:'info' }} alert-dismissible fade show" role="alert">
                    {{ message }}
                    <button type="button" class="btn-close" data-bs-dismiss="alert"></button>
                </div>
            {% endfor %}
        {% endif %}
    </div>

    <!-- Main Content -->
    <main class="py-4">
        {% block content %}{% endblock %}
    </main>

    <!-- Footer -->
    <footer class="bg-white border-top py-4 text-center text-muted small mt-5">
        <div class="container">
            <p class="mb-0">Empty Classroom Detection System &copy; 2026. Built with Python Django, MySQL, and Bootstrap 5.</p>
        </div>
    </footer>

    <!-- Bootstrap 5 JS -->
    <script src="https://cdn.jsdelivr.net/npm/bootstrap@5.3.2/dist/js/bootstrap.bundle.min.js"></script>
</body>
</html>
`
  },
  {
    name: 'templates/home.html',
    path: 'templates/classroom_app/home.html',
    language: 'html',
    description: 'Homepage template with responsive search bar and time selection',
    content: `{% extends 'base.html' %}
{% block title %}Search Classroom - Empty Classroom Detection System{% endblock %}

{% block content %}
<div class="container">
    <div class="row justify-content-center">
        <div class="col-lg-8 text-center mb-4">
            <span class="badge bg-primary-subtle text-primary mb-2 px-3 py-2 rounded-pill fw-medium">
                <i class="bi bi-broadcast me-1"></i>Campus Real-Time Occupancy
            </span>
            <h1 class="display-5 fw-bold text-slate-900">Find an Empty Classroom</h1>
            <p class="lead text-muted">Search any lecture hall, lab, or tutorial room and check if it's Available or Occupied at your selected date and time.</p>
        </div>
    </div>

    <!-- Search Card -->
    <div class="row justify-content-center">
        <div class="col-lg-10">
            <div class="card shadow-lg border-0 rounded-4">
                <div class="card-body p-4 p-md-5">
                    <form action="{% url 'search_classroom' %}" method="GET">
                        <div class="row g-3 align-items-end">
                            <!-- Room Number -->
                            <div class="col-md-4">
                                <label class="form-label fw-bold"><i class="bi bi-door-closed me-1"></i>Classroom Number</label>
                                <input type="text" name="room_number" class="form-control form-control-lg" placeholder="e.g. LH-101, CS-LAB-1" required list="roomList">
                                <datalist id="roomList">
                                    {% for r in all_classrooms %}
                                        <option value="{{ r.room_number }}">{{ r.room_number }} - {{ r.building_name }}</option>
                                    {% endfor %}
                                </datalist>
                            </div>

                            <!-- Date Picker -->
                            <div class="col-md-3">
                                <label class="form-label fw-bold"><i class="bi bi-calendar-event me-1"></i>Date</label>
                                <input type="date" name="date" class="form-control form-control-lg" value="{{ default_date }}" required>
                            </div>

                            <!-- Time Picker -->
                            <div class="col-md-3">
                                <label class="form-label fw-bold"><i class="bi bi-clock me-1"></i>Time</label>
                                <input type="time" name="time" class="form-control form-control-lg" value="{{ default_time }}" required>
                            </div>

                            <!-- Search Button -->
                            <div class="col-md-2">
                                <button type="submit" class="btn btn-primary btn-lg w-100 fw-bold">
                                    <i class="bi bi-search me-1"></i>Check
                                </button>
                            </div>
                        </div>
                    </form>

                    <!-- Quick Suggestions -->
                    <div class="mt-4 pt-3 border-top d-flex flex-wrap align-items-center gap-2">
                        <span class="text-muted small fw-bold">Popular Rooms:</span>
                        {% for r in all_classrooms|slice:":6" %}
                            <a href="{% url 'search_classroom' %}?room_number={{ r.room_number }}&date={{ default_date }}&time={{ default_time }}" 
                               class="btn btn-sm btn-outline-secondary rounded-pill">
                               {{ r.room_number }}
                            </a>
                        {% endfor %}
                    </div>
                </div>
            </div>
        </div>
    </div>
</div>
{% endblock %}
`
  },
  {
    name: 'templates/search_result.html',
    path: 'templates/classroom_app/search_result.html',
    language: 'html',
    description: 'Classroom search result template displaying Available, Occupied, or Unknown with schedule',
    content: `{% extends 'base.html' %}
{% block title %}Availability Result - {{ classroom.room_number|default:'Search' }}{% endblock %}

{% block content %}
<div class="container">
    {% if not classroom %}
        <div class="alert alert-warning text-center p-5 rounded-4 shadow-sm">
            <i class="bi bi-exclamation-triangle display-4 text-warning mb-3"></i>
            <h4>Classroom Not Found</h4>
            <p>No classroom matching "{{ room_query }}" was found in the database. Please verify the room number.</p>
            <a href="{% url 'home' %}" class="btn btn-primary">Back to Search</a>
        </div>
    {% else %}
        <!-- Status Banner -->
        <div class="row justify-content-center mb-4">
            <div class="col-lg-9">
                <div class="card border-0 shadow-sm rounded-4 overflow-hidden">
                    <div class="p-4 p-md-5 {% if result.status == 'AVAILABLE' %}bg-success-subtle text-success-emphasis border-start border-5 border-success{% elif result.status == 'OCCUPIED' %}bg-danger-subtle text-danger-emphasis border-start border-5 border-danger{% else %}bg-warning-subtle text-warning-emphasis border-start border-5 border-warning{% endif %}">
                        <div class="d-flex flex-wrap justify-content-between align-items-center gap-3">
                            <div>
                                <span class="badge {% if result.status == 'AVAILABLE' %}bg-success{% elif result.status == 'OCCUPIED' %}bg-danger{% else %}bg-warning text-dark{% endif %} fs-6 px-3 py-2 rounded-pill">
                                    {{ result.status }}
                                </span>
                                <h1 class="display-6 fw-bold mt-2 mb-1">{{ classroom.room_number }}</h1>
                                <p class="mb-0 text-muted">{{ classroom.building_name }} &bull; Floor {{ classroom.floor }} &bull; Capacity: {{ classroom.capacity }} Seats</p>
                            </div>
                            <div class="text-md-end">
                                <div class="small text-muted">Checked for:</div>
                                <div class="fw-bold fs-5">{{ selected_date }} ({{ selected_day }})</div>
                                <div class="badge bg-dark fs-6">{{ selected_time }}</div>
                            </div>
                        </div>

                        <hr>
                        <p class="fs-5 mb-0 fw-medium">{{ result.reason }}</p>
                    </div>

                    <!-- Occupied Details (if occupied) -->
                    {% if result.status == 'OCCUPIED' and result.active_schedule %}
                        <div class="card-body bg-light border-top p-4">
                            <h5 class="fw-bold text-danger"><i class="bi bi-calendar-check me-2"></i>Current Ongoing Class Details:</h5>
                            <div class="row g-3 mt-1">
                                <div class="col-sm-6 col-md-3">
                                    <div class="text-muted small">Subject</div>
                                    <div class="fw-bold">{{ result.active_schedule.subject }}</div>
                                </div>
                                <div class="col-sm-6 col-md-3">
                                    <div class="text-muted small">Class / Batch</div>
                                    <div class="fw-bold">{{ result.active_schedule.class_name }}</div>
                                </div>
                                <div class="col-sm-6 col-md-3">
                                    <div class="text-muted small">Faculty</div>
                                    <div class="fw-bold">{{ result.active_schedule.faculty_name }}</div>
                                </div>
                                <div class="col-sm-6 col-md-3">
                                    <div class="text-muted small">Time Slot</div>
                                    <div class="fw-bold text-primary">{{ result.active_schedule.start_time|time:"H:i" }} – {{ result.active_schedule.end_time|time:"H:i" }}</div>
                                </div>
                            </div>
                        </div>
                    {% endif %}
                </div>
            </div>
        </div>

        <!-- Full Day Schedule Table -->
        <div class="row justify-content-center">
            <div class="col-lg-9">
                <div class="card border-0 shadow-sm rounded-4">
                    <div class="card-header bg-white py-3 fw-bold">
                        <i class="bi bi-clock-history me-2 text-primary"></i>Full Timetable for {{ classroom.room_number }} on {{ selected_day }}
                    </div>
                    <div class="table-responsive">
                        <table class="table table-hover mb-0 align-middle">
                            <thead class="table-light">
                                <tr>
                                    <th>Time Slot</th>
                                    <th>Subject</th>
                                    <th>Class Name</th>
                                    <th>Faculty</th>
                                    <th>Type</th>
                                </tr>
                            </thead>
                            <tbody>
                                {% for item in result.all_day_schedules %}
                                    <tr {% if result.active_schedule.id == item.id %}class="table-danger fw-bold"{% endif %}>
                                        <td><span class="badge bg-secondary">{{ item.start_time|time:"H:i" }} - {{ item.end_time|time:"H:i" }}</span></td>
                                        <td>{{ item.subject }}</td>
                                        <td>{{ item.class_name }}</td>
                                        <td>{{ item.faculty_name }}</td>
                                        <td><span class="badge bg-light text-dark border">{{ item.session_type }}</span></td>
                                    </tr>
                                {% empty %}
                                    <tr>
                                        <td colspan="5" class="text-center py-4 text-muted">
                                            No scheduled classes on {{ selected_day }}. The room is free all day!
                                        </td>
                                    </tr>
                                {% endfor %}
                            </tbody>
                        </table>
                    </div>
                </div>
            </div>
        </div>
    {% endif %}
</div>
{% endblock %}
`
  },
  {
    name: 'manage.py',
    path: 'manage.py',
    language: 'python',
    description: 'Django management script to run server and migrations',
    content: `#!/usr/bin/env python
import os
import sys

def main():
    """Run administrative tasks."""
    os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'empty_classroom_system.settings')
    try:
        from django.core.management import execute_from_command_line
    except ImportError as exc:
        raise ImportError(
            "Couldn't import Django. Are you sure it's installed and "
            "available on your PYTHONPATH environment variable? Did you "
            "forget to activate a virtual environment?"
        ) from exc
    execute_from_command_line(sys.argv)

if __name__ == '__main__':
    main()
`
  },
  {
    name: 'templates/edit_classroom.html',
    path: 'templates/classroom_app/edit_classroom.html',
    language: 'html',
    description: 'Admin edit classroom form template with Bootstrap 5 inputs',
    content: `{% extends 'base.html' %}
{% block title %}Edit Classroom {{ classroom.room_number }}{% endblock %}

{% block content %}
<div class="container py-4">
    <div class="row justify-content-center">
        <div class="col-lg-7">
            <div class="card border-0 shadow-sm rounded-4">
                <div class="card-header bg-white py-3 border-bottom d-flex justify-content-between align-items-center">
                    <h5 class="fw-bold mb-0 text-primary">
                        <i class="bi bi-pencil-square me-2"></i>Edit Classroom: {{ classroom.room_number }}
                    </h5>
                    <a href="{% url 'admin_panel' %}" class="btn btn-sm btn-outline-secondary rounded-pill">
                        <i class="bi bi-arrow-left me-1"></i>Back to Admin
                    </a>
                </div>
                <div class="card-body p-4">
                    <form method="POST">
                        {% csrf_token %}
                        <div class="row g-3">
                            <div class="col-md-6">
                                <label class="form-label fw-bold">Room Number *</label>
                                {{ form.room_number }}
                            </div>
                            <div class="col-md-6">
                                <label class="form-label fw-bold">Seating Capacity *</label>
                                {{ form.capacity }}
                            </div>
                            <div class="col-md-6">
                                <label class="form-label fw-bold">Building Name *</label>
                                {{ form.building_name }}
                            </div>
                            <div class="col-md-6">
                                <label class="form-label fw-bold">Floor Number *</label>
                                {{ form.floor }}
                            </div>
                            <div class="col-md-6">
                                <label class="form-label fw-bold">Room Type</label>
                                {{ form.room_type }}
                            </div>
                            <div class="col-md-6">
                                <label class="form-label fw-bold">Condition Status</label>
                                {{ form.condition }}
                            </div>
                            <div class="col-12">
                                <label class="form-label fw-bold">Facilities (Comma Separated)</label>
                                {{ form.facilities }}
                            </div>
                            <div class="col-12">
                                <label class="form-label fw-bold">Department</label>
                                {{ form.department }}
                            </div>
                            <div class="col-12">
                                <label class="form-label fw-bold">Notes / Maintenance Description</label>
                                {{ form.notes }}
                            </div>
                        </div>

                        <div class="d-flex justify-content-end gap-2 mt-4 pt-3 border-top">
                            <a href="{% url 'admin_panel' %}" class="btn btn-light">Cancel</a>
                            <button type="submit" class="btn btn-primary fw-bold">
                                <i class="bi bi-check-lg me-1"></i>Save Classroom Changes
                            </button>
                        </div>
                    </form>
                </div>
            </div>
        </div>
    </div>
</div>
{% endblock %}
`
  },
  {
    name: 'templates/admin_panel.html',
    path: 'templates/classroom_app/admin_panel.html',
    language: 'html',
    description: 'Admin portal template with classroom list, edit buttons, and delete actions',
    content: `{% extends 'base.html' %}
{% block title %}Administrator Control Center{% endblock %}

{% block content %}
<div class="container py-4">
    <div class="d-flex justify-content-between align-items-center mb-4">
        <div>
            <h2 class="fw-bold text-slate-900 mb-1"><i class="bi bi-shield-check text-warning me-2"></i>Admin Control Center</h2>
            <p class="text-muted small mb-0">Manage classrooms, schedule timetables, and prevent scheduling overlaps.</p>
        </div>
    </div>

    <!-- Classrooms Table -->
    <div class="card border-0 shadow-sm rounded-4 mb-4">
        <div class="card-header bg-white py-3 d-flex justify-content-between align-items-center">
            <h5 class="fw-bold mb-0">Classroom Management ({{ classrooms|length }})</h5>
            <button class="btn btn-primary btn-sm rounded-pill" data-bs-toggle="modal" data-bs-target="#addRoomModal">
                <i class="bi bi-plus-lg me-1"></i>Add Classroom
            </button>
        </div>
        <div class="table-responsive">
            <table class="table table-hover align-middle mb-0">
                <thead class="table-light">
                    <tr>
                        <th>Room Number</th>
                        <th>Building</th>
                        <th>Type</th>
                        <th>Capacity</th>
                        <th>Status</th>
                        <th>Actions</th>
                    </tr>
                </thead>
                <tbody>
                    {% for room in classrooms %}
                        <tr>
                            <td class="fw-bold">{{ room.room_number }}</td>
                            <td>{{ room.building_name }} (Floor {{ room.floor }})</td>
                            <td>{{ room.room_type }}</td>
                            <td>{{ room.capacity }} seats</td>
                            <td><span class="badge bg-success-subtle text-success">{{ room.condition }}</span></td>
                            <td>
                                <a href="{% url 'edit_classroom' room.id %}" class="btn btn-sm btn-outline-primary me-1">
                                    <i class="bi bi-pencil me-1"></i>Edit Details
                                </a>
                                <a href="{% url 'delete_classroom' room.id %}" class="btn btn-sm btn-outline-danger" onclick="return confirm('Delete this classroom?');">
                                    <i class="bi bi-trash me-1"></i>Delete
                                </a>
                            </td>
                        </tr>
                    {% endfor %}
                </tbody>
            </table>
        </div>
    </div>
</div>
{% endblock %}
`
  }
];

export const VSCODE_SETUP_GUIDE = `
# How to Run Empty Classroom Detection System in VS Code

### Prerequisites
1. **Python 3.10+** (Download from [python.org](https://python.org))
2. **VS Code** with Python extension installed
3. **MySQL Server** (via MySQL Community Server, XAMPP, or WampServer)

---

### Step 1: Open Terminal in VS Code
Open VS Code, press **\`Ctrl + \`\`** (or **\`Cmd + \`\`** on Mac) to open the integrated terminal.

---

### Step 2: Create MySQL Database
Start your MySQL Server (e.g. click "Start" in XAMPP control panel or run MySQL command line) and run:
\`\`\`sql
CREATE DATABASE empty_classroom_db CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
\`\`\`
*(Optional: You can also import the provided \`database/schema.sql\` file directly into phpMyAdmin or MySQL Workbench).*

---

### Step 3: Create & Activate Virtual Environment
**On Windows (CMD/PowerShell):**
\`\`\`bash
python -m venv venv
venv\\Scripts\\activate
\`\`\`

**On macOS / Linux:**
\`\`\`bash
python3 -m venv venv
source venv/bin/activate
\`\`\`

---

### Step 4: Install Dependencies
\`\`\`bash
pip install -r requirements.txt
\`\`\`
*(Tip: If \`mysqlclient\` gives build errors on Windows, run \`pip install pymysql\` instead, which requires no C compiler).*

---

### Step 5: Configure MySQL in settings.py
Open \`empty_classroom_system/settings.py\` and verify the \`DATABASES\` block:
\`\`\`python
DATABASES = {
    'default': {
        'ENGINE': 'django.db.backends.mysql',
        'NAME': 'empty_classroom_db',
        'USER': 'root',
        'PASSWORD': '',  # Set your MySQL root password here
        'HOST': '127.0.0.1',
        'PORT': '3306',
    }
}
\`\`\`

---

### Step 6: Run Migrations
\`\`\`bash
python manage.py makemigrations
python manage.py migrate
\`\`\`

---

### Step 7: Create Administrator Account
\`\`\`bash
python manage.py createsuperuser
\`\`\`
Follow the prompts to set your admin username, email, and password.

---

### Step 8: Run the Development Server
\`\`\`bash
python manage.py runserver
\`\`\`

Open your browser at:
👉 **\`http://127.0.0.1:8000/\`**

- **Student/Faculty Search**: \`http://127.0.0.1:8000/\`
- **Classroom Dashboard**: \`http://127.0.0.1:8000/dashboard/\`
- **Admin Management Portal**: \`http://127.0.0.1:8000/admin-panel/\`
- **Django Standard Admin**: \`http://127.0.0.1:8000/admin/\`
`;
