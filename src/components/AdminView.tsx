import { useState, useEffect } from 'react';
import { ChevronLeft, Download, Moon, Sun, CheckCircle, LogOut, Users, RefreshCw } from 'lucide-react';
import { format } from 'date-fns';
import { AdminStat, AdminEntry, UserProfile } from '../types';
import { formatDuration } from '../utils';
import { fetchAdminStats, fetchAllTimesheets, fetchAllUsers } from '../services/firestore';

interface AdminViewProps {
  theme: 'light' | 'dark';
  setTheme: (theme: 'light' | 'dark') => void;
  setView: (view: 'tracker' | 'admin') => void;
  onLogout: () => void;
  userRole: 'admin' | 'user' | null;
}

export default function AdminView({
  theme,
  setTheme,
  setView,
  onLogout,
  userRole,
}: AdminViewProps) {
  const [adminStats, setAdminStats] = useState<AdminStat[]>([]);
  const [adminEntries, setAdminEntries] = useState<AdminEntry[]>([]);
  const [users, setUsers] = useState<UserProfile[]>([]);
  const [isLoadingAdmin, setIsLoadingAdmin] = useState(false);
  const [adminTab, setAdminTab] = useState<'overview' | 'entries' | 'users' | 'employee-detail'>('overview');
  const [selectedEmployee, setSelectedEmployee] = useState<string | null>(null);

  useEffect(() => {
    fetchAdminData();
  }, []);

  const fetchAdminData = async () => {
    setIsLoadingAdmin(true);
    try {
      const [stats, entries, usersList] = await Promise.all([
        fetchAdminStats(),
        fetchAllTimesheets(),
        fetchAllUsers()
      ]);
      setAdminStats(stats);
      setAdminEntries(entries);
      setUsers(usersList);
    } catch (error) {
      console.error('Failed to load admin data', error);
    } finally {
      setIsLoadingAdmin(false);
    }
  };

  const exportAdminData = async () => {
    const XLSX = await import('xlsx');
    const wsData = [
      ['ID', 'Employee Name', 'Email', 'Date', 'Work Duration', 'Break Duration', 'Commute Duration', 'Created At'],
      ...adminEntries.map(entry => [
        entry.id,
        entry.employee_name,
        entry.employee_email,
        entry.date,
        formatDuration(entry.total_work_ms),
        formatDuration(entry.total_break_ms || 0),
        formatDuration(entry.total_commute_ms || 0),
        new Date(entry.created_at).toLocaleString()
      ])
    ];
    const wb = XLSX.utils.book_new();
    const ws = XLSX.utils.aoa_to_sheet(wsData);
    XLSX.utils.book_append_sheet(wb, ws, 'All Entries');
    XLSX.writeFile(wb, `Admin_Export_${format(new Date(), 'yyyy-MM-dd')}.xlsx`);
  };

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-50 font-sans selection:bg-indigo-500 selection:text-white transition-colors duration-300">
      <header className="bg-white/80 dark:bg-slate-900/80 backdrop-blur-xl border-b border-slate-200 dark:border-slate-800 sticky top-0 z-20 transition-colors duration-300">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 py-4 flex justify-between items-center">
          <div className="flex items-center gap-2 sm:gap-3">
            {userRole !== 'admin' && (
              <button onClick={() => setView('tracker')} className="p-2 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg transition-colors text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-50">
                <ChevronLeft size={20} />
              </button>
            )}
            <h1 className="text-lg font-bold text-slate-900 dark:text-slate-50 hidden sm:block">Admin Dashboard</h1>
            <h1 className="text-lg font-bold text-slate-900 dark:text-slate-50 sm:hidden">Admin</h1>
          </div>
          <div className="flex items-center gap-2 sm:gap-3">
            <button
              onClick={() => setTheme(theme === 'light' ? 'dark' : 'light')}
              className="p-2 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg transition-colors text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-50"
            >
              {theme === 'light' ? <Moon size={20} /> : <Sun size={20} />}
            </button>
            <button
              onClick={fetchAdminData}
              disabled={isLoadingAdmin}
              title="Refresh data"
              className="p-2 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg transition-colors text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-50 disabled:opacity-40"
            >
              <RefreshCw size={20} className={isLoadingAdmin ? 'animate-spin' : ''} />
            </button>
            <button 
              onClick={exportAdminData}
              className="flex items-center gap-2 bg-indigo-600 hover:bg-indigo-700 text-white px-3 sm:px-4 py-2 rounded-lg text-sm font-medium transition-colors shadow-lg shadow-indigo-500/20"
            >
              <Download size={16} />
              <span className="hidden sm:inline">Export All</span>
            </button>
            <button 
              onClick={onLogout}
              className="p-2 hover:bg-rose-50 dark:hover:bg-rose-900/20 rounded-lg transition-colors text-rose-500 dark:text-rose-400 hover:text-rose-600 dark:hover:text-rose-300"
              title="Sign Out"
            >
              <LogOut size={20} />
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-5xl mx-auto px-4 sm:px-6 py-6 sm:py-8 space-y-6 sm:space-y-8">
        {/* Tabs */}
        {adminTab !== 'employee-detail' && (
          <div className="flex gap-4 border-b border-slate-200 dark:border-slate-800 overflow-x-auto pb-1 scrollbar-hide">
            <button 
              onClick={() => setAdminTab('overview')}
              className={`pb-3 text-sm font-medium transition-colors relative whitespace-nowrap ${adminTab === 'overview' ? 'text-slate-900 dark:text-slate-50' : 'text-slate-500 dark:text-slate-400 hover:text-slate-700 dark:hover:text-slate-300'}`}
            >
              Monthly Overview
              {adminTab === 'overview' && <div className="absolute bottom-0 left-0 right-0 h-0.5 bg-indigo-600" />}
            </button>
            <button 
              onClick={() => setAdminTab('entries')}
              className={`pb-3 text-sm font-medium transition-colors relative whitespace-nowrap ${adminTab === 'entries' ? 'text-slate-900 dark:text-slate-50' : 'text-slate-500 dark:text-slate-400 hover:text-slate-700 dark:hover:text-slate-300'}`}
            >
              All History
              {adminTab === 'entries' && <div className="absolute bottom-0 left-0 right-0 h-0.5 bg-indigo-600" />}
            </button>
            <button 
              onClick={() => setAdminTab('users')}
              className={`pb-3 text-sm font-medium transition-colors relative whitespace-nowrap ${adminTab === 'users' ? 'text-slate-900 dark:text-slate-50' : 'text-slate-500 dark:text-slate-400 hover:text-slate-700 dark:hover:text-slate-300'}`}
            >
              Users
              {adminTab === 'users' && <div className="absolute bottom-0 left-0 right-0 h-0.5 bg-indigo-600" />}
            </button>
          </div>
        )}

        {isLoadingAdmin ? (
          <div className="flex justify-center py-20">
            <div className="w-8 h-8 border-2 border-indigo-600 border-t-transparent rounded-full animate-spin" />
          </div>
        ) : adminTab === 'overview' ? (
          <div className="grid gap-6">
            {adminStats.map((stat, i) => (
              <div 
                key={i} 
                onClick={() => {
                  setSelectedEmployee(stat.employee_email);
                  setAdminTab('employee-detail');
                }}
                className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 sm:p-6 hover:border-indigo-300 dark:hover:border-indigo-700 hover:shadow-md hover:shadow-indigo-500/5 transition-all cursor-pointer group"
              >
                <div className="flex flex-col sm:flex-row justify-between items-start mb-6 gap-2 sm:gap-0">
                  <div>
                    <h3 className="text-lg font-bold text-slate-900 dark:text-slate-50 group-hover:text-indigo-600 dark:group-hover:text-indigo-400 transition-colors">{stat.employee_name}</h3>
                    <p className="text-sm text-slate-500 dark:text-slate-400">{stat.employee_email}</p>
                  </div>
                  <div className="flex items-center gap-3 w-full sm:w-auto justify-between sm:justify-end">
                    <div className="bg-slate-50 dark:bg-slate-800 px-3 py-1 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-mono text-slate-600 dark:text-slate-300">
                      {stat.month}
                    </div>
                    <ChevronLeft className="rotate-180 text-slate-300 dark:text-slate-600 group-hover:text-indigo-500 dark:group-hover:text-indigo-400 transition-colors" size={20} />
                  </div>
                </div>
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                  <div className="bg-slate-50 dark:bg-slate-800 p-4 rounded-xl border border-slate-200 dark:border-slate-700 group-hover:bg-indigo-50/30 dark:group-hover:bg-indigo-900/20 group-hover:border-indigo-100 dark:group-hover:border-indigo-800 transition-colors">
                    <div className="text-xs text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-1">Days Worked</div>
                    <div className="text-2xl font-bold text-slate-900 dark:text-slate-50">{stat.days_worked}</div>
                  </div>
                  <div className="bg-slate-50 dark:bg-slate-800 p-4 rounded-xl border border-slate-200 dark:border-slate-700 group-hover:bg-indigo-50/30 dark:group-hover:bg-indigo-900/20 group-hover:border-indigo-100 dark:group-hover:border-indigo-800 transition-colors">
                    <div className="text-xs text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-1">Total Work</div>
                    <div className="text-xl font-mono text-indigo-600 dark:text-indigo-400">{formatDuration(stat.total_work_ms).split(':')[0]}h {formatDuration(stat.total_work_ms).split(':')[1]}m</div>
                  </div>
                  <div className="bg-slate-50 dark:bg-slate-800 p-4 rounded-xl border border-slate-200 dark:border-slate-700 group-hover:bg-indigo-50/30 dark:group-hover:bg-indigo-900/20 group-hover:border-indigo-100 dark:group-hover:border-indigo-800 transition-colors">
                    <div className="text-xs text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-1">Total Break</div>
                    <div className="text-xl font-mono text-amber-600 dark:text-amber-400">{formatDuration(stat.total_break_ms).split(':')[0]}h {formatDuration(stat.total_break_ms).split(':')[1]}m</div>
                  </div>
                  <div className="bg-slate-50 dark:bg-slate-800 p-4 rounded-xl border border-slate-200 dark:border-slate-700 group-hover:bg-indigo-50/30 dark:group-hover:bg-indigo-900/20 group-hover:border-indigo-100 dark:group-hover:border-indigo-800 transition-colors">
                    <div className="text-xs text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-1">Total Commute</div>
                    <div className="text-xl font-mono text-blue-600 dark:text-blue-400">{formatDuration(stat.total_commute_ms).split(':')[0]}h {formatDuration(stat.total_commute_ms).split(':')[1]}m</div>
                  </div>
                </div>
              </div>
            ))}
            {adminStats.length === 0 && (
              <div className="text-center py-20 text-slate-500 dark:text-slate-400">No stats available yet.</div>
            )}
          </div>
        ) : adminTab === 'employee-detail' ? (
          <div className="space-y-6">
            <button 
              onClick={() => {
                setAdminTab('overview');
                setSelectedEmployee(null);
              }}
              className="flex items-center gap-2 text-sm font-medium text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-50 transition-colors"
            >
              <ChevronLeft size={16} />
              Back to Overview
            </button>

            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 sm:p-6 shadow-sm">
              <div className="flex items-center gap-4 mb-6">
                <div className="w-12 h-12 bg-indigo-100 dark:bg-indigo-900/30 rounded-full flex items-center justify-center text-indigo-600 dark:text-indigo-400 font-bold text-xl">
                  {adminStats.find(s => s.employee_email === selectedEmployee)?.employee_name.charAt(0)}
                </div>
                <div>
                  <h2 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-slate-50">
                    {adminStats.find(s => s.employee_email === selectedEmployee)?.employee_name}
                  </h2>
                  <p className="text-sm sm:text-base text-slate-500 dark:text-slate-400">{selectedEmployee}</p>
                </div>
              </div>

              <h3 className="text-sm font-bold text-slate-900 dark:text-slate-50 uppercase tracking-wider mb-4">Detailed History</h3>
              
              <div className="overflow-hidden rounded-xl border border-slate-200 dark:border-slate-800">
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-sm">
                    <thead className="bg-slate-50 dark:bg-slate-800 text-slate-500 dark:text-slate-400 border-b border-slate-200 dark:border-slate-700">
                      <tr>
                        <th className="px-4 sm:px-6 py-4 font-medium whitespace-nowrap">Date</th>
                        <th className="px-4 sm:px-6 py-4 font-medium whitespace-nowrap">Work Duration</th>
                        <th className="px-4 sm:px-6 py-4 font-medium text-right whitespace-nowrap">Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200 dark:divide-slate-800 bg-white dark:bg-slate-900">
                      {adminEntries
                        .filter(e => e.employee_email === selectedEmployee)
                        .map((entry) => (
                        <tr key={entry.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors">
                          <td className="px-4 sm:px-6 py-4 text-slate-700 dark:text-slate-300 font-medium whitespace-nowrap">{entry.date}</td>
                          <td className="px-4 sm:px-6 py-4 font-mono text-slate-700 dark:text-slate-300 whitespace-nowrap">
                            {formatDuration(entry.total_work_ms)}
                          </td>
                          <td className="px-4 sm:px-6 py-4 text-right whitespace-nowrap">
                            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium bg-emerald-50 dark:bg-emerald-900/20 text-emerald-600 dark:text-emerald-400 border border-emerald-100 dark:border-emerald-800/30">
                              <CheckCircle size={12} />
                              Submitted
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                {adminEntries.filter(e => e.employee_email === selectedEmployee).length === 0 && (
                  <div className="text-center py-12 text-slate-500 dark:text-slate-400">No entries found for this employee.</div>
                )}
              </div>
            </div>
          </div>
        ) : adminTab === 'users' ? (
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl overflow-hidden shadow-sm">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="bg-slate-50 dark:bg-slate-800 text-slate-500 dark:text-slate-400 border-b border-slate-200 dark:border-slate-700">
                  <tr>
                    <th className="px-4 sm:px-6 py-4 font-medium whitespace-nowrap">Name</th>
                    <th className="px-4 sm:px-6 py-4 font-medium whitespace-nowrap">Email</th>
                    <th className="px-4 sm:px-6 py-4 font-medium whitespace-nowrap">Role</th>
                    <th className="px-4 sm:px-6 py-4 font-medium whitespace-nowrap">Department</th>
                    <th className="px-4 sm:px-6 py-4 font-medium text-right whitespace-nowrap">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                  {users.map((user) => (
                    <tr key={user.uid} className="hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors">
                      <td className="px-4 sm:px-6 py-4 whitespace-nowrap">
                        <div className="flex items-center gap-3">
                          <div className="w-8 h-8 rounded-full bg-indigo-100 dark:bg-indigo-900/30 flex items-center justify-center text-indigo-600 dark:text-indigo-400 font-bold text-xs">
                            {user.name?.charAt(0) || '?'}
                          </div>
                          <span className="text-slate-900 dark:text-slate-50 font-medium">{user.name || 'Unknown'}</span>
                        </div>
                      </td>
                      <td className="px-4 sm:px-6 py-4 text-slate-500 dark:text-slate-400 whitespace-nowrap">{user.email}</td>
                      <td className="px-4 sm:px-6 py-4 whitespace-nowrap">
                        <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-slate-200">
                          {user.role || 'User'}
                        </span>
                      </td>
                      <td className="px-4 sm:px-6 py-4 text-slate-500 dark:text-slate-400 whitespace-nowrap">{user.department || '-'}</td>
                      <td className="px-4 sm:px-6 py-4 text-right whitespace-nowrap">
                        <button 
                          onClick={() => {
                            setSelectedEmployee(user.email);
                            setAdminTab('employee-detail');
                          }}
                          className="text-indigo-600 dark:text-indigo-400 hover:text-indigo-700 dark:hover:text-indigo-300 text-xs font-medium transition-colors"
                        >
                          View History
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            {users.length === 0 && (
              <div className="text-center py-20 text-slate-500 dark:text-slate-400">No users found.</div>
            )}
          </div>
        ) : (
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl overflow-hidden shadow-sm">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="bg-slate-50 dark:bg-slate-800 text-slate-500 dark:text-slate-400 border-b border-slate-200 dark:border-slate-700">
                  <tr>
                    <th className="px-4 sm:px-6 py-4 font-medium whitespace-nowrap">Date</th>
                    <th className="px-4 sm:px-6 py-4 font-medium whitespace-nowrap">Employee</th>
                    <th className="px-4 sm:px-6 py-4 font-medium whitespace-nowrap">Work Duration</th>
                    <th className="px-4 sm:px-6 py-4 font-medium text-right whitespace-nowrap">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                  {adminEntries.map((entry) => (
                    <tr key={entry.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors">
                      <td className="px-4 sm:px-6 py-4 text-slate-700 dark:text-slate-300 whitespace-nowrap">{entry.date}</td>
                      <td className="px-4 sm:px-6 py-4 whitespace-nowrap">
                        <div className="text-slate-900 dark:text-slate-50 font-medium">{entry.employee_name}</div>
                        <div className="text-xs text-slate-500 dark:text-slate-400">{entry.employee_email}</div>
                      </td>
                      <td className="px-4 sm:px-6 py-4 font-mono text-slate-700 dark:text-slate-300 whitespace-nowrap">
                        {formatDuration(entry.total_work_ms)}
                      </td>
                      <td className="px-4 sm:px-6 py-4 text-right whitespace-nowrap">
                        <button 
                          onClick={() => {
                            setSelectedEmployee(entry.employee_email);
                            setAdminTab('employee-detail');
                          }}
                          className="text-indigo-600 dark:text-indigo-400 hover:text-indigo-700 dark:hover:text-indigo-300 text-xs font-medium transition-colors"
                        >
                          View Details
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            {adminEntries.length === 0 && (
              <div className="text-center py-20 text-slate-500 dark:text-slate-400">No entries found.</div>
            )}
          </div>
        )}
      </main>
    </div>
  );
}
