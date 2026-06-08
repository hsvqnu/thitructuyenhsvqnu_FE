import { useState, useEffect, useMemo } from 'react';
import { Student, Exam, Question, Submission, OnlineUser, QuestionBank } from './types';
import * as XLSX from 'xlsx';
import { formatDateTimeToDDMMYY, formatDurationToMMSS } from './utils';
import { 
  INITIAL_STUDENTS, 
  INITIAL_EXAMS, 
  INITIAL_QUESTIONS, 
  INITIAL_SUBMISSIONS, 
  INITIAL_ONLINE_USERS,
  INITIAL_BANKS
} from './data';

// PostgreSQL REST API Service
import { firestoreService, listenCollection, seedDatabaseIfEmpty } from './lib/pgService';

// Component Imports
import StudentLogin from './components/StudentLogin';
import StudentRegister from './components/StudentRegister';
import StudentDashboard from './components/StudentDashboard';
import AdminSidebar from './components/AdminSidebar';
import AdminOverview from './components/AdminOverview';
import AdminExams from './components/AdminExams';
import AdminQuestions from './components/AdminQuestions';
import AdminStudents from './components/AdminStudents';
import AdminRealtime from './components/AdminRealtime';

import { 
  Menu, 
  X, 
  ChevronDown, 
  User, 
  Trash2, 
  Settings2, 
  Calendar, 
  GraduationCap,
  Sparkles,
  ExternalLink,
  CheckCircle,
  XCircle,
  Loader2,
  Cloud
} from 'lucide-react';

const inFlightSync = new Set<string>();

export function getSchoolYear(submittedAt: string): string {
  if (!submittedAt) return "Không xác định";
  const parts = submittedAt.split('-');
  if (parts.length >= 2) {
    const year = parseInt(parts[0], 10);
    const month = parseInt(parts[1], 10);
    if (isNaN(year) || isNaN(month)) return "Không xác định";
    if (month >= 9) {
      return `Năm học ${year}-${year + 1}`;
    } else {
      return `Năm học ${year - 1}-${year}`;
    }
  }
  return "Không xác định";
}

export function getCurrentSchoolYear(): string {
  const now = new Date();
  const year = now.getFullYear();
  const month = now.getMonth() + 1;
  const startYear = month >= 9 ? year : year - 1;
  return `Năm học ${startYear}-${startYear + 1}`;
}

