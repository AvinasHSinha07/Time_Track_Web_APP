import { useState, useEffect, useMemo, Dispatch, SetStateAction } from 'react';
import { format } from 'date-fns';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Car, MapPin, Briefcase, Coffee, LogOut, Send, History, CheckCircle, 
  User, Mail, Activity, X, Download, Zap, Menu, LayoutDashboard, Sun, Moon 
} from 'lucide-react';
import Swal from 'sweetalert2';
import { TimeLog, SavedDay } from '../types';
import { formatDuration } from '../utils';

interface TrackerViewProps {
  employeeName: string;
  setEmployeeName: (name: string) => void;
  employeeEmail: string;
  setEmployeeEmail: (email: string) => void;
  date: string;
  logs: TimeLog[];
  setLogs: Dispatch<SetStateAction<TimeLog[]>>;
  isSubmitting: boolean;
  submitStatus: 'idle' | 'success' | 'error';
  onSubmit: (stats: any) => void;
  theme: 'light' | 'dark';
  setTheme: (theme: 'light' | 'dark') => void;
  showHistory: boolean;
  setShowHistory: (show: boolean) => void;
  savedDays: SavedDay[];
  setView: (view: 'tracker' | 'admin') => void;
  onLogout: () => void;
  userRole: 'admin' | 'user' | null;
}

