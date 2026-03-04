export interface TimeLog {
  id: string;
  type: string;
  timestamp: string;
}

export interface SavedDay {
  date: string;
  logs: TimeLog[];
  submitted: boolean;
}

export interface AdminStat {
  employee_name: string;
  employee_email: string;
  month: string;
  days_worked: number;
  total_work_ms: number;
  total_break_ms: number;
  total_commute_ms: number;
}

export interface AdminEntry {
  id: string | number;
  employee_name: string;
  employee_email: string;
  date: string;
  logs: string; // JSON string
  total_work_ms: number;
  total_break_ms: number;
  total_commute_ms: number;
  created_at: string;
}

export interface UserProfile {
  uid: string;
  name: string;
  email: string;
  role?: 'admin' | 'user';
  department?: string;
  createdAt?: string;
}
