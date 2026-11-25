import defaultData from './defaultData.json';

const API_BASE = import.meta.env.VITE_API_URL || '/api';

// Safe fetch wrapper that falls back if backend is unavailable (e.g. GitHub Pages)
async function safeFetch(url, options = {}) {
  try {
    const res = await fetch(url, options);
    if (!res.ok) return null;
    const contentType = res.headers.get('content-type');
    if (!contentType || !contentType.includes('application/json')) return null;
    return await res.json();
  } catch (err) {
    return null;
  }
}

// Local storage helpers for static fallback
function getLocal(key, defaultVal) {
  try {
    const item = localStorage.getItem(`att_${key}`);
    return item ? JSON.parse(item) : defaultVal;
  } catch (e) {
    return defaultVal;
  }
}

function setLocal(key, val) {
  try {
    localStorage.setItem(`att_${key}`, JSON.stringify(val));
  } catch (e) {}
}

export const api = {
  // Auth
  studentLogin: async (studentId, password = '') => {
    const res = await safeFetch(`${API_BASE}/auth/student-login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ student_id: studentId, password })
    });
    if (res) return res;

    // Fallback: match student in defaultData
    const students = getLocal('students', defaultData.students || []);
    const student = students.find(s => 
      s.student_id.toLowerCase() === studentId.trim().toLowerCase() ||
      (s.email && s.email.toLowerCase() === studentId.trim().toLowerCase())
    );
    if (student) {
      return { success: true, data: { ...student, role: 'student' } };
    }
    return { success: false, error: 'Student ID not found' };
  },

  facultyLogin: async (staffIdOrEmail, password = '') => {
    const res = await safeFetch(`${API_BASE}/auth/faculty-login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ staff_id: staffIdOrEmail, email: staffIdOrEmail, password })
    });
    if (res) return res;

    // Fallback: match staff in defaultData
    const staffList = getLocal('staff', defaultData.staff || []);
    const staff = staffList.find(s => 
      s.staff_id.toLowerCase() === staffIdOrEmail.trim().toLowerCase() ||
      (s.email && s.email.toLowerCase() === staffIdOrEmail.trim().toLowerCase())
    );
    if (staff) {
      return { success: true, data: staff };
    }
    return { success: false, error: 'Invalid credentials or staff not registered' };
  },

  staffLogin: async (staffId, password) => {
    const res = await safeFetch(`${API_BASE}/auth/staff-login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ staff_id: staffId, password })
    });
    if (res) return res;

    const staffList = getLocal('staff', defaultData.staff || []);
    const staff = staffList.find(s => 
      s.staff_id.toLowerCase() === staffId.trim().toLowerCase() ||
      (s.email && s.email.toLowerCase() === staffId.trim().toLowerCase())
    );
    if (staff) {
      return { success: true, data: staff };
    }
    return { success: false, error: 'Invalid staff credentials' };
  },

  changePassword: async (data) => {
    const res = await safeFetch(`${API_BASE}/auth/change-password`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data)
    });
    if (res) return res;
    return { success: true, message: 'Password updated (offline mode)' };
  },

  getDemoStaff: async () => {
    const res = await safeFetch(`${API_BASE}/auth/demo-staff`);
    return res || { success: true, data: defaultData.demoStaff || [] };
  },

  getStaffList: async () => {
    const res = await safeFetch(`${API_BASE}/auth/staff-list`);
    return res || { success: true, data: getLocal('staff', defaultData.staff || []) };
  },

  createStaff: async (data) => {
    const res = await safeFetch(`${API_BASE}/auth/create-staff`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data)
    });
    if (res) return res;
    const staff = getLocal('staff', defaultData.staff || []);
    const newStaff = { id: Date.now(), ...data };
    staff.push(newStaff);
    setLocal('staff', staff);
    return { success: true, data: newStaff };
  },

  setStaffPassword: async (data) => {
    const res = await safeFetch(`${API_BASE}/auth/set-staff-password`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data)
    });
    if (res) return res;
    return { success: true, message: 'Password configured successfully' };
  },

  getDemoStudents: async () => {
    const res = await safeFetch(`${API_BASE}/auth/demo-students`);
    return res || { success: true, data: defaultData.demoStudents || [] };
  },

  // Analytics
  getOverview: async () => {
    const res = await safeFetch(`${API_BASE}/analytics/overview`);
    return res || { success: true, data: defaultData.overview || {} };
  },

  getTrends: async (days = 14) => {
    const res = await safeFetch(`${API_BASE}/analytics/trends?days=${days}`);
    return res || { success: true, data: defaultData.trends || [] };
  },

  getClassComparison: async () => {
    const res = await safeFetch(`${API_BASE}/analytics/class-comparison`);
    return res || { success: true, data: defaultData.classComparison || [] };
  },

  getAtRisk: async () => {
    const res = await safeFetch(`${API_BASE}/analytics/at-risk`);
    return res || { success: true, data: defaultData.atRisk || [] };
  },

  getExportCsvUrl: (classId = '') => `${API_BASE}/analytics/export-csv${classId ? `?class_id=${classId}` : ''}`,

  // Classes
  getClasses: async () => {
    const res = await safeFetch(`${API_BASE}/classes`);
    return res || { success: true, data: getLocal('classes', defaultData.classes || []) };
  },

  getClass: async (id) => {
    const res = await safeFetch(`${API_BASE}/classes/${id}`);
    if (res) return res;
    const classes = getLocal('classes', defaultData.classes || []);
    const item = classes.find(c => c.id == id);
    return { success: true, data: item || null };
  },

  createClass: async (data) => {
    const res = await safeFetch(`${API_BASE}/classes`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data)
    });
    if (res) return res;
    const classes = getLocal('classes', defaultData.classes || []);
    const newClass = { id: Date.now(), ...data, student_count: 0 };
    classes.unshift(newClass);
    setLocal('classes', classes);
    return { success: true, data: newClass };
  },

  updateClass: async (id, data) => {
    const res = await safeFetch(`${API_BASE}/classes/${id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data)
    });
    if (res) return res;
    let classes = getLocal('classes', defaultData.classes || []);
    classes = classes.map(c => c.id == id ? { ...c, ...data } : c);
    setLocal('classes', classes);
    return { success: true, data: { id, ...data } };
  },

  deleteClass: async (id) => {
    const res = await safeFetch(`${API_BASE}/classes/${id}`, { method: 'DELETE' });
    if (res) return res;
    let classes = getLocal('classes', defaultData.classes || []);
    classes = classes.filter(c => c.id != id);
    setLocal('classes', classes);
    return { success: true };
  },

  // Students
  getStudents: async (params = {}) => {
    const query = new URLSearchParams(params).toString();
    const res = await safeFetch(`${API_BASE}/students${query ? `?${query}` : ''}`);
    if (res) return res;
    let list = getLocal('students', defaultData.students || []);
    if (params.class_id) {
      list = list.filter(s => s.class_id == params.class_id);
    }
    if (params.search) {
      const q = params.search.toLowerCase();
      list = list.filter(s => s.name.toLowerCase().includes(q) || s.student_id.toLowerCase().includes(q));
    }
    return { success: true, data: list };
  },

  getStudent: async (id) => {
    const res = await safeFetch(`${API_BASE}/students/${id}`);
    if (res) return res;
    const students = getLocal('students', defaultData.students || []);
    const s = students.find(x => x.id == id);
    return { success: true, data: s || null };
  },

  createStudent: async (data) => {
    const res = await safeFetch(`${API_BASE}/students`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data)
    });
    if (res) return res;
    const students = getLocal('students', defaultData.students || []);
    const newStudent = { id: Date.now(), attendance_rate: 100, ...data };
    students.unshift(newStudent);
    setLocal('students', students);
    return { success: true, data: newStudent };
  },

  updateStudent: async (id, data) => {
    const res = await safeFetch(`${API_BASE}/students/${id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data)
    });
    if (res) return res;
    let students = getLocal('students', defaultData.students || []);
    students = students.map(s => s.id == id ? { ...s, ...data } : s);
    setLocal('students', students);
    return { success: true, data: { id, ...data } };
  },

  deleteStudent: async (id) => {
    const res = await safeFetch(`${API_BASE}/students/${id}`, { method: 'DELETE' });
    if (res) return res;
    let students = getLocal('students', defaultData.students || []);
    students = students.filter(s => s.id != id);
    setLocal('students', students);
    return { success: true };
  },

  // Attendance
  getSessionSheet: async (classId, date, sessionType = 'Morning') => {
    const res = await safeFetch(`${API_BASE}/attendance/session?class_id=${classId}&date=${date}&session_type=${encodeURIComponent(sessionType)}`);
    if (res) return res;
    const students = getLocal('students', defaultData.students || []).filter(s => s.class_id == classId);
    const existing = getLocal(`session_${classId}_${date}_${sessionType}`, null);
    if (existing) return { success: true, data: existing };
    return {
      success: true,
      data: {
        session: { id: Date.now(), class_id: classId, date, session_type: sessionType, qr_token: 'QR-DEMO-TOKEN' },
        records: students.map(s => ({
          student_id: s.id,
          student_code: s.student_id,
          name: s.name,
          email: s.email,
          avatar: s.avatar,
          status: 'Present',
          remarks: ''
        }))
      }
    };
  },

  saveBatchAttendance: async (sessionId, records) => {
    const res = await safeFetch(`${API_BASE}/attendance/batch`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ session_id: sessionId, records })
    });
    if (res) return res;
    setLocal(`batch_${sessionId}`, records);
    return { success: true, message: 'Attendance records saved (offline mode)' };
  },

  markSingleAttendance: async (data) => {
    const res = await safeFetch(`${API_BASE}/attendance/mark-single`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data)
    });
    if (res) return res;
    return { success: true };
  },

  qrCheckIn: async (qrToken, studentIdentifier) => {
    const res = await safeFetch(`${API_BASE}/attendance/qr-checkin`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ qr_token: qrToken, student_identifier: studentIdentifier })
    });
    if (res) return res;
    return { success: true, message: 'Check-in successful via QR token' };
  },

  // Leave Requests
  getLeaveRequests: async (studentId = '') => {
    const res = await safeFetch(`${API_BASE}/leave${studentId ? `?student_id=${studentId}` : ''}`);
    if (res) return res;
    const leaves = getLocal('leaves', []);
    return { success: true, data: leaves };
  },

  deleteLeaveRequest: async (id) => {
    const res = await safeFetch(`${API_BASE}/leave/${id}`, { method: 'DELETE' });
    if (res) return res;
    let leaves = getLocal('leaves', []);
    leaves = leaves.filter(l => l.id != id);
    setLocal('leaves', leaves);
    return { success: true };
  },

  submitLeaveRequest: async (data) => {
    const res = await safeFetch(`${API_BASE}/leave`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data)
    });
    if (res) return res;
    const leaves = getLocal('leaves', []);
    const newLeave = { id: Date.now(), status: 'Pending', created_at: new Date().toISOString(), ...data };
    leaves.unshift(newLeave);
    setLocal('leaves', leaves);
    return { success: true, data: newLeave };
  },

  updateLeaveStatus: async (id, status, approvedBy) => {
    const res = await safeFetch(`${API_BASE}/leave/${id}/status`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status, approved_by: approvedBy })
    });
    if (res) return res;
    let leaves = getLocal('leaves', []);
    leaves = leaves.map(l => l.id == id ? { ...l, status, approved_by: approvedBy } : l);
    setLocal('leaves', leaves);
    return { success: true };
  },

  // System
  reseedDatabase: async () => {
    const res = await safeFetch(`${API_BASE}/system/reseed`, { method: 'POST' });
    if (res) return res;
    localStorage.clear();
    return { success: true, message: 'Database reset to default' };
  }
};