export default function TrackerView({
  employeeName,
  setEmployeeName,
  employeeEmail,
  setEmployeeEmail,
  date,
  logs,
  setLogs,
  isSubmitting,
  submitStatus,
  onSubmit,
  theme,
  setTheme,
  showHistory,
  setShowHistory,
  savedDays,
  setView,
  onLogout,
  userRole,
}: TrackerViewProps) {
  const [currentTime, setCurrentTime] = useState(new Date());

  // Live Clock
  useEffect(() => {
    const timer = setInterval(() => {
      setCurrentTime(new Date());
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  // Calculate durations
  const stats = useMemo(() => {
    const sortedLogs = [...logs].sort((a, b) => new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime());
    
    const calculateDuration = (startType: string, endType: string) => {
      let total = 0;
      let startTime: number | null = null;
      let isRunning = false;

      for (const log of sortedLogs) {
        if (log.type === startType) {
          startTime = new Date(log.timestamp).getTime();
          isRunning = true;
        } else if (log.type === endType && startTime !== null) {
          total += new Date(log.timestamp).getTime() - startTime;
          startTime = null;
          isRunning = false;
        }
      }

      if (isRunning && startTime !== null) {
        total += currentTime.getTime() - startTime;
      }

      return { total, isRunning };
    };

    const commute = calculateDuration('Start Commute', 'Arrival at Site');
    const workRaw = calculateDuration('Start Work', 'End Work');
    const breakTime = calculateDuration('Start Break', 'End Break');
    
    const netWorkTotal = Math.max(0, workRaw.total - breakTime.total);

    return {
      commute: commute.total,
      work: netWorkTotal,
      break: breakTime.total,
      isCommuting: commute.isRunning,
      isWorking: workRaw.isRunning,
      isOnBreak: breakTime.isRunning
    };
  }, [logs, currentTime]);

  const addLog = (type: string) => {
    const newLog: TimeLog = {
      id: crypto.randomUUID(),
      type,
      timestamp: new Date().toISOString(),
    };
    setLogs(prev => [...prev, newLog]);
  };

  const smartAction = (action: string) => {
    if (action === 'Start Work') {
      if (stats.isCommuting) addLog('Arrival at Site');
      if (stats.isOnBreak) addLog('End Break');
      if (!stats.isWorking) addLog('Start Work');
    } else if (action === 'End Work') {
      if (stats.isOnBreak) addLog('End Break');
      if (stats.isWorking) addLog('End Work');
    } else if (action === 'Start Break') {
      if (stats.isWorking && !stats.isOnBreak) addLog('Start Break');
    } else if (action === 'End Break') {
      if (stats.isOnBreak) addLog('End Break');
    } else if (action === 'Start Commute') {
      if (stats.isOnBreak) addLog('End Break');
      if (stats.isWorking) addLog('End Work');
      if (!stats.isCommuting) addLog('Start Commute');
    } else if (action === 'Arrival at Site') {
      if (stats.isCommuting) addLog('Arrival at Site');
    }
  };

  const clearDay = () => {
    Swal.fire({
      title: 'Are you sure?',
      text: "You want to clear all logs for today?",
      icon: 'warning',
      showCancelButton: true,
      confirmButtonColor: '#EF4444',
      cancelButtonColor: '#64748B',
      confirmButtonText: 'Yes, clear it!',
      background: '#1E293B',
      color: '#F8FAFC'
    }).then((result) => {
      if (result.isConfirmed) {
        setLogs([]);
        Swal.fire({
          title: 'Cleared!',
          text: 'Your logs have been cleared.',
          icon: 'success',
          confirmButtonColor: '#4F46E5',
          background: '#1E293B',
          color: '#F8FAFC',
          timer: 1500,
          showConfirmButton: false
        });
      }
    });
  };

  const buttons = [
    { 
      label: 'Start Commute', 
      icon: Car, 
      color: 'blue',
      disabled: stats.isCommuting,
      desc: 'Travel'
    },
    { 
      label: 'Arrival at Site', 
      icon: MapPin, 
      color: 'cyan',
      disabled: !stats.isCommuting,
      desc: 'Check-in'
    },
    { 
      label: 'Start Work', 
      icon: Briefcase, 
      color: 'indigo',
      disabled: stats.isWorking && !stats.isOnBreak,
      desc: stats.isOnBreak ? 'Resume Work' : 'Work'
    },
    { 
      label: 'End Work', 
      icon: LogOut, 
      color: 'rose',
      disabled: !stats.isWorking,
      desc: 'Clock Out'
    },
    { 
      label: 'Start Break', 
      icon: Coffee, 
      color: 'amber',
      disabled: !stats.isWorking || stats.isOnBreak,
      desc: 'Pause'
    },
    { 
      label: 'End Break', 
      icon: Zap, 
      color: 'emerald',
      disabled: !stats.isOnBreak,
      desc: 'Resume'
    },
  ];

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-50 font-sans pb-32 selection:bg-indigo-500 selection:text-white transition-colors duration-300">
      
      {/* Background Ambience */}
      <div className="fixed inset-0 z-0 pointer-events-none overflow-hidden">
        <div className="absolute top-[-10%] right-[-10%] w-[500px] h-[500px] bg-indigo-100/60 dark:bg-indigo-900/20 rounded-full blur-[120px] mix-blend-multiply dark:mix-blend-screen" />
        <div className="absolute bottom-[-10%] left-[-10%] w-[500px] h-[500px] bg-blue-100/60 dark:bg-blue-900/20 rounded-full blur-[120px] mix-blend-multiply dark:mix-blend-screen" />
      </div>

      {/* Floating Navbar */}
      <header className="fixed top-4 left-0 right-0 z-50 px-4 pointer-events-none">
        <div className="max-w-2xl mx-auto pointer-events-auto">
          <div className="bg-white/80 dark:bg-slate-900/80 backdrop-blur-xl border border-slate-200/60 dark:border-slate-800/60 rounded-2xl shadow-xl shadow-slate-200/50 dark:shadow-black/20 p-4 flex justify-between items-center ring-1 ring-black/5 dark:ring-white/5">
            <div>
              <h1 className="text-xl font-black text-transparent bg-clip-text bg-gradient-to-r from-indigo-600 to-blue-600 dark:from-indigo-400 dark:to-blue-400 tracking-tighter">zeit-erfassung</h1>
              <div className="flex items-center gap-1.5 mt-0.5">
                {/* <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse shadow-[0_0_8px_rgba(16,185,129,0.5)]" /> */}
                <p className="text-[10px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-widest">time.mediaav.eu</p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <button
                onClick={() => setTheme(theme === 'light' ? 'dark' : 'light')}
                className="p-2.5 bg-slate-50 dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 rounded-xl text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-50 transition-colors border border-slate-200 dark:border-slate-700 backdrop-blur-md active:scale-95"
              >
                {theme === 'light' ? <Moon size={20} /> : <Sun size={20} />}
              </button>
              <button 
                onClick={() => setShowHistory(true)}
                className="p-2.5 bg-slate-50 dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 rounded-xl text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-50 transition-colors border border-slate-200 dark:border-slate-700 backdrop-blur-md active:scale-95"
              >
                <Menu size={20} />
              </button>
              <button 
                onClick={onLogout}
                className="p-2.5 bg-rose-50 dark:bg-rose-900/20 hover:bg-rose-100 dark:hover:bg-rose-900/30 rounded-xl text-rose-500 dark:text-rose-400 hover:text-rose-600 dark:hover:text-rose-300 transition-colors border border-rose-200 dark:border-rose-800 backdrop-blur-md active:scale-95"
                title="Sign Out"
              >
                <LogOut size={20} />
              </button>
            </div>
          </div>
        </div>
      </header>

      <main className="relative z-0 max-w-2xl mx-auto px-4 pt-28 pb-32 space-y-6">

        {/* Identity Inputs */}
        <div className="grid grid-cols-2 gap-3">
          <div className="relative group">
            <div className="absolute inset-y-0 left-3 flex items-center pointer-events-none">
              <User size={14} className="text-slate-400 group-focus-within:text-indigo-600 transition-colors" />
            </div>
            <input
              type="text"
              value={employeeName}
              onChange={(e) => setEmployeeName(e.target.value)}
              placeholder="Full Name"
              className="w-full bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl py-3 pl-9 pr-3 text-sm text-slate-900 dark:text-slate-50 placeholder:text-slate-400 focus:outline-none focus:border-indigo-500 dark:focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/10 transition-all shadow-sm hover:border-slate-300 dark:hover:border-slate-700"
            />
          </div>
          <div className="relative group">
            <div className="absolute inset-y-0 left-3 flex items-center pointer-events-none">
              <Mail size={14} className="text-slate-400 group-focus-within:text-indigo-600 dark:group-focus-within:text-indigo-400 transition-colors" />
            </div>
            <input
              type="email"
              value={employeeEmail}
              onChange={(e) => setEmployeeEmail(e.target.value)}
              placeholder="Email Address"
              className="w-full bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl py-3 pl-9 pr-3 text-sm text-slate-900 dark:text-slate-50 placeholder:text-slate-400 focus:outline-none focus:border-indigo-500 dark:focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/10 transition-all shadow-sm hover:border-slate-300 dark:hover:border-slate-700"
            />
          </div>
        </div>

        {/* Hero Stats - The "Command Center" Display */}
        <div className="grid grid-cols-3 gap-3">
          {[
            { label: 'Work', value: stats.work, active: stats.isWorking, color: 'text-indigo-600 dark:text-indigo-400', bg: 'bg-indigo-50 dark:bg-indigo-900/20', border: 'border-indigo-200 dark:border-indigo-800' },
            { label: 'Break', value: stats.break, active: stats.isOnBreak, color: 'text-amber-600 dark:text-amber-400', bg: 'bg-amber-50 dark:bg-amber-900/20', border: 'border-amber-200 dark:border-amber-800' },
            { label: 'Commute', value: stats.commute, active: stats.isCommuting, color: 'text-blue-600 dark:text-blue-400', bg: 'bg-blue-50 dark:bg-blue-900/20', border: 'border-blue-200 dark:border-blue-800' },
          ].map((item) => (
            <div 
              key={item.label} 
              className={`
                relative overflow-hidden rounded-2xl p-4 flex flex-col items-center justify-center gap-1 border transition-all duration-500
                ${item.active 
                  ? `${item.bg} ${item.border} shadow-lg shadow-${item.color.split('-')[1]}-500/10` 
                  : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700 shadow-sm'
                }
              `}
            >
              {item.active && (
                <motion.div 
                  layoutId="active-glow"
                  className={`absolute inset-0 bg-gradient-to-b from-white/40 to-transparent opacity-50 dark:opacity-20`} 
                />
              )}
              <span className={`text-[10px] font-bold uppercase tracking-widest ${item.active ? item.color : 'text-slate-400 dark:text-slate-500'}`}>
                {item.label}
              </span>
              <span className={`text-lg font-mono font-bold tracking-tight ${item.active ? 'text-slate-900 dark:text-slate-50' : 'text-slate-500 dark:text-slate-400'}`}>
                {formatDuration(item.value)}
              </span>
              {item.active && (
                <div className={`w-1.5 h-1.5 rounded-full mt-1 animate-pulse ${item.color.replace('text-', 'bg-')}`} />
              )}
            </div>
          ))}
        </div>

        {/* Action Grid */}
        <div className="space-y-2">
          <div className="flex items-center justify-between px-1">
            <h3 className="text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-widest">Actions</h3>
            <div className="text-[10px] font-medium text-slate-500 dark:text-slate-400 bg-slate-100 dark:bg-slate-800 px-2 py-1 rounded-md border border-slate-200 dark:border-slate-700 font-mono">
              {format(currentTime, 'MMM d, HH:mm')}
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            {buttons.map((btn) => (
              <motion.button
                key={btn.label}
                whileTap={!btn.disabled ? { scale: 0.98 } : {}}
                onClick={() => !btn.disabled && smartAction(btn.label)}
                disabled={btn.disabled}
                className={`
                  relative p-4 rounded-2xl border text-left transition-all group overflow-hidden
                  ${btn.disabled 
                    ? 'bg-slate-50 dark:bg-slate-800/50 border-slate-100 dark:border-slate-800 text-slate-400 dark:text-slate-600 cursor-not-allowed opacity-60' 
                    : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700 hover:shadow-md text-slate-700 dark:text-slate-300 shadow-sm'
                  }
                `}
              >
                <div className="flex items-center justify-between mb-3">
                  <div className={`
                    p-2 rounded-xl transition-all
                    ${btn.disabled 
                      ? 'bg-slate-100 dark:bg-slate-800 text-slate-400 dark:text-slate-600' 
                      : `bg-slate-50 dark:bg-slate-800 text-${btn.color}-600 dark:text-${btn.color}-400 border border-slate-100 dark:border-slate-700`
                    }
                  `}>
                    <btn.icon size={20} strokeWidth={2} />
                  </div>
                  {!btn.disabled && (
                    <div className={`w-1.5 h-1.5 rounded-full bg-${btn.color}-500 shadow-[0_0_8px_rgba(0,0,0,0.2)] shadow-${btn.color}-500/30`} />
                  )}
                </div>
                <div>
                  <div className="font-bold text-sm text-slate-900 dark:text-slate-50">{btn.label}</div>
                  <div className="text-[10px] text-slate-500 dark:text-slate-400 font-medium mt-0.5 group-hover:text-slate-600 dark:group-hover:text-slate-300 transition-colors">{btn.desc}</div>
                </div>
              </motion.button>
            ))}
          </div>
        </div>

        {/* Recent Activity (Compact Timeline) */}
        <div className="space-y-2 pb-24">
          <div className="flex items-center justify-between px-1">
            <h3 className="text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-widest">Recent Activity</h3>
            {logs.length > 0 && (
              <button 
                onClick={clearDay}
                className="text-[10px] font-bold text-rose-500 hover:text-rose-600 transition-colors"
              >
                Clear
              </button>
            )}
          </div>

          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 overflow-hidden min-h-[100px] shadow-sm">
            {logs.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-8 text-slate-400 dark:text-slate-500 gap-2">
                <Activity size={20} className="opacity-40" />
                <p className="text-xs font-medium">No logs today</p>
              </div>
            ) : (
              <div className="divide-y divide-slate-100 dark:divide-slate-800">
                <AnimatePresence initial={false}>
                  {logs.slice().reverse().map((log) => (
                    <motion.div
                      key={log.id}
                      initial={{ opacity: 0, height: 0 }}
                      animate={{ opacity: 1, height: 'auto' }}
                      exit={{ opacity: 0, height: 0 }}
                      className="flex items-center justify-between p-3 hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors"
                    >
                      <div className="flex items-center gap-3">
                        <div className={`w-2 h-2 rounded-full ${
                          log.type.includes('Start') ? 'bg-indigo-500' : 
                          log.type.includes('End') ? 'bg-slate-400 dark:bg-slate-600' : 'bg-blue-500'
                        }`} />
                        <span className="text-sm font-medium text-slate-700 dark:text-slate-300">{log.type}</span>
                      </div>
                      <span className="text-xs font-mono text-slate-400 dark:text-slate-500">{format(new Date(log.timestamp), 'HH:mm')}</span>
                    </motion.div>
                  ))}
                </AnimatePresence>
              </div>
            )}
          </div>
        </div>

      </main>

      {/* Floating Footer Action Bar */}
      <div className="fixed bottom-6 left-0 right-0 z-50 px-4 pointer-events-none">
        <div className="max-w-2xl mx-auto pointer-events-auto">
          <div className="bg-white/90 dark:bg-slate-900/90 backdrop-blur-xl border border-slate-200/60 dark:border-slate-800/60 rounded-2xl shadow-xl shadow-slate-200/50 dark:shadow-black/20 p-2 flex gap-2 ring-1 ring-black/5 dark:ring-white/5">
            <AnimatePresence>
              {logs.length > 0 && (
                <motion.button
                  initial={{ opacity: 0, scale: 0.9, width: 0 }}
                  animate={{ opacity: 1, scale: 1, width: 'auto' }}
                  exit={{ opacity: 0, scale: 0.9, width: 0 }}
                  whileTap={{ scale: 0.95 }}
                  onClick={async () => {
                    const XLSX = await import('xlsx');
                    const wsData = [
                      ['Employee Name', employeeName],
                      ['Date', date],
                      [],
                      ['Action', 'Time'],
                      ...logs.map((log) => [
                        log.type,
                        format(new Date(log.timestamp), 'HH:mm:ss'),
                      ]),
                    ];
                    const wb = XLSX.utils.book_new();
                    const ws = XLSX.utils.aoa_to_sheet(wsData);
                    XLSX.utils.book_append_sheet(wb, ws, 'Timesheet');
                    XLSX.writeFile(wb, `Timesheet_${employeeName || 'Employee'}_${date}.xlsx`);
                  }}
                  className="p-3.5 bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 rounded-xl hover:bg-slate-200 dark:hover:bg-slate-700 hover:text-slate-900 dark:hover:text-slate-200 transition-all border border-slate-200 dark:border-slate-700 shadow-sm backdrop-blur-md"
                >
                  <Download size={20} />
                </motion.button>
              )}
            </AnimatePresence>
            
            <motion.button
              whileTap={{ scale: 0.98 }}
              onClick={() => onSubmit(stats)}
              disabled={isSubmitting || logs.length === 0}
              className={`flex-1 py-3.5 rounded-xl font-bold text-sm shadow-lg flex items-center justify-center gap-2 transition-all relative overflow-hidden group ${
                submitStatus === 'success' 
                  ? 'bg-emerald-500 text-white shadow-emerald-500/20 ring-1 ring-emerald-400/50'
                  : 'bg-gradient-to-r from-indigo-600 to-blue-600 text-white shadow-indigo-500/25 hover:shadow-indigo-500/40 ring-1 ring-white/20'
              } disabled:opacity-50 disabled:cursor-not-allowed disabled:shadow-none disabled:bg-slate-200 dark:disabled:bg-slate-800 disabled:text-slate-400 dark:disabled:text-slate-600`}
            >
              {/* Button Shine Effect */}
              {!isSubmitting && submitStatus !== 'success' && !logs.length && (
                 <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/20 to-transparent translate-x-[-100%] group-hover:translate-x-[100%] transition-transform duration-1000" />
              )}
              
              {isSubmitting ? (
                <>
                  <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                  <span>Processing...</span>
                </>
              ) : submitStatus === 'success' ? (
                <>
                  <CheckCircle size={18} /> 
                  <span>Report Sent</span>
                </>
              ) : (
                <>
                  <span>Submit Report</span>
                  <Send size={18} />
                </>
              )}
            </motion.button>
          </div>
        </div>
      </div>

      {/* History Sidebar */}
      <AnimatePresence>
        {showHistory && (
          <div className="fixed inset-0 z-50 flex justify-end isolate">
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setShowHistory(false)}
              className="absolute inset-0 bg-slate-900/20 backdrop-blur-sm"
            />
            <motion.div 
              initial={{ x: '100%' }}
              animate={{ x: 0 }}
              exit={{ x: '100%' }}
              transition={{ type: 'spring', damping: 30, stiffness: 300 }}
              className="relative w-full max-w-sm h-full bg-white dark:bg-slate-900 shadow-2xl flex flex-col border-l border-slate-200 dark:border-slate-800"
            >
              <div className="p-6 border-b border-slate-200 dark:border-slate-800 flex justify-between items-center bg-white/90 dark:bg-slate-900/90 backdrop-blur-md sticky top-0 z-10">
                <div>
                  <h2 className="font-bold text-xl text-slate-900 dark:text-slate-50">History</h2>
                  <p className="text-xs text-slate-500 dark:text-slate-400 font-medium mt-0.5">Past submissions</p>
                </div>
                <button 
                  onClick={() => setShowHistory(false)} 
                  className="p-2 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-full text-slate-400 dark:text-slate-500 hover:text-slate-900 dark:hover:text-slate-300 transition-colors"
                >
                  <X size={24} />
                </button>
              </div>
              
              <div className="flex-1 overflow-y-auto p-6 space-y-4">
                {/* Admin Link - Only for Admins */}
                {userRole === 'admin' && (
                  <div className="pb-4 border-b border-slate-200 dark:border-slate-800">
                    <button 
                      onClick={() => {
                        setShowHistory(false);
                        setView('admin');
                      }}
                      className="w-full flex items-center gap-3 p-4 bg-indigo-50 dark:bg-indigo-900/20 hover:bg-indigo-100 dark:hover:bg-indigo-900/30 border border-indigo-200 dark:border-indigo-800 rounded-xl text-indigo-600 dark:text-indigo-400 hover:text-indigo-700 dark:hover:text-indigo-300 transition-colors group"
                    >
                      <LayoutDashboard size={20} className="group-hover:scale-110 transition-transform" />
                      <span className="font-bold text-sm">Open Admin Panel</span>
                    </button>
                  </div>
                )}

                {savedDays.length === 0 ? (
                  <div className="flex flex-col items-center justify-center h-64 text-slate-400 dark:text-slate-500 gap-4">
                    <History size={48} strokeWidth={1.5} />
                    <p className="font-medium">No history available</p>
                  </div>
                ) : (
                  savedDays.map((day, idx) => (
                    <motion.div 
                      key={idx}
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: idx * 0.05 }}
                      className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 shadow-sm hover:shadow-md transition-all hover:border-slate-300 dark:hover:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800/50"
                    >
                      <div className="flex justify-between items-start mb-4">
                        <div>
                          <div className="font-bold text-slate-900 dark:text-slate-50 text-lg">{format(new Date(day.date), 'MMM d')}</div>
                          <div className="text-xs text-slate-500 dark:text-slate-400 font-bold uppercase tracking-wider">{format(new Date(day.date), 'EEEE, yyyy')}</div>
                        </div>
                        <span className={`text-[10px] font-bold px-2.5 py-1 rounded-full uppercase tracking-wider border ${
                          day.submitted 
                            ? 'bg-emerald-50 dark:bg-emerald-900/20 text-emerald-600 dark:text-emerald-400 border-emerald-200 dark:border-emerald-800/30' 
                            : 'bg-amber-50 dark:bg-amber-900/20 text-amber-600 dark:text-amber-400 border-amber-200 dark:border-amber-800/30'
                        }`}>
                          {day.submitted ? 'Sent' : 'Draft'}
                        </span>
                      </div>
                      <div className="flex items-center gap-2 text-xs font-medium text-slate-500 dark:text-slate-400 bg-slate-50 dark:bg-slate-800 p-3 rounded-xl border border-slate-100 dark:border-slate-700">
                        <Activity size={14} />
                        <span>{day.logs.length} activities recorded</span>
                      </div>
                    </motion.div>
                  ))
                )}
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

    </div>
  );
}