export default function App() {
  // Navigation & Authentication states
  const [currentUser, setCurrentUser] = useState<Student | null>(null);
  const [currentRole, setCurrentRole] = useState<'guest' | 'student' | 'admin'>('guest');
  const [authView, setAuthView] = useState<'login' | 'register'>('login');

  // Database lists
  const [students, setStudents] = useState<Student[]>([]);
  const [exams, setExams] = useState<Exam[]>([]);
  const [questions, setQuestions] = useState<Question[]>([]);
  const [submissions, setSubmissions] = useState<Submission[]>([]);
  const [onlineUsers, setOnlineUsers] = useState<OnlineUser[]>([]);
  const [banks, setBanks] = useState<QuestionBank[]>([]);

  // Admin section navigation state
  const [adminTab, setAdminTab] = useState<string>('tongquan');
  const [isSidebarOpen, setIsSidebarOpen] = useState(true);
  const [selectedSubExamId, setSelectedSubExamId] = useState<string>('all');
  const [selectedSchoolYear, setSelectedSchoolYear] = useState<string>(() => getCurrentSchoolYear());
  const [hasDefaultedSubExam, setHasDefaultedSubExam] = useState(false);

  // Compute dynamic counters for active dashboard and exams
  const enrichedExams = useMemo(() => {
    return exams.map(exam => {
      // Find all submissions for this exam that belong to valid registered students list
      const examSubmissions = submissions.filter(sub => sub.examId === exam.id && students.some(s => s.username === sub.studentId));
      
      // Look up unique student usernames who have submitted this exam
      const uniqueStudentIds = new Set(examSubmissions.map(sub => sub.studentId));
      
      return {
        ...exam,
        studentCount: uniqueStudentIds.size,
        submittedCount: examSubmissions.length
      };
    });
  }, [exams, submissions, students]);

  // Initialize data and sync in real-time with Firebase Firestore on boot
  useEffect(() => {
    // Set initial memory states to default fallback configurations instantly
    setStudents(INITIAL_STUDENTS);
    setExams(INITIAL_EXAMS);
    setQuestions(INITIAL_QUESTIONS);
    setSubmissions(INITIAL_SUBMISSIONS);
    setOnlineUsers(INITIAL_ONLINE_USERS);
    setBanks(INITIAL_BANKS);

    // B. Bootstrap Firestore Database Seeding
    // Đã seed qua database/seed.sql - không cần seed từ frontend nữa
    /* 
    seedDatabaseIfEmpty(
      INITIAL_STUDENTS,
      INITIAL_EXAMS,
      INITIAL_QUESTIONS,
      INITIAL_SUBMISSIONS,
      INITIAL_ONLINE_USERS,
      INITIAL_BANKS
    );
    */

    // C. Subscribe to Real-time Sync Listeners from Firestore
    const unsubStudents = listenCollection<Student>('students', (data) => {
      const targets = new Set(["2051150001", "2051150002", "2051150003", "2051150004", "2051150005"]);
      const filtered = data.filter(student => !targets.has(student.username));
      setStudents(filtered);
    });

    // Cleanup target mock accounts
    const cleanupMockAccounts = async () => {
      const targets = ["2051150001", "2051150002", "2051150003", "2051150004", "2051150005"];
      for (const username of targets) {
        try {
          await firestoreService.deleteStudent(username);
        } catch (e) {
          // Silent catch
        }
      }
    };
    cleanupMockAccounts();

    const cleanupMockQuestions = async () => {
      const targetQuestions = [
        "Q01_1", "Q01_2", "Q01_3", "Q01_4", "Q01_5", "Q01_6",
        "Q02_1", "Q02_2", "Q02_3", "Q02_4", "Q02_5",
        "Q06_1", "Q06_2", "Q06_3", "Q06_4", "Q06_5", "Q06_6"
      ];
      for (const qId of targetQuestions) {
        try {
          await firestoreService.deleteQuestion(qId);
        } catch (e) {
          // Silent catch
        }
      }
    };
    cleanupMockQuestions();

    const cleanupMockBanks = async () => {
      const targetBanks = ["BANK_DOAN", "BANK_HOI", "BANK_QNU"];
      for (const bId of targetBanks) {
        try {
          await firestoreService.deleteBank(bId);
        } catch (e) {
          // Silent catch
        }
      }
    };
    cleanupMockBanks();

    const cleanupMockExams = async () => {
      const targetExams = ["EX01", "EX02", "EX03", "EX04", "EX05", "EX06"];
      for (const eId of targetExams) {
        try {
          await firestoreService.deleteExam(eId);
        } catch (e) {
          // Silent catch
        }
      }
    };
    cleanupMockExams();

    const cleanupMockSubmissions = async () => {
      const targetSubmissions = [
        "SUB01", "SUB02", "SUB03", "SUB04",
        "SUB_EX02_01", "SUB_EX02_02", "SUB_EX02_03", "SUB_EX02_04",
        "SUB_EX03_01", "SUB_EX03_02", "SUB_EX03_03", "SUB_EX03_04"
      ];
      for (const sId of targetSubmissions) {
        try {
          await firestoreService.deleteSubmission(sId);
        } catch (e) {
          // Silent catch
        }
      }
    };
    cleanupMockSubmissions();

    const cleanupMockOnlineUsers = async () => {
      const targetOnline = ["2051150001", "2051150002", "2051150003", "2051150004", "2051150005"];
      for (const username of targetOnline) {
        try {
          await firestoreService.deleteOnlineUser(username);
        } catch (e) {
          // Silent catch
        }
      }
    };
    cleanupMockOnlineUsers();

    const unsubExams = listenCollection<Exam>('exams', (data) => {
      const targetExams = new Set(["EX01", "EX02", "EX03", "EX04", "EX05", "EX06"]);
      const filtered = data.filter(exam => !targetExams.has(exam.id));
      const sorted = [...filtered].sort((a, b) => b.startTime.localeCompare(a.startTime));
      setExams(sorted);
    });

    const unsubQuestions = listenCollection<Question>('questions', (data) => {
      const targetQuestions = new Set([
        "Q01_1", "Q01_2", "Q01_3", "Q01_4", "Q01_5", "Q01_6",
        "Q02_1", "Q02_2", "Q02_3", "Q02_4", "Q02_5",
        "Q06_1", "Q06_2", "Q06_3", "Q06_4", "Q06_5", "Q06_6"
      ]);
      const filtered = data.filter(q => !targetQuestions.has(q.id));
      setQuestions(filtered);
    });

    const unsubSubmissions = listenCollection<Submission>('submissions', (data) => {
      const targetSubmissions = new Set([
        "SUB01", "SUB02", "SUB03", "SUB04",
        "SUB_EX02_01", "SUB_EX02_02", "SUB_EX02_03", "SUB_EX02_04",
        "SUB_EX03_01", "SUB_EX03_02", "SUB_EX03_03", "SUB_EX03_04"
      ]);
      const filtered = data.filter(sub => !targetSubmissions.has(sub.id));
      const sorted = [...filtered].sort((a, b) => b.submittedAt.localeCompare(a.submittedAt));
      setSubmissions(sorted);
    });

    const unsubOnlineUsers = listenCollection<OnlineUser>('online_users', (data) => {
      const targetOnline = new Set(["2051150001", "2051150002", "2051150003", "2051150004", "2051150005"]);
      const filtered = data.filter(ou => !targetOnline.has(ou.username));
      setOnlineUsers(filtered);
    });

    const unsubBanks = listenCollection<QuestionBank>('banks', (data) => {
      const targetBanks = new Set(["BANK_DOAN", "BANK_HOI", "BANK_QNU"]);
      const filtered = data.filter(b => !targetBanks.has(b.id));
      setBanks(filtered);
    });

    // Cleanup unsubscribes on unmount
    return () => {
      unsubStudents();
      unsubExams();
      unsubQuestions();
      unsubSubmissions();
      unsubOnlineUsers();
      unsubBanks();
    };
  }, []);

  // Set default filtered exam in "Nộp bài" to the newest exam when exams populate initially
  useEffect(() => {
    if (exams.length > 0 && !hasDefaultedSubExam) {
      const sorted = [...exams].sort((a, b) => b.startTime.localeCompare(a.startTime));
      if (sorted[0]) {
        setSelectedSubExamId(sorted[0].id);
        setHasDefaultedSubExam(true);
      }
    }
  }, [exams, hasDefaultedSubExam]);

  // Keep the currently logged in student in sync with real-time updates to their Student document
  useEffect(() => {
    if (currentRole === 'student' && currentUser) {
      if (students.length > 0) {
        const liveData = students.find(s => s.username === currentUser.username);
        if (!liveData) {
          // Account has been deleted! Force logout instantly!
          setCurrentUser(null);
          setCurrentRole('guest');
          alert("Tài khoản của bạn đã bị Quản trị viên xóa khỏi máy chủ Đám mây trung tâm Hội Sinh viên QNU!");
        } else if (JSON.stringify(liveData) !== JSON.stringify(currentUser)) {
          setCurrentUser(liveData);
        }
      }
    }
  }, [students, currentRole, currentUser]);

  // Periodic effect to update exams' status in real-time across all academic years
  useEffect(() => {
    const updateExamsStatusRealtime = () => {
      let isChanged = false;
      const updated = exams.map(exam => {
        const startStr = exam.startTime.includes('T') ? exam.startTime : exam.startTime.replace(' ', 'T');
        const endStr = exam.endTime.includes('T') ? exam.endTime : exam.endTime.replace(' ', 'T');
        const start = new Date(startStr);
        const end = new Date(endStr);
        const now = new Date();

        let calculatedStatus: 'Đang diễn ra' | 'Sắp diễn ra' | 'Đã kết thúc' = 'Đang diễn ra';
        if (now < start) {
          calculatedStatus = 'Sắp diễn ra';
        } else if (now > end) {
          calculatedStatus = 'Đã kết thúc';
        } else {
          // If now is between start and end, respect manual termination override to 'Đã kết thúc'
          if (exam.status === 'Đã kết thúc') {
            calculatedStatus = 'Đã kết thúc';
          } else {
            calculatedStatus = 'Đang diễn ra';
          }
        }

        if (exam.status !== calculatedStatus) {
          isChanged = true;
          const updatedExam = { ...exam, status: calculatedStatus };
          // Instantly sync the timed status transition to Cloud Firestore!
          firestoreService.saveExam(updatedExam).catch(err => {
            console.error(`[CloudSync] Auto-syncing status failed for ${exam.id}:`, err);
          });
          return updatedExam;
        }
        return exam;
      });

      if (isChanged) {
        saveExams(updated);
      }
    };

    // Run immediately when exams are available
    if (exams.length > 0) {
      updateExamsStatusRealtime();
    }

    // Check periodically for real-time status transitions
    const interval = setInterval(() => {
      if (exams.length > 0) {
        updateExamsStatusRealtime();
      }
    }, 3000);

    return () => clearInterval(interval);
  }, [exams]);

  // Update state helpers (completely cloud-first, real-time snapshot driven)
  const saveStudents = (updated: Student[]) => {
    // Handled entirely by real-time Firestore listener
  };

  const saveExams = (updated: Exam[]) => {
    // Handled entirely by real-time Firestore listener
  };

  const saveQuestions = (updated: Question[]) => {
    // Handled entirely by real-time Firestore listener
  };

  const saveSubmissions = (updated: Submission[]) => {
    // Handled entirely by real-time Firestore listener
  };

  const saveOnlineUsers = async (updated: OnlineUser[]) => {
    if (currentRole === 'student' && currentUser) {
      // The student can only add/update/delete THEIR OWN online user document
      const myRecord = updated.find(u => u.username === currentUser.username);
      if (myRecord) {
        try {
          await firestoreService.saveOnlineUser(myRecord);
        } catch (e) {
          console.error(e);
        }
      } else {
        try {
          await firestoreService.deleteOnlineUser(currentUser.username);
        } catch (e) {
          console.error(e);
        }
      }
      return;
    }

    // For admin, identify the added/updated or deleted online users
    const currentMap = new Map<string, OnlineUser>(onlineUsers.map(u => [u.username, u]));
    const updatedMap = new Map<string, OnlineUser>(updated.map(u => [u.username, u]));

    // 1. Delete ones that are missing
    for (const [username, user] of currentMap.entries()) {
      if (!updatedMap.has(username)) {
        try {
          await firestoreService.deleteOnlineUser(username);
        } catch (e) {
          console.error(e);
        }
      }
    }

    // 2. Add or update ones that are new or changed
    for (const [username, user] of updatedMap.entries()) {
      const existing = currentMap.get(username);
      if (!existing || JSON.stringify(existing) !== JSON.stringify(user)) {
        try {
          await firestoreService.saveOnlineUser(user);
        } catch (e) {
          console.error(e);
        }
      }
    }
  };

  const saveBanks = async (updated: QuestionBank[]) => {
    const currentMap = new Map<string, QuestionBank>(banks.map(b => [b.id, b]));
    const updatedMap = new Map<string, QuestionBank>(updated.map(b => [b.id, b]));

    // Delete missing
    for (const [id, bank] of currentMap.entries()) {
      if (!updatedMap.has(id)) {
        const usage = exams.filter(ex => ex.questionSource === 'bank' && ex.bankId === id);
        if (usage.length > 0) {
          alert(`Không thể xóa ngân hàng câu hỏi "${bank.name}" do đang được liên kết bởi cuộc thi "${usage[0].title}".`);
          continue;
        }
        try {
          await firestoreService.deleteBank(id);
        } catch (e) {
          console.error(e);
        }
      }
    }

    // Upsert new or modified
    for (const [id, bank] of updatedMap.entries()) {
      const existing = currentMap.get(id);
      if (!existing || JSON.stringify(existing) !== JSON.stringify(bank)) {
        try {
          await firestoreService.saveBank(bank);
        } catch (e) {
          console.error(e);
        }
      }
    }
  };

  const handleDeleteBank = async (id: string) => {
    const usage = exams.filter(ex => ex.questionSource === 'bank' && ex.bankId === id);
    if (usage.length > 0) {
      alert(`Không thể xóa ngân hàng câu hỏi do đang được liên kết bởi cuộc thi "${usage[0].title}". Hãy tháo gỡ liên kết hoặc xóa cuộc thi trước để tránh lỗi rớt liên kết.`);
      return;
    }
    try {
      await firestoreService.deleteBank(id);
    } catch (err) {
      console.error(err);
    }
  };

  // Auth triggers
  const handleLoginSuccess = (role: 'admin' | 'student', studentData?: Student) => {
    if (role === 'admin') {
      setCurrentRole('admin');
      setAdminTab('tongquan');
    } else if (studentData) {
      setCurrentUser(studentData);
      setCurrentRole('student');
    }
  };

  const handleRegisterSuccess = async (newStudent: Student) => {
    try {
      await firestoreService.saveStudent(newStudent);
      setCurrentUser(newStudent);
      setCurrentRole('student');
    } catch (err) {
      console.error(err);
    }
  };

  const handleLogout = async () => {
    if (currentUser) {
      try {
        await firestoreService.deleteOnlineUser(currentUser.username);
      } catch (e) {
        console.error(e);
      }
    }
    setCurrentUser(null);
    setCurrentRole('guest');
    setAuthView('login');
  };

  // CRUD Actions
  // 1. Exams
  const handleAddExam = async (exam: Exam) => {
    try {
      await firestoreService.saveExam(exam);
    } catch (err) {
      console.error(err);
    }
  };

  const handleUpdateExam = async (updatedExam: Exam) => {
    try {
      await firestoreService.saveExam(updatedExam);
    } catch (err) {
      console.error(err);
    }
  };

  const handleDeleteExam = async (id: string) => {
    try {
      // Cascade delete static questions of this exam to prevent orphaned questions
      const relatedQuestions = questions.filter(q => q.examId === id);
      for (const q of relatedQuestions) {
        await firestoreService.deleteQuestion(q.id);
      }
      await firestoreService.deleteExam(id);
    } catch (err) {
      console.error(err);
    }
  };

  // 2. Questions
  const handleAddQuestion = async (q: Question) => {
    try {
      await firestoreService.saveQuestion(q);
    } catch (err) {
      console.error(err);
    }
  };

  const handleAddQuestions = async (newQs: Question[]) => {
    try {
      for (const q of newQs) {
        await firestoreService.saveQuestion(q);
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleUpdateQuestion = async (updatedQ: Question) => {
    try {
      await firestoreService.saveQuestion(updatedQ);
    } catch (err) {
      console.error(err);
    }
  };

  const handleDeleteQuestion = async (id: string) => {
    try {
      await firestoreService.deleteQuestion(id);
    } catch (err) {
      console.error(err);
    }
  };

  const handleSyncLocalToCloud = async () => {
    return {
      success: true,
      examsSyncedCount: 0,
      questionsSyncedCount: 0,
      banksSyncedCount: 0
    };
  };

  // 3. Students
  const handleAddStudent = async (st: Student) => {
    try {
      await firestoreService.saveStudent(st);
    } catch (err) {
      console.error(err);
    }
  };

  const handleUpdateStudent = async (updatedSt: Student) => {
    try {
      await firestoreService.saveStudent(updatedSt);
      if (currentUser?.username === updatedSt.username) {
        setCurrentUser(updatedSt);
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleDeleteStudent = async (username: string) => {
    try {
      // 1. Delete Student account
      await firestoreService.deleteStudent(username);

      // 2. Clear Online status in real time
      await firestoreService.deleteOnlineUser(username);

      // 3. Clear/Hide related Submissions cascade to avoid dirty/orphan stats or duplicates
      const studentSubmissions = submissions.filter(sub => sub.studentId === username);
      if (studentSubmissions.length > 0) {
        // Delete matches in Central Cloud Firestore
        for (const sub of studentSubmissions) {
          await firestoreService.deleteSubmission(sub.id);
        }

        // Re-calculate and decrement affected exams' statistics counters
        const subCountsByExamId: Record<string, number> = {};
        for (const sub of studentSubmissions) {
          subCountsByExamId[sub.examId] = (subCountsByExamId[sub.examId] || 0) + 1;
        }

        for (const exam of exams) {
          const subsToRemove = subCountsByExamId[exam.id] || 0;
          if (subsToRemove > 0) {
            const newStudentCount = Math.max(0, (exam.studentCount || 0) - subsToRemove);
            const newSubmittedCount = Math.max(0, (exam.submittedCount || 0) - subsToRemove);
            await firestoreService.saveExam({
              ...exam,
              studentCount: newStudentCount,
              submittedCount: newSubmittedCount
            });
          }
        }
      }

      // 4. Force active tab/logout of this target user session if deleted on current machine
      if (currentUser?.username === username && currentRole === 'student') {
        setCurrentUser(null);
        setCurrentRole('guest');
        alert("Tài khoản của bạn đã bị Quản trị viên xóa khỏi máy chủ Đám mây trung tâm QNU!");
      }
    } catch (err) {
      console.error(err);
    }
  };

  // 4. Submission adding
  const handleAddSubmission = async (sub: Submission) => {
    try {
      await firestoreService.saveSubmission(sub);
      
      // Increment exam submission and participation counter on success
      const targetExam = exams.find(e => e.id === sub.examId);
      if (targetExam) {
        const payload = {
          ...targetExam,
          studentCount: (targetExam.studentCount || 0) + 1,
          submittedCount: (targetExam.submittedCount || 0) + 1
        };
        await firestoreService.saveExam(payload);
      }
    } catch (err) {
      console.error(err);
    }
  };

  const filteredSubmissionsByYear = selectedSchoolYear === 'all'
    ? submissions
    : submissions.filter(sub => getSchoolYear(sub.submittedAt) === selectedSchoolYear);

  const filteredSubmissions = selectedSubExamId === 'all'
    ? filteredSubmissionsByYear
    : filteredSubmissionsByYear.filter(sub => sub.examId === selectedSubExamId);

  const exportSubmissionsToExcel = () => {
    const headers = [
      "Mã nộp",
      "Mã sinh viên",
      "Sinh viên nộp",
      "Liên Chi hội",
      "Chi hội - Khóa - Lớp",
      "Năm học",
      "Kỳ thi",
      "Thời gian làm (phút)",
      "Điểm số",
      "Số câu đúng",
      "Tổng số câu",
      "Ngày giờ nộp"
    ];

    const rows = filteredSubmissions.map(sub => {
      const stud = students.find(s => s.username === sub.studentId);
      const branchCohortClass = stud ? `${stud.classBranch || ''} ${stud.cohort || ''}${stud.classGroup || ''}`.trim() : '';
      const facultyAssoc = stud?.facultyAssociation || '';

      // Tính số câu đúng và tổng số câu
      let totalQuestions = 0;
      let correctAnswers = 0;

      if (sub.examQuestions && sub.examQuestions.length > 0) {
        // Có snapshot câu hỏi
        totalQuestions = sub.examQuestions.length;
        correctAnswers = sub.examQuestions.filter(
          q => sub.answers[q.id] === q.correctOptionIndex
        ).length;
      } else {
        // Không có snapshot, tính từ exam config
        const examObj = exams.find(e => e.id === sub.examId);
        if (examObj) {
          if (examObj.questionSource === 'bank' && examObj.randomQuestionCount) {
            totalQuestions = examObj.randomQuestionCount;
          } else {
            totalQuestions = questions.filter(q => q.examId === sub.examId).length;
          }
          // Ước tính số câu đúng từ điểm
          if (totalQuestions > 0 && sub.totalPoints > 0) {
            correctAnswers = Math.round((sub.score / sub.totalPoints) * totalQuestions);
          }
        }
      }

      return [
        sub.id,
        sub.studentId,
        sub.studentName,
        facultyAssoc,
        branchCohortClass,
        getSchoolYear(sub.submittedAt),
        sub.examTitle,
        sub.durationUsed,
        sub.score,
        correctAnswers,
        totalQuestions,
        formatDateTimeToDDMMYY(sub.submittedAt)
      ];
    });

    const worksheet = XLSX.utils.aoa_to_sheet([headers, ...rows]);
    // Configure cell types to string for MSSV
    rows.forEach((row, rIdx) => {
      const mssvAddress = XLSX.utils.encode_cell({ r: rIdx + 1, c: 1 }); // col B
      if (worksheet[mssvAddress]) {
        worksheet[mssvAddress].t = 's';
      }
    });

    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, "Submissions");
    const selectedExamObj = exams.find(e => e.id === selectedSubExamId);
    const examSuffix = selectedExamObj ? `_${selectedExamObj.id}` : "_TatCaKyThi";
    const yearSuffix = selectedSchoolYear !== 'all' ? `_${selectedSchoolYear.replace(/\s+/g, '')}` : "_TatCaNamHoc";
    const filename = `QNU_NopBai${yearSuffix}${examSuffix}_${new Date().toISOString().slice(0, 10)}.xlsx`;
    XLSX.writeFile(workbook, filename);
  };

  const exportDetailedAnswersToExcel = () => {
    // Collect all unique questions for columns
    let examQuestions: Question[] = [];
    if (selectedSubExamId !== 'all') {
      const examObj = exams.find(e => e.id === selectedSubExamId);
      if (examObj) {
        if (examObj.questionSource === 'bank' && examObj.bankId) {
          examQuestions = questions.filter(q => q.bankId === examObj.bankId);
        } else {
          examQuestions = questions.filter(q => q.examId === examObj.id);
        }
      }
    } else {
      const questionIdsInSubmissions = new Set<string>();
      filteredSubmissions.forEach(sub => {
        if (sub.answers) {
          Object.keys(sub.answers).forEach(qid => questionIdsInSubmissions.add(qid));
        }
      });
      examQuestions = questions.filter(q => questionIdsInSubmissions.has(q.id));
    }

    const headers = [
      "Mã nộp",
      "Mã sinh viên",
      "Sinh viên nộp",
      "Liên Chi hội",
      "Chi hội - Khóa - Lớp",
      "Năm học",
      "Kỳ thi",
      "Điểm số",
      "Số câu đúng",
      "Tổng số câu",
      "Thời gian làm (phút)",
      "Ngày giờ nộp",
      ...examQuestions.map((q, idx) => `Câu ${idx + 1}: ${q.content.replace(/[\r\n;"]/g, ' ')}`)
    ];

    const rows = filteredSubmissions.map(sub => {
      const stud = students.find(s => s.username === sub.studentId);
      const branchCohortClass = stud ? `${stud.classBranch || ''} ${stud.cohort || ''}${stud.classGroup || ''}`.trim() : '';
      const facultyAssoc = stud?.facultyAssociation || '';

      // Tính số câu đúng và tổng số câu
      let totalQuestions = 0;
      let correctAnswers = 0;

      if (sub.examQuestions && sub.examQuestions.length > 0) {
        // Có snapshot câu hỏi
        totalQuestions = sub.examQuestions.length;
        correctAnswers = sub.examQuestions.filter(
          q => sub.answers[q.id] === q.correctOptionIndex
        ).length;
      } else {
        // Không có snapshot, tính từ exam config
        const examObj = exams.find(e => e.id === sub.examId);
        if (examObj) {
          if (examObj.questionSource === 'bank' && examObj.randomQuestionCount) {
            totalQuestions = examObj.randomQuestionCount;
          } else {
            totalQuestions = questions.filter(q => q.examId === sub.examId).length;
          }
          // Ước tính số câu đúng từ điểm
          if (totalQuestions > 0 && sub.totalPoints > 0) {
            correctAnswers = Math.round((sub.score / sub.totalPoints) * totalQuestions);
          }
        }
      }

      const baseRow = [
        sub.id,
        sub.studentId,
        sub.studentName,
        facultyAssoc,
        branchCohortClass,
        getSchoolYear(sub.submittedAt),
        sub.examTitle,
        sub.score,
        correctAnswers,
        totalQuestions,
        sub.durationUsed,
        formatDateTimeToDDMMYY(sub.submittedAt)
      ];

      const answerCols = examQuestions.map(q => {
        const studentAnsIdx = sub.answers ? sub.answers[q.id] : undefined;
        if (studentAnsIdx === undefined || studentAnsIdx === null) {
          return "Không trả lời / Chưa làm";
        }

        const optionLetter = String.fromCharCode(65 + studentAnsIdx);
        const optionText = q.options[studentAnsIdx] || "";
        const isCorrect = studentAnsIdx === q.correctOptionIndex;

        if (isCorrect) {
          return `Chọn [${optionLetter}] ${optionText.replace(/[\r\n;"]/g, ' ')} -> ĐÚNG`;
        } else {
          const correctLetter = String.fromCharCode(65 + q.correctOptionIndex);
          const correctText = q.options[q.correctOptionIndex] || "";
          return `Chọn [${optionLetter}] ${optionText.replace(/[\r\n;"]/g, ' ')} -> SAI (Đáp án đúng: [${correctLetter}] ${correctText.replace(/[\r\n;"]/g, ' ')})`;
        }
      });

      return [...baseRow, ...answerCols];
    });

    const worksheet = XLSX.utils.aoa_to_sheet([headers, ...rows]);
    // Configure MSSV column to string format to keep leading zeroes
    rows.forEach((row, rIdx) => {
      const mssvAddress = XLSX.utils.encode_cell({ r: rIdx + 1, c: 1 }); // col B
      if (worksheet[mssvAddress]) {
        worksheet[mssvAddress].t = 's';
      }
    });

    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, "Detailed Answers");
    const selectedExamObj = exams.find(e => e.id === selectedSubExamId);
    const examSuffix = selectedExamObj ? `_${selectedExamObj.id}` : "_TatCaKyThi";
    const yearSuffix = selectedSchoolYear !== 'all' ? `_${selectedSchoolYear.replace(/\s+/g, '')}` : "_TatCaNamHoc";
    const filename = `QNU_ChiTietDapAn${yearSuffix}${examSuffix}_${new Date().toISOString().slice(0, 10)}.xlsx`;
    XLSX.writeFile(workbook, filename);
  };

  return (
    <div className="min-h-screen bg-[#F1F5F9] text-slate-800 font-sans">
      
      {/* 🔴 GUEST PERSPECTIVE: AUTHENTICATION (LOGIN / REGISTER) */}
      {currentRole === 'guest' && (
        <>
          {authView === 'login' ? (
            <StudentLogin 
              onLoginSuccess={handleLoginSuccess} 
              onNavigateToRegister={() => setAuthView('register')} 
              students={students}
            />
          ) : (
            <StudentRegister 
              onRegisterSuccess={handleRegisterSuccess} 
              onNavigateToLogin={() => setAuthView('login')} 
              students={students}
            />
          )}
        </>
      )}

      {/* 🟢 STUDENT PERSPECTIVE: INTERACTIVE STUDENT DASHBOARD */}
      {currentRole === 'student' && currentUser && (
        <StudentDashboard 
          currentStudent={currentUser}
          exams={enrichedExams}
          questions={questions}
          submissions={submissions}
          onLogout={handleLogout}
          onUpdateProfile={handleUpdateStudent}
          onAddSubmission={handleAddSubmission}
          onlineUsers={onlineUsers}
          onModifyOnlineUser={saveOnlineUsers}
          banks={banks}
          students={students}
        />
      )}

      {/* 🔵 ADMIN PERSPECTIVE: SECURE DASHBOARD DESKTOP SHELL */}
      {currentRole === 'admin' && (
        <div className="flex h-screen overflow-hidden">
          
          {/* Main Sidebar Component */}
          <AdminSidebar 
            currentTab={adminTab} 
            onTabChange={setAdminTab} 
            onLogout={handleLogout} 
          />

          {/* Central Body Workspace wrapper */}
          <div className="flex-1 flex flex-col min-w-0 overflow-y-auto">
            
            {/* Upper Admin Header section (matches top screenshot exactly) */}
            <header className="h-16 bg-white border-b border-slate-200 flex items-center justify-between px-8 sticky top-0 z-20 shadow-sm shrink-0">
              <div className="flex items-center gap-3">
                <span className="font-semibold text-slate-800 text-xs capitalize">
                  {adminTab === 'tongquan' && 'Tổng quan hệ thống'}
                  {adminTab === 'kythi' && 'Quản lý danh lục cuộc thi'}
                  {adminTab === 'cauhoi' && 'Biên soạn ngân hàng câu hỏi'}
                  {adminTab === 'thisinh' && 'Quản lý tài khoản'}
                  {adminTab === 'nopbai' && 'Tổng hợp bài nộp'}
                  {adminTab === 'thongke' && 'Báo cáo & Theo dõi Real-time'}
                  {adminTab === 'taikhoan' && 'Hồ sơ tài khoản'}
                </span>
                {adminTab === 'thongke' && (
                  <span className="bg-green-100 text-green-700 text-[9px] font-bold px-2 py-0.5 rounded-full border border-green-200 uppercase tracking-tighter">Live</span>
                )}
              </div>

              {/* Admin profile hidden as requested */}
              <div className="flex items-center gap-4">
              </div>
            </header>

            {/* Render tab panel viewport */}
            <main className="p-6 w-full flex-1">
              {adminTab === 'tongquan' && (
                <AdminOverview 
                  exams={enrichedExams} 
                  submissions={submissions} 
                  students={students} 
                  onlineUsers={onlineUsers} 
                  onNavigateToTab={setAdminTab}
                />
              )}

              {adminTab === 'kythi' && (
                <AdminExams 
                  exams={enrichedExams} 
                  onAddExam={handleAddExam} 
                  onUpdateExam={handleUpdateExam} 
                  onDeleteExam={handleDeleteExam} 
                  banks={banks}
                  questions={questions}
                />
              )}

              {adminTab === 'cauhoi' && (
                <AdminQuestions 
                  exams={enrichedExams}
                  questions={questions}
                  onAddQuestion={handleAddQuestion}
                  onAddQuestions={handleAddQuestions}
                  onUpdateQuestion={handleUpdateQuestion}
                  onDeleteQuestion={handleDeleteQuestion}
                  banks={banks}
                  onUpdateBanks={saveBanks}
                  onDeleteBank={handleDeleteBank}
                />
              )}

              {adminTab === 'thisinh' && (
                <AdminStudents 
                  students={students}
                  onAddStudent={handleAddStudent}
                  onUpdateStudent={handleUpdateStudent}
                  onDeleteStudent={handleDeleteStudent}
                />
              )}

              {adminTab === 'nopbai' && (
                <div className="bg-white rounded-xl border border-slate-100 shadow-sm overflow-hidden p-5 space-y-4 text-xs">
                  <div className="border-b border-slate-100 pb-3 flex flex-col md:flex-row md:justify-between md:items-center gap-3 bg-white">
                    <div>
                      <h3 className="font-display font-extrabold text-sm text-slate-800">Biên bản theo dõi nộp bài trực tuyến</h3>
                      <p className="text-slate-400 text-[11px] mt-0.5">Theo dõi và quản lý danh sách sinh viên đã hoàn thành bài thi trên hệ thống Hội Sinh viên Việt Nam Trường Đại học Quy Nhơn.</p>
                    </div>
                    
                    <div className="flex flex-wrap items-center gap-3 self-end md:self-auto">
                      {/* Academic Year Filter */}
                      <div className="flex items-center gap-2">
                        <span className="text-slate-500 font-bold whitespace-nowrap">Lọc năm học:</span>
                        <select
                          value={selectedSchoolYear}
                          onChange={(e) => setSelectedSchoolYear(e.target.value)}
                          className="bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-1.5 text-slate-700 font-semibold focus:outline-none focus:ring-1 focus:ring-blue-550 cursor-pointer text-[11px]"
                        >
                          <option value="all">--- Tất cả năm học ---</option>
                          {Array.from(
                            new Set([
                              getCurrentSchoolYear(),
                              "Năm học 2025-2026",
                              "Năm học 2026-2027",
                              ...submissions.map(sub => getSchoolYear(sub.submittedAt))
                            ])
                          )
                            .filter(y => y !== "Không xác định")
                            .sort((a, b) => b.localeCompare(a))
                            .map(year => (
                              <option key={year} value={year}>
                                {year}
                              </option>
                            ))
                          }
                        </select>
                      </div>

                      {/* Filter element */}
                      <div className="flex items-center gap-2">
                        <span className="text-slate-500 font-bold whitespace-nowrap">Lọc cuộc thi:</span>
                        <select
                          value={selectedSubExamId}
                          onChange={(e) => setSelectedSubExamId(e.target.value)}
                          className="bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-1.5 text-slate-700 font-semibold focus:outline-none focus:ring-1 focus:ring-blue-550 cursor-pointer text-[11px]"
                        >
                          <option value="all">--- Tất cả cuộc thi ---</option>
                          {exams.map(exam => (
                            <option key={exam.id} value={exam.id}>
                              {exam.title}
                            </option>
                          ))}
                        </select>
                      </div>

                      {filteredSubmissions.length > 0 && (
                        <div className="flex flex-wrap items-center gap-3">
                          <button
                            onClick={exportSubmissionsToExcel}
                            className="bg-emerald-600 hover:bg-emerald-700 text-white font-semibold py-1.5 px-3 rounded-xl text-[11px] flex items-center gap-1.5 shadow transition-all duration-150 active:scale-98 cursor-pointer"
                          >
                            <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2.5">
                              <path strokeLinecap="round" strokeLinejoin="round" d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                            </svg>
                            Xuất Excel danh sách
                          </button>

                          <button
                            onClick={exportDetailedAnswersToExcel}
                            className="bg-blue-600 hover:bg-blue-700 text-white font-semibold flex items-center gap-1.5 py-1.5 px-3 rounded-xl text-[11px] shadow transition duration-150 active:scale-98 cursor-pointer"
                            title="Xuất file Excel chứa chi tiết câu trả lời của từng sinh viên cho toàn bộ câu hỏi trong đề"
                          >
                            <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2.5">
                              <path strokeLinecap="round" strokeLinejoin="round" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                            </svg>
                            Xuất Excel cùng trên 1 dòng
                          </button>
                        </div>
                      )}
                    </div>
                  </div>

                  <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse">
                      <thead>
                        <tr className="bg-slate-50 border-b border-slate-150 text-slate-500 font-bold uppercase tracking-wider">
                          <th className="py-2.5 px-4">Mã nộp</th>
                          <th className="py-2.5 px-4">Sinh viên nộp</th>
                          <th className="py-2.5 px-4">Đề kiểm tra</th>
                          <th className="py-2.5 px-4 text-center">Thời gian làm</th>
                          <th className="py-2.5 px-4 text-center">Điểm số</th>
                          <th className="py-2.5 px-4 text-right">Ngày giờ nộp</th>
                          <th className="py-2.5 px-4 text-center">Xóa bỏ</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 font-semibold text-slate-700">
                        {filteredSubmissions.length === 0 ? (
                          <tr>
                            <td colSpan={7} className="py-8 text-center text-slate-400">
                              Không tìm thấy biên bản nộp bài trực tuyến nào phù hợp.
                            </td>
                          </tr>
                        ) : (
                          filteredSubmissions.map(sub => (
                            <tr key={sub.id} className="hover:bg-slate-50/10 transition-colors">
                              <td className="py-3 px-4 font-mono text-slate-400 text-[11px] font-bold">{sub.id}</td>
                              <td className="py-3 px-4 space-y-0.5">
                                <span className="font-bold text-slate-800 block text-[11px]">{sub.studentName}</span>
                                <div className="text-[10px] text-slate-405 font-mono flex items-center gap-2">
                                  <span>MSSV: {sub.studentId}</span>
                                  {(() => {
                                    const stud = students.find(s => s.username === sub.studentId);
                                    if (!stud) return null;
                                    const branchCohortClass = `${stud.classBranch || ''} ${stud.cohort || ''}${stud.classGroup || ''}`.trim();
                                    return branchCohortClass ? (
                                      <span className="text-[9px] text-blue-700 bg-blue-50 px-1 py-0.2 rounded border border-blue-105 font-semibold">
                                        {branchCohortClass}
                                      </span>
                                    ) : null;
                                  })()}
                                </div>
                                {(() => {
                                  const stud = students.find(s => s.username === sub.studentId);
                                  return stud?.facultyAssociation ? (
                                    <span className="block text-[9px] text-slate-400">
                                      {stud.facultyAssociation}
                                    </span>
                                  ) : null;
                                })()}
                              </td>
                              <td className="py-3 px-4 font-bold text-slate-700">{sub.examTitle}</td>
                              <td className="py-3 px-4 text-center font-mono text-slate-550 bg-slate-50/30">{formatDurationToMMSS(sub.durationUsed)}</td>
                              <td className="py-3 px-4 text-center">
                                <span className="font-mono font-extrabold text-blue-600 bg-blue-50 px-2 py-0.5 rounded text-[11px]">
                                  {sub.score}/{sub.totalPoints ?? 10}
                                </span>
                              </td>
                              <td className="py-3 px-4 text-right text-slate-400 font-mono text-[10px]">{formatDateTimeToDDMMYY(sub.submittedAt)}</td>
                              <td className="py-3 px-4 text-center">
                                <button
                                  onClick={() => {
                                    if (confirm("Bạn có chắc chắn muốn xóa bài thi đã nộp này khỏi hệ thống?")) {
                                      const updated = submissions.filter(s => s.id !== sub.id);
                                      saveSubmissions(updated);
                                      firestoreService.deleteSubmission(sub.id);
                                    }
                                  }}
                                  className="text-red-500 hover:text-red-700 p-1 hover:bg-red-50 rounded transition"
                                  title="Xóa biên bản nộp bài"
                                >
                                  <Trash2 className="w-4 h-4" />
                                </button>
                              </td>
                            </tr>
                          ))
                        )}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

              {adminTab === 'thongke' && (
                <AdminRealtime 
                  onlineUsers={onlineUsers}
                  submissions={submissions}
                  students={students}
                  exams={enrichedExams}
                  onAddSubmission={handleAddSubmission}
                  onModifyOnlineUser={saveOnlineUsers}
                />
              )}

              {adminTab === 'taikhoan' && (
                <div className="bg-white p-6 rounded-xl border border-slate-100 shadow-sm w-full space-y-4 text-xs text-slate-700 font-medium animate-fade-in">
                  <h3 className="font-display font-extrabold text-sm text-slate-800">Cập nhật tài khoản Admin Hội Sinh viên QNU</h3>
                  <p className="text-slate-400 text-[11px]">Cấu hình thông tin đăng nhập cấp cao cho phân hệ Quản trị viên</p>

                  <div className="space-y-3.5 pt-2">
                    <div>
                      <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">Email quản trị</label>
                      <input
                        type="text"
                        disabled
                        value="hoisinhvien@qnu.edu.vn"
                        className="w-full px-3 py-1.5 border border-slate-200 bg-slate-50 text-slate-500 rounded-lg focus:outline-none"
                      />
                    </div>

                    <div>
                      <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">Tên hiển thị</label>
                      <input
                        type="text"
                        defaultValue="Admin Hội Sinh viên QNU"
                        className="w-full px-3 py-1.5 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500/20"
                      />
                    </div>

                    <div>
                      <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">Mật khẩu hiện tại</label>
                      <input
                        type="password"
                        placeholder="••••••"
                        className="w-full px-3 py-1.5 border border-slate-200 rounded-lg font-mono focus:outline-none focus:ring-2 focus:ring-blue-500/20"
                      />
                    </div>

                    <div>
                      <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">Mật khẩu mới</label>
                      <input
                        type="password"
                        placeholder="••••••"
                        className="w-full px-3 py-1.5 border border-slate-200 rounded-lg font-mono focus:outline-none focus:ring-2 focus:ring-blue-500/20"
                      />
                    </div>

                    <div>
                      <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">Xác nhận mật khẩu mới</label>
                      <input
                        type="password"
                        placeholder="••••••"
                        className="w-full px-3 py-1.5 border border-slate-200 rounded-lg font-mono focus:outline-none focus:ring-2 focus:ring-blue-500/20"
                      />
                    </div>

                    <button
                      onClick={() => alert("Thông tin cấp tài khoản Admin đã được ghi nhận lưu trữ tạm thời!")}
                      className="bg-blue-600 hover:bg-blue-700 text-white font-bold py-1.5 px-4 rounded-lg shadow-sm transition cursor-pointer"
                    >
                      Lưu thay đổi
                    </button>
                  </div>
                </div>
              )}
            </main>

          </div>

        </div>
      )}

    </div>
  );
}
