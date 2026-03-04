import { doc, getDoc, setDoc, collection, addDoc, getDocs, query, orderBy } from 'firebase/firestore';
import { db } from '../firebase';
import { TimeLog, SavedDay, AdminEntry, AdminStat, UserProfile } from '../types';

export const fetchAllUsers = async (): Promise<UserProfile[]> => {
  if (!db) return [];
  try {
    const usersRef = collection(db, 'users');
    const querySnapshot = await getDocs(usersRef);
    
    return querySnapshot.docs.map(doc => ({
      uid: doc.id,
      ...doc.data()
    } as UserProfile));
  } catch (error: any) {
    console.warn('Error fetching users (likely offline):', error.message);
    return [];
  }
};

export const updateUserProfile = async (uid: string, name: string, email: string, role?: 'admin' | 'user') => {
  if (!db) return;
  const userRef = doc(db, 'users', uid);
  const data: any = { name, email, updatedAt: new Date().toISOString() };
  if (role) data.role = role;
  await setDoc(userRef, data, { merge: true });
};

export const getUserProfile = async (uid: string): Promise<UserProfile | null> => {
  if (!db) return null;
  const userRef = doc(db, 'users', uid);
  const docSnap = await getDoc(userRef);
  if (docSnap.exists()) {
    return { uid: docSnap.id, ...docSnap.data() } as UserProfile;
  }
  return null;
};

export const syncLogs = async (uid: string, date: string, logs: TimeLog[]) => {
  if (!db) return;
  const logRef = doc(db, 'users', uid, 'logs', date);
  await setDoc(logRef, { logs });
};

export const fetchLogs = async (uid: string, date: string): Promise<TimeLog[]> => {
  if (!db) return [];
  try {
    const logRef = doc(db, 'users', uid, 'logs', date);
    const docSnap = await getDoc(logRef);
    if (docSnap.exists()) {
      return docSnap.data().logs as TimeLog[];
    }
    return [];
  } catch (error: any) {
    console.warn('Error fetching logs (likely offline):', error.message);
    return [];
  }
};

export const syncSavedDays = async (uid: string, savedDays: SavedDay[]) => {
  if (!db) return;
  try {
    const ref = doc(db, 'users', uid, 'data', 'savedDays');
    await setDoc(ref, { list: savedDays });
  } catch (error) {
    console.error('Error syncing saved days:', error);
  }
};

export const fetchSavedDays = async (uid: string): Promise<SavedDay[]> => {
  if (!db) return [];
  try {
    const ref = doc(db, 'users', uid, 'data', 'savedDays');
    const docSnap = await getDoc(ref);
    if (docSnap.exists()) {
      return docSnap.data().list as SavedDay[];
    }
    return [];
  } catch (error: any) {
    console.warn('Error fetching saved days (likely offline):', error.message);
    return [];
  }
};

export const submitTimesheet = async (entry: Omit<AdminEntry, 'id'>) => {
  if (!db) {
    throw new Error('Database not initialized. Please check your configuration.');
  }
  
  // Create a deterministic ID to prevent duplicates for the same day
  const docId = `${entry.employee_email}_${entry.date}`;
  const timesheetRef = doc(db, 'timesheets', docId);
  
  // Add a timeout to prevent infinite hanging
  const timeoutPromise = new Promise((_, reject) => 
    setTimeout(() => reject(new Error('Submission timed out. Please check your internet connection.')), 10000)
  );

  await Promise.race([
    setDoc(timesheetRef, {
      ...entry,
      updated_at: new Date().toISOString()
    }, { merge: true }),
    timeoutPromise
  ]);
};

export const fetchAllTimesheets = async (): Promise<AdminEntry[]> => {
  if (!db) return [];
  try {
    const timesheetsRef = collection(db, 'timesheets');
    const q = query(timesheetsRef, orderBy('date', 'desc'));
    const querySnapshot = await getDocs(q);
    
    return querySnapshot.docs.map(doc => ({
      id: doc.id,
      ...doc.data()
    } as AdminEntry));
  } catch (error: any) {
    console.warn('Error fetching timesheets (likely offline):', error.message);
    return [];
  }
};

export const fetchAdminStats = async (): Promise<AdminStat[]> => {
  const entries = await fetchAllTimesheets();
  const statsMap = new Map<string, AdminStat>();

  entries.forEach(entry => {
    const key = `${entry.employee_email}-${entry.date.substring(0, 7)}`; // Group by email + month
    const dateObj = new Date(entry.date);
    const monthName = dateObj.toLocaleString('default', { month: 'long', year: 'numeric' });
    
    if (!statsMap.has(key)) {
      statsMap.set(key, {
        employee_name: entry.employee_name,
        employee_email: entry.employee_email,
        month: monthName,
        days_worked: 0,
        total_work_ms: 0,
        total_break_ms: 0,
        total_commute_ms: 0
      });
    }

    const stat = statsMap.get(key)!;
    stat.days_worked += 1;
    stat.total_work_ms += (entry.total_work_ms || 0);
    stat.total_break_ms += (entry.total_break_ms || 0);
    stat.total_commute_ms += (entry.total_commute_ms || 0);
  });

  return Array.from(statsMap.values());
};
