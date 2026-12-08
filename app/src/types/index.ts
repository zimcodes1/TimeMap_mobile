//Session & Timetable

export type SessionStatus =
  | 'scheduled'
  | 'shifted'
  | 'postponed'
  | 'cancelled'
  | 'held'
  | 'not_held';

export interface Venue {
  id: string;
  name: string;
  building?: string;
  capacity?: number;
  facilities?: string[];
}

export interface Lecturer {
  id: string;
  name: string;
  staffId: string;
}

export interface Course {
  id: string;
  code: string;
  title: string;
  department?: string;
  level?: string;
}

export interface Session {
  id: string;
  course: Course;
  venue: Venue;
  lecturers: Lecturer[];
  date: string;           // YYYY-MM-DD
  startTime: string;      // HH:MM
  endTime: string;        // HH:MM
  status: SessionStatus;
  reportWindowOpen: boolean;
  reportWindowExpiresAt?: string; // ISO datetime
  reportId?: string;              // if a report already exists for this session
  timetableEntryId?: string;

  // Exam schedule fields
  isExam?: boolean;
  examType?: 'written' | 'cbt' | 'lab_practical';
  durationMinutes?: number;
  venuesList?: {
    venueId?: string | number;
    venueName: string;
    students?: number;
    capacity?: number;
    turns?: number;
  }[];
  candidatesCount?: number;
}

// Academic Sessions & Semesters

export interface Semester {
  id: string;
  sessionId: string;
  sessionLabel?: string;
  schoolId?: string;
  schoolName?: string;
  name: string;
  displayName: string;
  startDate: string;
  endDate: string;
  durationType?: string;
  durationValue?: number;
  lectureStartDate?: string;
  lectureEndDate?: string;
  examStartDate?: string;
  examEndDate?: string;
  isActive: boolean;
  createdByName?: string;
  createdAt?: string;
}

export interface AcademicSession {
  id: string;
  schoolId: string;
  schoolName?: string;
  schoolCode?: string;
  label: string;
  startDate: string;
  endDate: string;
  maxSemesters?: number;
  isCurrent: boolean;
  semesters?: Semester[];
  createdAt?: string;
}

//Reports

export type ReportStatus = 'pending' | 'responded' | 'disputed';

export interface Report {
  id: string;
  session: Session;
  submittedBy: string;        // class rep display name
  held: boolean;
  reason: string;
  reportedAt: string;         // ISO datetime
  lecturerResponse?: string;
  respondedAt?: string;       // ISO datetime
  status: ReportStatus;
}

//Notifications

export type NotificationType =
  | 'schedule_change'
  | 'session_shifted'
  | 'session_cancelled'
  | 'session_postponed'
  | 'timetable_published'
  | 'lecture_reminder'
  | 'exam_published'
  | 'exam_rescheduled'
  | 'exam_cancelled'
  | 'exam_invigilator_assigned'
  | 'exam_reminder'
  | 'event_scheduled'
  | 'event_cancelled'
  | 'event_postponed'
  | 'reporting_window_open'
  | 'window_reminder'
  | 'session_unreported'
  | 'report_submitted'
  | 'report_responded'
  | 'discrepancy_submitted'
  | 'discrepancy_approved'
  | 'discrepancy_rejected'
  | 'general'
  | (string & {});

export interface Notification {
  id: string;
  type: NotificationType;
  title: string;
  body: string;
  isRead: boolean;
  createdAt: string;          // ISO datetime
  relatedModel?: 'LectureSession' | 'ClassRepReport' | 'DiscrepancyRequest' | 'ExamSitting' | 'TimetableEntry' | 'ExamOptimizerRun' | 'TimetableGenerationRun';
  relatedId?: string;
}

//User / Profile

export type UserRole = 'student' | 'class_rep' | 'lecturer' | 'admin';

export interface UserProfile {
  id: string;
  fullName: string;
  matricNumber?: string;
  staffId?: string;
  email: string;
  role: UserRole;
  isClassRep: boolean;
  isExamOfficer?: boolean;
  isDualRoleAdmin?: boolean;
  department: string;
  program?: string;
  level?: string;             // e.g. "300L" — students only
  requiresPasswordReset: boolean;
  pushEnabled: boolean;
}

// ─── Analytics Types ──────────────────────────────────────────────────────────

export interface AnalyticsSummary {
  totalSessions: number;
  heldCount: number;
  notHeldCount: number;
  cancelledCount: number;
  holdRatePercentage: number;
}

export interface CourseAnalyticsBreakdown {
  courseId: string;
  courseCode: string;
  courseTitle: string;
  totalSessions: number;
  heldCount: number;
  notHeldCount: number;
  cancelledCount: number;
  holdRatePercentage: number;
}

export interface AnalyticsData {
  summary: AnalyticsSummary;
  courseBreakdown: CourseAnalyticsBreakdown[];
  queryRange?: {
    startDate?: string;
    endDate?: string;
    filteredCourse?: string;
  };
  userInfo?: {
    fullName: string;
    department?: string;
  };
}
