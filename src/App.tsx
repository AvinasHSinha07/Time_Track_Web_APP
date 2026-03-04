import { useState, useEffect, useRef, Suspense, lazy } from 'react';
import { format } from 'date-fns';
import Swal from 'sweetalert2';
import { onAuthStateChanged, signOut, User } from 'firebase/auth';
import { auth } from './firebase';
import { 
  updateUserProfile, 
  getUserProfile, 
  syncLogs, 
  fetchLogs, 
  syncSavedDays, 
  fetchSavedDays,
  submitTimesheet
} from './services/firestore';
import TrackerView from './components/TrackerView';
import Login from './components/Login';
import { TimeLog, SavedDay } from './types';
import { formatDuration } from './utils';

// Lazy load AdminView
const AdminView = lazy(() => import('./components/AdminView'));

export default function App() {
  // --- State ---
  const [user, setUser] = useState<User | null>(null);
  const [userRole, setUserRole] = useState<'admin' | 'user' | null>(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [view, setView] = useState<'tracker' | 'admin'>('tracker');
  const [employeeName, setEmployeeName] = useState('');
  const [employeeEmail, setEmployeeEmail] = useState('');
  const [date, setDate] = useState(format(new Date(), 'yyyy-MM-dd'));
  const [logs, setLogs] = useState<TimeLog[]>([]);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitStatus, setSubmitStatus] = useState<'idle' | 'success' | 'error'>('idle');
  const [showHistory, setShowHistory] = useState(false);
  const [savedDays, setSavedDays] = useState<SavedDay[]>([]);

  // Prevent sync effects from writing empty data before the initial Firestore load completes
  const isDataLoaded = useRef(false);

  // Theme State
  const [theme, setTheme] = useState<'light' | 'dark'>(() => {
    if (typeof window !== 'undefined') {
      return localStorage.getItem('theme') === 'dark' || 
        (!localStorage.getItem('theme') && window.matchMedia('(prefers-color-scheme: dark)').matches)
        ? 'dark' : 'light';
    }
    return 'light';
  });

  // --- Effects ---

  // Auth Listener
  useEffect(() => {
    if (!auth) {
      setAuthLoading(false);
      return;
    }
    const unsubscribe = onAuthStateChanged(auth!, async (currentUser) => {
      setAuthLoading(true);
      setUser(currentUser);
      if (currentUser) {
        // Load Profile from Firestore
        const profile = await getUserProfile(currentUser.uid);
        if (profile) {
          setEmployeeName(profile.name);
          setEmployeeEmail(profile.email);
          const role = profile.role as 'admin' | 'user' || 'user';
          setUserRole(role);
          if (role === 'admin') {
            setView('admin');
          } else {
            setView('tracker');
          }
        } else if (currentUser.email) {
          setEmployeeEmail(currentUser.email);
          if (currentUser.displayName) {
            setEmployeeName(currentUser.displayName);
          }
          // Default new users to 'user' role
          // For testing purposes, you might want to manually set the first user to 'admin' in Firestore
          setUserRole('user');
          updateUserProfile(currentUser.uid, currentUser.displayName || '', currentUser.email, 'user');
        }
      } else {
        setUserRole(null);
        setView('tracker');
      }
      setAuthLoading(false);
    });
    return () => unsubscribe();
  }, []);

  // Theme Effect
  useEffect(() => {
    const root = window.document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    localStorage.setItem('theme', theme);
  }, [theme]);

  // Load Data from Firestore
  useEffect(() => {
    if (!user) {
      isDataLoaded.current = false;
      return;
    }

    // Block sync effects until load finishes so they don't overwrite Firestore with empty state
    isDataLoaded.current = false;

    const loadData = async () => {
      // Load Logs for current date
      const fetchedLogs = await fetchLogs(user.uid, date);
      setLogs(fetchedLogs);

      // Load Saved Days
      const fetchedSavedDays = await fetchSavedDays(user.uid);
      setSavedDays(fetchedSavedDays);

      // Allow sync effects to run now that real data is in state
      isDataLoaded.current = true;
    };

    loadData();
  }, [date, user]);

  // Save Profile to Firestore
  useEffect(() => {
    if (!user || !employeeName || !employeeEmail) return;
    const timeoutId = setTimeout(() => {
      updateUserProfile(user.uid, employeeName, employeeEmail);
    }, 1000); // Debounce
    return () => clearTimeout(timeoutId);
  }, [employeeName, employeeEmail, user]);

  // Save Logs to Firestore (only after initial load to prevent overwriting with empty state)
  useEffect(() => {
    if (!user || !isDataLoaded.current) return;
    syncLogs(user.uid, date, logs);
  }, [logs, date, user]);

  // Save SavedDays to Firestore (only after initial load to prevent overwriting with empty state)
  useEffect(() => {
    if (!user || !isDataLoaded.current) return;
    syncSavedDays(user.uid, savedDays);
  }, [savedDays, user]);

  const handleLogout = async () => {
    if (!auth) return;
    // Disable sync effects immediately so clearing local state doesn't wipe Firestore
    isDataLoaded.current = false;
    try {
      await signOut(auth!);
      setLogs([]);
      setSavedDays([]);
      setEmployeeName('');
      setEmployeeEmail('');
    } catch (error) {
      console.error('Logout error', error);
    }
  };

  const handleSubmit = async (stats: any) => {
    if (!employeeName || !employeeEmail) {
      Swal.fire({
        icon: 'warning',
        title: 'Missing Information',
        text: 'Please enter your name and email before submitting.',
        confirmButtonColor: '#4F46E5',
        background: '#1E293B',
        color: '#F8FAFC'
      });
      return;
    }

    if (logs.length === 0) {
      Swal.fire({
        icon: 'info',
        title: 'No Logs',
        text: 'No logs to submit.',
        confirmButtonColor: '#4F46E5',
        background: '#1E293B',
        color: '#F8FAFC'
      });
      return;
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(employeeEmail)) {
      Swal.fire({
        icon: 'error',
        title: 'Invalid Email',
        text: 'Please enter a valid email address.',
        confirmButtonColor: '#4F46E5',
        background: '#1E293B',
        color: '#F8FAFC'
      });
      return;
    }

    setIsSubmitting(true);
    setSubmitStatus('idle');

    try {
      // 1. Generate Excel File
      const XLSX = await import('xlsx');
      const wsData = [
        ['Timesheet Report'],
        ['Employee Name', employeeName],
        ['Employee Email', employeeEmail],
        ['Date', date],
        ['Generated At', new Date().toLocaleString()],
        [],
        ['Summary'],
        ['Total Work Time', formatDuration(stats.work)],
        ['Total Break Time', formatDuration(stats.break)],
        ['Total Commute Time', formatDuration(stats.commute)],
        [],
        ['Detailed Logs'],
        ['Action', 'Time', 'Timestamp'],
        ...logs.map((log) => [
          log.type,
          format(new Date(log.timestamp), 'HH:mm:ss'),
          log.timestamp
        ]),
      ];
      const wb = XLSX.utils.book_new();
      const ws = XLSX.utils.aoa_to_sheet(wsData);
      
      const wscols = [{wch:20}, {wch:20}, {wch:30}];
      ws['!cols'] = wscols;

      XLSX.utils.book_append_sheet(wb, ws, 'Timesheet');
      const excelBase64 = XLSX.write(wb, { bookType: 'xlsx', type: 'base64' });
      const dataUri = `data:application/vnd.openxmlformats-officedocument.spreadsheetml.sheet;base64,${excelBase64}`;

      // 2. Save to Firestore (instead of API)
      await submitTimesheet({
        employee_name: employeeName,
        employee_email: employeeEmail,
        date: date,
        logs: JSON.stringify(logs),
        total_work_ms: stats.work,
        total_break_ms: stats.break,
        total_commute_ms: stats.commute,
        created_at: new Date().toISOString()
      });

      // 3. Send Email via Backend API
      try {
        const emailResponse = await fetch('/api/send-email', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            employeeName,
            employeeEmail,
            date,
            fileData: dataUri,
            fileName: `timesheet_${employeeName.replace(/\s+/g, '_')}_${date}.xlsx`
          }),
        });
        
        const emailResult = await emailResponse.json();
        if (!emailResult.success) {
          console.warn('Email sending failed:', emailResult.message);
          // We don't block the success flow, but we could show a warning toast
        }
      } catch (emailError) {
        console.error('Failed to call email API:', emailError);
      }

      // Simulate success since we are not waiting for a backend response in the same way
      setSubmitStatus('success');
      const newSavedDay: SavedDay = { date, logs, submitted: true };
      const updatedDays = [newSavedDay, ...savedDays.filter(d => d.date !== date)];
      setSavedDays(updatedDays);
      setLogs([]);
      
      // Clear inputs as requested
      setEmployeeName('');
      setEmployeeEmail('');
      localStorage.removeItem('employeeName');
      localStorage.removeItem('employeeEmail');
      
      Swal.fire({
        icon: 'success',
        title: 'Submitted!',
        text: 'Timesheet submitted successfully!',
        confirmButtonColor: '#10B981',
        background: '#1E293B',
        color: '#F8FAFC',
        timer: 3000,
        timerProgressBar: true
      });
    } catch (error: any) {
      console.error('Submission error:', error);
      setSubmitStatus('error');
      Swal.fire({
        icon: 'error',
        title: 'Submission Failed',
        text: error.message || 'Failed to submit timesheet. Please try again.',
        confirmButtonColor: '#EF4444',
        background: '#1E293B',
        color: '#F8FAFC'
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  if (authLoading) {
    return (
      <div className="min-h-screen bg-slate-50 dark:bg-slate-950 flex items-center justify-center">
        <div className="w-8 h-8 border-2 border-indigo-600 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  if (!user) {
    return <Login onLogin={(user) => setUser(user)} />;
  }

  return (
    <>
      {view === 'tracker' ? (
        <TrackerView
          employeeName={employeeName}
          setEmployeeName={setEmployeeName}
          employeeEmail={employeeEmail}
          setEmployeeEmail={setEmployeeEmail}
          date={date}
          logs={logs}
          setLogs={setLogs}
          isSubmitting={isSubmitting}
          submitStatus={submitStatus}
          onSubmit={handleSubmit}
          theme={theme}
          setTheme={setTheme}
          showHistory={showHistory}
          setShowHistory={setShowHistory}
          savedDays={savedDays}
          setView={setView}
          onLogout={handleLogout}
          userRole={userRole}
        />
      ) : (
        <Suspense fallback={
          <div className="min-h-screen bg-slate-50 dark:bg-slate-950 flex items-center justify-center">
            <div className="w-8 h-8 border-2 border-indigo-600 border-t-transparent rounded-full animate-spin" />
          </div>
        }>
          <AdminView
            theme={theme}
            setTheme={setTheme}
            setView={setView}
            onLogout={handleLogout}
            userRole={userRole}
          />
        </Suspense>
      )}
    </>
  );
}
