import { type ClassValue, clsx } from 'clsx';
import { twMerge } from 'tailwind-merge';
import * as XLSX from 'xlsx';
import { format } from 'date-fns';

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export interface TimeLog {
  id: string;
  type: 'Start Commute' | 'Arrival at Site' | 'Start Work' | 'Start Break' | 'End Break' | 'End Work';
  timestamp: string; // ISO string
}

export interface EmployeeData {
  name: string;
  date: string; // YYYY-MM-DD
  logs: TimeLog[];
}

export const generateExcel = (data: EmployeeData): string => {
  // Create worksheet data
  const wsData = [
    ['Employee Name', data.name],
    ['Date', data.date],
    [],
    ['Action', 'Time'],
    ...data.logs.map((log) => [
      log.type,
      format(new Date(log.timestamp), 'HH:mm:ss'),
    ]),
  ];

  // Create workbook and worksheet
  const wb = XLSX.utils.book_new();
  const ws = XLSX.utils.aoa_to_sheet(wsData);

  // Add worksheet to workbook
  XLSX.utils.book_append_sheet(wb, ws, 'Timesheet');

  // Generate Excel file as base64 string
  const excelBase64 = XLSX.write(wb, { bookType: 'xlsx', type: 'base64' });
  
  return `data:application/vnd.openxmlformats-officedocument.spreadsheetml.sheet;base64,${excelBase64}`;
};

export const calculateDuration = (start: string, end: string): string => {
  const diff = new Date(end).getTime() - new Date(start).getTime();
  const hours = Math.floor(diff / (1000 * 60 * 60));
  const minutes = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
  return `${hours}h ${minutes}m`;
};
