import React, { useState, useEffect, useMemo } from 'react';
import { OnlineUser, Submission, Student, Exam } from '../types';
import * as XLSX from 'xlsx';
import { formatDateTimeToDDMMYY, getLocalCurrentDateTimeString, formatDurationToMMSS } from '../utils';
import { 
  Users, 
  Activity, 
  MonitorPlay, 
  RefreshCw, 
  Download, 
  FileSpreadsheet, 
  Printer, 
  Volume2, 
  Award, 
  Clock, 
  Search, 
  ChevronRight,
  TrendingUp,
  Flame
} from 'lucide-react';
import { MAJORS, FACULTY_ASSOCIATIONS, ACADEMIC_YEARS, CONTEST_TYPES } from '../data';

interface AdminRealtimeProps {
  onlineUsers: OnlineUser[];
  submissions: Submission[];
  students: Student[];
  exams: Exam[];
  onAddSubmission: (sub: Submission) => void;
  onModifyOnlineUser: (updates: OnlineUser[]) => void;
}

export default function AdminRealtime({ 
  onlineUsers, 
  submissions, 
  students, 
  exams, 
  onAddSubmission, 
  onModifyOnlineUser 
}: AdminRealtimeProps) {
  
  const [simulationActive, setSimulationActive] = useState(false);
  const [localOnlineUsers, setLocalOnlineUsers] = useState<OnlineUser[]>([]);
  const [liveLogs, setLiveLogs] = useState<string[]>([
    "[12:01:02] Hệ thống thi trực tuyến QNU đã sẳn sàng.",
    "[12:01:05] Khởi động trình theo dõi thời gian thực (Real-time).",
    "[12:01:30] Thí sinh Nguyễn Văn An vừa đăng nhập hệ thống.",
    "[12:01:38] Thí sinh Trần Thị Thanh Thảo bắt đầu làm bài 'Tập huấn cán bộ Đoàn'."
  ]);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedYear, setSelectedYear] = useState<string>('2025-2026');
  const [selectedType, setSelectedType] = useState<string>('Tất cả');
  const [selectedExamId, setSelectedExamId] = useState<string>('Tất cả');

  // Bộ lọc cho thống kê Liên Chi hội
  const [facSelectedYear, setFacSelectedYear] = useState<string>('2025-2026');
  const [facSelectedExamId, setFacSelectedExamId] = useState<string>('Tất cả');

  // Bộ lọc thống kê cho tất cả thí sinh đã thi
  const [candSearch, setCandSearch] = useState('');
  const [candFaculty, setCandFaculty] = useState('Tất cả');
  const [candStatus, setCandStatus] = useState('Tất cả');
  const [candExamId, setCandExamId] = useState('Tất cả');

  // Real-time local state syncing from Firestore prop, letting local tick proceed
  useEffect(() => {
    setLocalOnlineUsers(prev => {
      return onlineUsers.map(u => {
        const existing = prev.find(p => p.username === u.username);
        if (u.status === 'Đang làm bài' && u.timeLeft !== undefined) {
          return {
            ...u,
            timeLeft: existing && existing.timeLeft !== undefined && existing.status === 'Đang làm bài'
              ? Math.min(u.timeLeft, existing.timeLeft)
              : u.timeLeft
          };
        }
        return u;
      });
    });
  }, [onlineUsers]);

  // Real-time cascade: Automatically exclude data from any accounts deleted from account management
  const validOnlineUsers = useMemo(() => {
    return localOnlineUsers.filter(user => students.some(s => s.username === user.username));
  }, [localOnlineUsers, students]);

  const validSubmissions = useMemo(() => {
    return submissions.filter(sub => students.some(s => s.username === sub.studentId));
  }, [submissions, students]);

  const latestExam = useMemo(() => {
    if (!exams || exams.length === 0) return null;
    return [...exams].sort((a, b) => {
      const timeA = a.startTime || '';
      const timeB = b.startTime || '';
      return timeB.localeCompare(timeA);
    })[0];
  }, [exams]);

  const latestExamTitle = latestExam ? latestExam.title : "Tìm hiểu Nghị quyết Đại hội Đoàn toàn quốc";
  const defaultYear = latestExam ? (latestExam.academicYear || "2025-2026") : "2025-2026";

  // Dynamic set of all contest types (including both pre-defined and custom-typed)
  const dynamicContestTypes = Array.from(new Set([
    ...CONTEST_TYPES,
    ...exams.map(e => e.contestType).filter(Boolean) as string[]
  ]));

  // Exams that match the current year and category filters
  const filteredExamsForSelect = exams.filter(exam => {
    const examYear = exam.academicYear || '2025-2026';
    const examType = exam.contestType || 'Chính trị - Pháp luật';
    const matchesYear = selectedYear === 'Tất cả' || examYear === selectedYear;
    const matchesType = selectedType === 'Tất cả' || examType === selectedType;
    return matchesYear && matchesType;
  });

  // Exams that match the faculty selected year filter
  const filteredExamsForFacultySelect = exams.filter(exam => {
    const examYear = exam.academicYear || '2025-2026';
    return facSelectedYear === 'Tất cả' || examYear === facSelectedYear;
  });

  // Reset selected exam if the filtered list no longer contains it
  useEffect(() => {
    if (selectedExamId !== 'Tất cả') {
      const isStillAvailable = filteredExamsForSelect.some(e => e.id === selectedExamId);
      if (!isStillAvailable) {
        setSelectedExamId('Tất cả');
      }
    }
  }, [selectedYear, selectedType]);

  // Reset selected faculty exam if the filtered list no longer contains it
  useEffect(() => {
    if (facSelectedExamId !== 'Tất cả') {
      const isStillAvailable = filteredExamsForFacultySelect.some(e => e.id === facSelectedExamId);
      if (!isStillAvailable) {
        setFacSelectedExamId('Tất cả');
      }
    }
  }, [facSelectedYear]);

  // Set default filters to latest academic year and latest exam on load
  useEffect(() => {
    if (exams.length > 0) {
      const sorted = [...exams].sort((a, b) => b.startTime.localeCompare(a.startTime));
      if (sorted.length > 0) {
        setSelectedYear(sorted[0].academicYear || '2025-2026');
        setSelectedExamId(sorted[0].id);
        setFacSelectedYear(sorted[0].academicYear || '2025-2026');
        setFacSelectedExamId(sorted[0].id);
      }
    }
  }, [exams]);

  // Filter and rank leaderboard calculation
  const filteredSubmissions = validSubmissions.filter(sub => {
    const exam = exams.find(e => e.id === sub.examId);
    const examYear = exam?.academicYear || '2025-2026';
    const examType = exam?.contestType || 'Chính trị - Pháp luật';

    const matchesYear = selectedYear === 'Tất cả' || examYear === selectedYear;
    const matchesType = selectedType === 'Tất cả' || examType === selectedType;
    const matchesExam = selectedExamId === 'Tất cả' || sub.examId === selectedExamId;

    return matchesYear && matchesType && matchesExam;
  });

  const leaderBoard = [...filteredSubmissions]
    .sort((a, b) => {
      if (b.score !== a.score) {
        return b.score - a.score; // Higher score first
      }
      return a.durationUsed - b.durationUsed; // Faster duration first if tied
    });

  // Countdowns for student remains (simulated clock tick)
  useEffect(() => {
    const timer = setInterval(() => {
      setLocalOnlineUsers(prev => {
        let hasChanges = false;
        const next = prev.map(user => {
          if (user.status === 'Đang làm bài' && user.timeLeft && user.timeLeft > 1) {
            hasChanges = true;
            return { ...user, timeLeft: user.timeLeft - 1 };
          } else if (user.status === 'Đang làm bài' && user.timeLeft === 1) {
            hasChanges = true;
            // Trigger a simulated finish for this user!
            handleSimulateSubmit(user.username, user.fullName, user.major, user.activeExamId || latestExam?.id || 'default_exam', user.activeExamTitle || latestExam?.title || 'Khảo sát');
            
            // Sync status directly to remote database
            const updatedUser = { ...user, status: 'Đã hoàn thành' as const, timeLeft: 0 };
            const others = onlineUsers.filter(u => u.username !== user.username);
            onModifyOnlineUser([...others, updatedUser]);

            return updatedUser;
          }
          return user;
        });
        return hasChanges ? next : prev;
      });
    }, 1000);

    return () => clearInterval(timer);
  }, [onlineUsers, latestExam]);

  // Simulated live event producer loop
  useEffect(() => {
    if (!simulationActive) return;

    const interval = setInterval(() => {
      // Pick random action: 1) fresh log, 2) student logs in, 3) student takes exam, 4) student submits
      const actions = ['login', 'start_exam', 'answer_quick', 'submit'];
      const chosen = actions[Math.floor(Math.random() * actions.length)];
      
      const namesList = [
        "Hoàng Minh Hiếu", "Nguyễn Mỹ Duyên", "Bùi Duy Phước", "Phan Gia Khánh", 
        "Lê Quỳnh Anh", "Trương Bá Phong", "Cao Hoài Nam", "Vũ Nhật Linh"
      ];
      const randomName = namesList[Math.floor(Math.random() * namesList.length)];
      const randomId = "2251150" + Math.floor(Math.random() * 900 + 100);
      const randomMajor = MAJORS[Math.floor(Math.random() * MAJORS.length)];

      const tNow = new Date().toLocaleTimeString();
      const tNowFull = getLocalCurrentDateTimeString();

      if (chosen === 'login') {
        const isAlready = onlineUsers.some(u => u.fullName === randomName);
        if (!isAlready) {
          const newUser: OnlineUser = {
            username: randomId,
            fullName: randomName,
            major: randomMajor,
            status: 'Mới đăng nhập',
            lastActive: tNowFull
          };
          onModifyOnlineUser([...onlineUsers, newUser]);
          setLiveLogs(prev => [`[${tNow}] Thí sinh ${randomName} (${randomId}) mới đăng nhập hệ thống.`, ...prev.slice(0, 15)]);
        }
      } else if (chosen === 'start_exam') {
        // change an idle user to testing
        const idles = onlineUsers.filter(u => u.status === 'Mới đăng nhập' || u.status === 'Đang xem danh sách');
        if (idles.length > 0) {
          const target = idles[Math.floor(Math.random() * idles.length)];
          const randomExam = exams[Math.floor(Math.random() * exams.length)];
          
          const updated = onlineUsers.map(u => {
            if (u.username === target.username) {
              return {
                ...u,
                status: 'Đang làm bài' as const,
                activeExamId: randomExam.id,
                activeExamTitle: randomExam.title,
                timeLeft: randomExam.duration * 60,
                lastActive: tNowFull
              };
            }
            return u;
          });
          onModifyOnlineUser(updated);
          setLiveLogs(prev => [`[${tNow}] Thí sinh ${target.fullName} bắt đầu làm bài thi '${randomExam.title}'.`, ...prev.slice(0, 15)]);
        }
      } else if (chosen === 'submit') {
        // find someone currently taking test and submit
        const testings = onlineUsers.filter(u => u.status === 'Đang làm bài');
        if (testings.length > 0) {
          const target = testings[Math.floor(Math.random() * testings.length)];
          handleSimulateSubmit(target.username, target.fullName, target.major, target.activeExamId || latestExam?.id || 'default_exam', target.activeExamTitle || latestExam?.title || 'Khảo sát');
          
          const updated = onlineUsers.map(u => {
            if (u.username === target.username) {
              return { ...u, status: 'Đã hoàn thành' as const, timeLeft: 0, lastActive: tNowFull };
            }
            return u;
          });
          onModifyOnlineUser(updated);
        }
      } else {
        // Just intermediate log of answering
        const testings = onlineUsers.filter(u => u.status === 'Đang làm bài');
        if (testings.length > 0) {
          const target = testings[Math.floor(Math.random() * testings.length)];
          setLiveLogs(prev => [`[${tNow}] Thí sinh ${target.fullName} vừa trả lời thành công một câu hỏi.`, ...prev.slice(0, 15)]);
        }
      }

    }, 4500); // Trigger every 4.5s

    return () => clearInterval(interval);
  }, [simulationActive, onlineUsers, exams]);

  // Submit trigger helper
  const handleSimulateSubmit = (id: string, name: string, majorStr: string, examId: string, examTitle: string) => {
    const tNow = new Date().toLocaleTimeString();
    const tNowFull = getLocalCurrentDateTimeString();
    
    // Find exam properties to generate realistic dynamic scores and thresholds
    const exam = exams.find(e => e.id === examId);
    const totalPoints = exam ? exam.totalPoints : 10;
    
    // Generate simulated score between 60% and 100% of the exam's total points
    const minPct = 0.6;
    const maxPct = 1.0;
    const scoreVal = (Math.random() * (maxPct - minPct) + minPct) * totalPoints;
    const mockScore = Number(scoreVal.toFixed(1));
    
    // Dynamic passing status check
    let passFlag = mockScore >= (totalPoints / 2);
    if (exam) {
      const qCount = exam.randomQuestionCount || 15;
      const passCount = exam.passQuestionCount !== undefined && exam.passQuestionCount > 0
        ? exam.passQuestionCount
        : Math.ceil(qCount / 2);
      const pointsPerQuestion = totalPoints / qCount;
      const correctEstimate = Math.round(mockScore / pointsPerQuestion);
      passFlag = correctEstimate >= passCount;
    }

    // Add real submission
    const newSub: Submission = {
      id: `SUB_SIM_${Date.now()}`,
      examId: examId,
      examTitle: examTitle,
      studentId: id,
      studentName: name,
      studentMajor: majorStr,
      score: mockScore,
      totalPoints: totalPoints,
      submittedAt: tNowFull,
      durationUsed: Math.floor(Math.random() * 5 + 5),
      answers: {},
      isPassed: passFlag
    };

    onAddSubmission(newSub);
    setLiveLogs(prev => [`[${tNow}] Thí sinh ${name} đã HOÀN THÀNH bài thi '${examTitle}' - Điểm: ${mockScore}/${totalPoints}.`, ...prev.slice(0, 15)]);
  };

  // Helper to get faculty department of a student, resolving default if missing
  const getStudentFaculty = (studentId: string, studentMajor: string): string => {
    const student = students.find(s => s.username === studentId);
    if (student?.facultyAssociation) return student.facultyAssociation;
    
    // Fallback dictionary based on major
    const majorLower = (studentMajor || "").toLowerCase();
    if (majorLower.includes("công nghệ") || majorLower.includes("phần mềm") || majorLower.includes("it")) {
      return "LCH Khoa Công nghệ thông tin";
    }
    if (majorLower.includes("quản trị") || majorLower.includes("kế toán") || majorLower.includes("kinh tế") || majorLower.includes("tài chính") || majorLower.includes("doanh")) {
      return "LCH Khoa Tài chính - Ngân hàng và Quản trị Kinh doanh";
    }
    if (majorLower.includes("toán") || majorLower.includes("thống kê")) {
      return "LCH Khoa Toán và Thống kê";
    }
    if (majorLower.includes("ngoại ngữ") || majorLower.includes("tiếng anh")) {
      return "LCH Khoa Ngoại ngữ";
    }
    if (majorLower.includes("sư phạm")) {
      return "LCH Khoa Sư phạm";
    }
    if (majorLower.includes("thể chất")) {
      return "LCH Giáo dục Thể chất";
    }
    return "LCH Khoa Công nghệ thông tin"; // Safe default
  };

  const handleExportFacultyCSV = () => {
    const headers = [
      'STT',
      'Tên Liên Chi hội',
      'Số SV đăng ký',
      'Số SV tham gia thi',
      'Số bài thi nộp',
      'Điểm trung bình',
      'Số lượt đạt (>=5.0)',
      'Tỷ lệ đạt (%)',
      'Trạng thái'
    ];
    
    const rows = facultyStats.map((fac, idx) => {
      const isParticipated = fac.submissions > 0 ? "Đã tham gia" : "Chưa tham gia";
      return [
        idx + 1,
        fac.name,
        fac.registered,
        fac.participated,
        fac.submissions,
        fac.avgScore,
        fac.passCount || 0,
        `${fac.passPercent}%`,
        isParticipated
      ];
    });

    const chosenExamObj = exams.find(e => e.id === facSelectedExamId);
    const chosenExamTitle = facSelectedExamId === 'Tất cả' ? 'Tất cả cuộc thi' : (chosenExamObj?.title || '');

    const metaRows = [
      ["BÁO CÁO THỐNG KÊ CHI TIẾT THAM GIA THI CỦA CÁC LIÊN CHI HỘI"],
      [`Năm học hiện tại: ${facSelectedYear}`],
      [`Cuộc thi mới nhất: ${chosenExamTitle}`],
      []
    ];

    const worksheet = XLSX.utils.aoa_to_sheet([...metaRows, headers, ...rows]);
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, "LCH Report");
    XLSX.writeFile(workbook, `bao_cao_lch_qnu_${facSelectedYear}_${facSelectedExamId}.xlsx`);
  };

  // Plain-text Excel exporter for reporting
  const handleExportCSV = (table: 'scoreboard' | 'submissions') => {
    let headers: string[] = [];
    let rows: any[][] = [];

    if (table === 'scoreboard') {
      headers = ['Xếp hạng', 'MSSV', 'Họ tên', 'Liên Chi hội', 'Chi hội - Khóa - Lớp', 'Chi hội', 'Tên cuộc thi', 'Điểm số', 'Thời gian nộp'];
      const board = [...filteredSubmissions].sort((a,b) => b.score - a.score);
      rows = board.map((sub, index) => {
        const stud = students.find(s => s.username === sub.studentId);
        const branchCohortClass = stud ? `${stud.classBranch || ''} ${stud.cohort || ''}${stud.classGroup || ''}`.trim() : '';
        const facultyAssoc = stud?.facultyAssociation || '';
        return [
          index + 1,
          sub.studentId,
          sub.studentName,
          facultyAssoc,
          branchCohortClass,
          sub.studentMajor,
          sub.examTitle,
          `${sub.score}/${sub.totalPoints ?? 10}`,
          formatDateTimeToDDMMYY(sub.submittedAt)
        ];
      });
    } else {
      headers = ['Mã nộp bài', 'MSSV', 'Tên sinh viên', 'Liên Chi hội', 'Chi hội - Khóa - Lớp', 'Chi hội', 'Đề thi', 'Điểm', 'Thời lượng (phút)', 'Nộp lúc'];
      rows = submissions.map(sub => {
        const stud = students.find(s => s.username === sub.studentId);
        const branchCohortClass = stud ? `${stud.classBranch || ''} ${stud.cohort || ''}${stud.classGroup || ''}`.trim() : '';
        const facultyAssoc = stud?.facultyAssociation || '';
        return [
          sub.id,
          sub.studentId,
          sub.studentName,
          facultyAssoc,
          branchCohortClass,
          sub.studentMajor,
          sub.examTitle,
          sub.score,
          sub.durationUsed,
          formatDateTimeToDDMMYY(sub.submittedAt)
        ];
      });
    }

    const worksheet = XLSX.utils.aoa_to_sheet([headers, ...rows]);
    // Configure MSSV column to string format to keep leading zeroes
    rows.forEach((row, rIdx) => {
      const mssvColIndex = 1; 
      const mssvAddress = XLSX.utils.encode_cell({ r: rIdx + 1, c: mssvColIndex });
      if (worksheet[mssvAddress]) {
        worksheet[mssvAddress].t = 's';
      }
    });

    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, "Report");
    XLSX.writeFile(workbook, `bao_cao_qnu_${table}_2026.xlsx`);
  };

  const handlePrintPDF = () => {
    window.print();
  };

  const activeTestingCount = validOnlineUsers.filter(u => u.status === 'Đang làm bài').length;

  // Faculty stats computation filtered by the selected academic year and chosen exam
  const facultyStats = useMemo(() => {
    return FACULTY_ASSOCIATIONS.map(faculty => {
      const studentsInFaculty = students.filter(s => {
        const studentFaculty = s.facultyAssociation || getStudentFaculty(s.username, s.major);
        return studentFaculty === faculty;
      });

      const subsInFaculty = validSubmissions.filter(sub => {
        const matchFaculty = getStudentFaculty(sub.studentId, sub.studentMajor) === faculty;
        if (!matchFaculty) return false;

        // Filter by selected academic year for Faculty Statistics
        if (facSelectedYear !== 'Tất cả') {
          const subExam = exams.find(e => e.id === sub.examId);
          const subYear = subExam?.academicYear || '2025-2026';
          if (subYear !== facSelectedYear) return false;
        }

        // Filter by selected exam id for Faculty Statistics
        if (facSelectedExamId !== 'Tất cả') {
          if (sub.examId !== facSelectedExamId) return false;
        }

        return true;
      });

      const uniqueParticipated = new Set(subsInFaculty.map(s => s.studentId)).size;
      
      const totalScore = subsInFaculty.reduce((acc, curr) => acc + curr.score, 0);
      const avgScore = subsInFaculty.length > 0 ? (totalScore / subsInFaculty.length).toFixed(1) : '—';
      const passCount = subsInFaculty.filter(s => s.score >= 5).length;
      const passPercent = subsInFaculty.length > 0 ? ((passCount / subsInFaculty.length) * 100).toFixed(0) : '0';

      return {
        name: faculty,
        registered: studentsInFaculty.length,
        participated: uniqueParticipated,
        submissions: subsInFaculty.length,
        avgScore,
        passCount,
        passPercent,
        hasParticipated: subsInFaculty.length > 0
      };
    });
  }, [students, validSubmissions, exams, facSelectedYear, facSelectedExamId]);

  const totalParticipatedFaculties = facultyStats.filter(f => f.hasParticipated).length;

  // Thống kê tất cả các thí sinh đã thi
  const candidateStats = useMemo(() => {
    const candidateMap: { 
      [id: string]: {
        studentId: string;
        studentName: string;
        subs: Submission[];
      }
    } = {};

    const relevantSubmissions = candExamId === 'Tất cả'
      ? validSubmissions
      : validSubmissions.filter(sub => sub.examId === candExamId);

    relevantSubmissions.forEach(sub => {
      const id = sub.studentId;
      if (!candidateMap[id]) {
        candidateMap[id] = {
          studentId: id,
          studentName: sub.studentName,
          subs: []
        };
      }
      candidateMap[id].subs.push(sub);
    });

    return Object.values(candidateMap).map(cand => {
      const stud = students.find(s => s.username === cand.studentId);
      const name = stud?.fullName || cand.studentName;
      const faculty = stud?.facultyAssociation || getStudentFaculty(cand.studentId, stud?.major || cand.subs[0]?.studentMajor || '');
      const classGroupStr = stud ? `${stud.classBranch || ''} ${stud.cohort || ''}${stud.classGroup || ''}`.trim() : '';
      const studentMajor = stud?.major || cand.subs[0]?.studentMajor || '';
      
      const uniqueExamsCount = new Set(cand.subs.map(s => s.examId)).size;
      const totalRuns = cand.subs.length;
      
      // Track candidate's highest performing submission to correctly represent score & total points limits
      const bestSub = cand.subs.reduce((best, curr) => {
        if (!best) return curr;
        if (curr.score > best.score) return curr;
        if (curr.score === best.score && curr.durationUsed < best.durationUsed) return curr;
        return best;
      }, null as Submission | null);

      const maxScore = bestSub ? bestSub.score : 0;
      const totalPoints = bestSub ? (bestSub.totalPoints ?? 10) : 10;
      
      const scores = cand.subs.map(s => s.score);
      const avgScore = totalRuns > 0 ? (scores.reduce((a, b) => a + b, 0) / totalRuns).toFixed(2) : '0.00';
      
      // Determine if they passed any exam based on actual exam bounds
      const isPassed = cand.subs.some(s => {
        if (s.isPassed === true) return true;
        const ex = exams.find(e => e.id === s.examId);
        if (ex) {
          const qCount = s.answers ? Object.keys(s.answers).length : (ex.randomQuestionCount || 10);
          const threshold = ex.passQuestionCount !== undefined && ex.passQuestionCount > 0
            ? ex.passQuestionCount
            : Math.ceil(qCount / 2);
          const pointsPerQuestion = (s.totalPoints ?? ex.totalPoints ?? 10) / qCount;
          const correctEstimate = Math.round(s.score / (pointsPerQuestion || 1.0));
          return correctEstimate >= threshold;
        }
        return s.score >= (s.totalPoints ? s.totalPoints / 2 : 5);
      });

      return {
        studentId: cand.studentId,
        studentName: name,
        faculty,
        classGroupStr,
        studentMajor,
        uniqueExamsCount,
        totalRuns,
        maxScore,
        totalPoints,
        avgScore,
        isPassed
      };
    });
  }, [validSubmissions, students, candExamId]);

  const filteredCandidateStats = useMemo(() => {
    return candidateStats.filter(cand => {
      const matchesSearch = cand.studentId.toLowerCase().includes(candSearch.toLowerCase()) || 
                            cand.studentName.toLowerCase().includes(candSearch.toLowerCase());
      
      const matchesFaculty = candFaculty === 'Tất cả' || cand.faculty === candFaculty;
      
      let matchesStatus = true;
      if (candStatus === 'Đạt') {
        matchesStatus = cand.isPassed;
      } else if (candStatus === 'Chưa đạt') {
        matchesStatus = !cand.isPassed;
      }

      return matchesSearch && matchesFaculty && matchesStatus;
    });
  }, [candidateStats, candSearch, candFaculty, candStatus]);

  const handleExportCandidatesCSV = () => {
    const headers = [
      'STT',
      'Mã sinh viên (MSSV)',
      'Họ và tên',
      'Liên Chi hội',
      'Chi hội - Khóa - Lớp',
      'Ngành học / Chi hội',
      'Số cuộc thi đã tham gia',
      'Tổng số lượt nộp bài',
      'Điểm số cao nhất',
      'Điểm số trung bình',
      'Kết quả chung (>= 5.0)'
    ];

    const rows = filteredCandidateStats.map((cand, idx) => [
      idx + 1,
      cand.studentId,
      cand.studentName,
      cand.faculty,
      cand.classGroupStr,
      cand.studentMajor,
      cand.uniqueExamsCount,
      cand.totalRuns,
      cand.maxScore,
      cand.avgScore,
      cand.isPassed ? 'ĐẠT' : 'CHƯA ĐẠT'
    ]);

    const worksheet = XLSX.utils.aoa_to_sheet([headers, ...rows]);
    // Configure cell types to string for MSSV
    rows.forEach((row, rIdx) => {
      const mssvAddress = XLSX.utils.encode_cell({ r: rIdx + 1, c: 1 }); // col B
      if (worksheet[mssvAddress]) {
        worksheet[mssvAddress].t = 's';
      }
    });

    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, "Candidates History");
    XLSX.writeFile(workbook, `thong_ke_thi_sinh_da_du_thi_2026.xlsx`);
  };

  return (
    <div className="space-y-6">

      {/* Scoreboard, Reports and print widgets */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        
        {/* Live Leaderboard (Bảng xếp hạng trực tiếp) */}
        <div className="lg:col-span-12 bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden flex flex-col justify-between">
          <div className="p-4 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h3 className="font-display font-bold text-sm text-slate-800 flex items-center gap-2">
                <Award className="w-5 h-5 text-yellow-500 animate-bounce" />
                Bảng xếp hạng thành tích sinh viên
              </h3>
              <p className="text-[11px] text-slate-400 mt-0.5">Xếp hạng căn cứ theo số điểm cực đại đạt được và tốc độ hoàn thành nhanh nhất.</p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <div className="flex items-center gap-1.5">
                <span className="text-[10px] font-bold text-slate-500 uppercase">Năm học:</span>
                <select
                  value={selectedYear}
                  onChange={(e) => setSelectedYear(e.target.value)}
                  className="bg-slate-50 hover:bg-slate-100 text-slate-700 font-semibold text-[10px] px-2 py-1.5 rounded-lg border border-slate-200 focus:outline-none focus:ring-1 focus:ring-blue-500"
                >
                  <option value="Tất cả">Tất cả năm học</option>
                  {ACADEMIC_YEARS.map(y => (
                    <option key={y} value={y}>{y}</option>
                  ))}
                </select>
              </div>

              <div className="flex items-center gap-1.5">
                <span className="text-[10px] font-bold text-slate-500 uppercase">Loại cuộc thi:</span>
                <select
                  value={selectedType}
                  onChange={(e) => setSelectedType(e.target.value)}
                  className="bg-slate-50 hover:bg-slate-100 text-slate-700 font-semibold text-[10px] px-2 py-1.5 rounded-lg border border-slate-200 focus:outline-none focus:ring-1 focus:ring-blue-500"
                >
                  <option value="Tất cả">Tất cả loại cuộc thi</option>
                  {dynamicContestTypes.map(t => (
                    <option key={t} value={t}>{t}</option>
                  ))}
                </select>
              </div>

              <div className="flex items-center gap-1.5">
                <span className="text-[10px] font-bold text-slate-500 uppercase">Tên cuộc thi:</span>
                <select
                  value={selectedExamId}
                  onChange={(e) => setSelectedExamId(e.target.value)}
                  className="bg-slate-50 hover:bg-slate-100 text-slate-700 font-semibold text-[10px] px-2 py-1.5 rounded-lg border border-slate-200 focus:outline-none focus:ring-1 focus:ring-blue-500 max-w-[180px] truncate"
                >
                  <option value="Tất cả">Tất cả cuộc thi</option>
                  {filteredExamsForSelect.map(e => (
                    <option key={e.id} value={e.id}>{e.title}</option>
                  ))}
                </select>
              </div>

              <button
                onClick={() => handleExportCSV('scoreboard')}
                className="bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold text-[10px] px-2.5 py-1.5 rounded-lg border border-slate-200 flex items-center gap-1 transition"
              >
                <Download className="w-3.5 h-3.5" /> Xuất bảng điểm
              </button>
            </div>
          </div>

          <div className="overflow-x-auto flex-1">
            <table className="w-full text-left border-collapse text-xs select-all">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-slate-500 font-bold uppercase tracking-wider">
                  <th className="py-2.5 px-4 text-center w-16">Hạng</th>
                  <th className="py-2.5 px-3">Hội viên</th>
                  <th className="py-2.5 px-3">Chi hội</th>
                  <th className="py-2.5 px-3">Nội dung thi</th>
                  <th className="py-2.5 px-3 text-center w-28">Thời gian làm</th>
                  <th className="py-2.5 px-3 text-center w-24">Điểm số</th>
                  <th className="py-2.5 px-4 text-right w-44">Hoàn thành lúc</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 font-medium">
                {leaderBoard.slice(0, 8).map((sub, idx) => {
                  const rank = idx + 1;
                  return (
                    <tr key={sub.id} className="hover:bg-slate-50/20">
                      <td className="py-3 px-4 text-center">
                        <span className={`inline-flex items-center justify-center w-6 h-6 rounded-full font-bold text-xs ${
                          rank === 1 ? 'bg-yellow-100 text-yellow-700 ring-2 ring-yellow-400' :
                          rank === 2 ? 'bg-slate-100 text-slate-700 ring-1 ring-slate-300' :
                          rank === 3 ? 'bg-amber-100 text-amber-700' :
                          'text-slate-400 font-mono'
                        }`}>
                          {rank}
                        </span>
                      </td>
                      <td className="py-3 px-3">
                        {(() => {
                          const stud = students.find(s => s.username === sub.studentId);
                          const branchCohortClass = stud ? `${stud.classBranch || ''} ${stud.cohort || ''}${stud.classGroup || ''}`.trim() : '';
                          const facultyAssoc = stud?.facultyAssociation || '';
                          return (
                            <div className="flex flex-col space-y-0.5">
                              <span className="font-bold text-slate-800 leading-tight">{sub.studentName}</span>
                              <div className="flex items-center gap-2">
                                <span className="text-[10px] text-slate-400 font-mono">MSSV: {sub.studentId}</span>
                                {branchCohortClass && (
                                  <span className="text-[9px] text-blue-700 bg-blue-50 px-1 py-0.2 rounded border border-blue-100 font-semibold">
                                    {branchCohortClass}
                                  </span>
                                )}
                              </div>
                              {facultyAssoc && (
                                <span className="text-[9px] text-slate-400 block">{facultyAssoc}</span>
                              )}
                            </div>
                          );
                        })()}
                      </td>
                      <td className="py-3 px-3 text-slate-500 text-[11px] truncate max-w-[220px]" title={sub.studentMajor}>{sub.studentMajor}</td>
                      <td className="py-3 px-3 text-slate-655 max-w-[320px] truncate" title={sub.examTitle}>
                        {sub.examTitle}
                      </td>
                      <td className="py-3 px-3 text-center font-mono font-semibold text-slate-500 bg-slate-50/30">
                        {formatDurationToMMSS(sub.durationUsed)}
                      </td>
                      <td className="py-3 px-3 text-center">
                        <span className="font-mono font-extrabold text-[#1E3A8A] text-sm bg-blue-50 px-2 py-0.5 rounded border border-[#1E3A8A]/10">
                          {sub.score}/{sub.totalPoints ?? 10}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-right text-slate-400 font-mono text-[10px]">
                        {formatDateTimeToDDMMYY(sub.submittedAt)}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>

        {/* Faculty Statistics & Excel Report (Thống kê Liên Chi Hội) */}
        <div className="lg:col-span-12 bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden flex flex-col justify-between">
          <div className="p-4 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-slate-50/55">
            <div>
              <h3 className="font-display font-bold text-sm text-slate-800 flex items-center gap-2">
                <FileSpreadsheet className="w-5 h-5 text-emerald-600" />
                Thống kê Liên Chi hội tham gia thi
              </h3>
              <p className="text-[11px] text-slate-400 mt-0.5">
                Báo cáo số lượt, số lượng thí sinh đăng ký và tỷ lệ nộp bài thi theo từng Liên Chi hội.
              </p>
              <div className="flex flex-wrap items-center gap-3 mt-2">
                <div className="flex items-center gap-1.5 bg-slate-100 px-2 py-1 rounded-lg border border-slate-200/80">
                  <span className="text-[10px] font-bold text-slate-500 uppercase">Năm học hiện tại:</span>
                  <select
                    value={facSelectedYear}
                    onChange={(e) => setFacSelectedYear(e.target.value)}
                    className="bg-transparent hover:bg-slate-200/50 text-emerald-800 font-extrabold text-[10px] focus:outline-none cursor-pointer uppercase border-none py-0 px-1"
                  >
                    <option value="Tất cả">Tất cả năm học</option>
                    {ACADEMIC_YEARS.map(y => (
                      <option key={y} value={y}>{y === defaultYear ? `${y} (Mặc định)` : y}</option>
                    ))}
                  </select>
                </div>

                <div className="flex items-center gap-1.5 bg-emerald-50 px-2.5 py-1 rounded-lg border border-emerald-100">
                  <span className="text-[10px] font-bold text-emerald-800 uppercase">Cuộc thi mới nhất:</span>
                  <select
                    value={facSelectedExamId}
                    onChange={(e) => setFacSelectedExamId(e.target.value)}
                    className="bg-transparent hover:bg-emerald-100/50 text-emerald-700 font-extrabold text-[10px] focus:outline-none max-w-[280px] truncate cursor-pointer uppercase border-none py-0 px-1"
                  >
                    <option value="Tất cả">Tất cả cuộc thi</option>
                    {filteredExamsForFacultySelect.map(e => (
                      <option key={e.id} value={e.id}>{e.id === (latestExam?.id || '') ? `[Mới nhất] ${e.title}` : e.title}</option>
                    ))}
                  </select>
                </div>
              </div>
            </div>
            
            <div className="flex items-center gap-2">
              <span className="text-xs bg-emerald-50 text-emerald-700 font-bold px-3 py-1.5 rounded-lg border border-emerald-200">
                LCH đã tham gia: {totalParticipatedFaculties} / {FACULTY_ASSOCIATIONS.length}
              </span>
              <button
                onClick={handleExportFacultyCSV}
                className="bg-emerald-600 hover:bg-emerald-700 text-white font-semibold text-xs px-3 py-1.5 rounded-lg border border-emerald-700 flex items-center gap-1.5 transition shadow-xs cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" /> Xuất báo cáo Excel
              </button>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-slate-50/50 border-b border-slate-200 text-slate-500 font-bold uppercase tracking-wider">
                  <th className="py-2.5 px-4 text-center w-12">STT</th>
                  <th className="py-2.5 px-4">Tên Liên Chi hội</th>
                  <th className="py-2.5 px-4 text-center">SV Đăng ký</th>
                  <th className="py-2.5 px-4 text-center">SV Dự thi</th>
                  <th className="py-2.5 px-4 text-center">Số lượt nộp bài</th>
                  <th className="py-2.5 px-4 text-center">Điểm trung bình</th>
                  <th className="py-2.5 px-4 text-center">Tỷ lệ đạt (được ≥ 5.0)</th>
                  <th className="py-2.5 px-4 text-center">Trạng thái thi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 font-medium">
                {facultyStats.map((fac, idx) => {
                  return (
                    <tr key={fac.name} className="hover:bg-slate-50/20">
                      <td className="py-2.5 px-4 text-center text-slate-400 font-semibold font-mono">{idx + 1}</td>
                      <td className="py-2.5 px-4 font-bold text-slate-800">{fac.name}</td>
                      <td className="py-2.5 px-4 text-center font-mono font-semibold text-slate-650 bg-slate-50/20">{fac.registered}</td>
                      <td className="py-2.5 px-4 text-center font-mono font-bold text-slate-800">{fac.participated}</td>
                      <td className="py-2.5 px-4 text-center font-mono font-semibold text-slate-700">{fac.submissions}</td>
                      <td className="py-2.5 px-4 text-center font-mono font-bold text-[#1E3A8A] bg-blue-50/20">{fac.avgScore}</td>
                      <td className="py-2.5 px-4 text-center">
                        {fac.submissions > 0 ? (
                          <div className="flex items-center justify-center gap-1.5">
                            <div className="w-12 bg-slate-100 rounded-full h-1.5 overflow-hidden">
                              <div className="bg-emerald-500 h-1.5" style={{ width: `${fac.passPercent}%` }}></div>
                            </div>
                            <span className="font-semibold font-mono text-slate-700">{fac.passPercent}%</span>
                          </div>
                        ) : '—'}
                      </td>
                      <td className="py-2.5 px-4 text-center">
                        <span className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold ${
                          fac.hasParticipated 
                            ? 'bg-emerald-50 text-emerald-700 border border-emerald-200' 
                            : 'bg-slate-50 text-slate-400 border border-slate-200'
                        }`}>
                          <span className={`w-1.5 h-1.5 rounded-full ${fac.hasParticipated ? 'bg-emerald-500' : 'bg-slate-300'}`}></span>
                          {fac.hasParticipated ? "Đã tham gia" : "Chưa có lượt thi"}
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>

        {/* Detailed Candidates Statistics (Thống kê tất cả các thí sinh đã thi) */}
        <div className="lg:col-span-12 bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden flex flex-col justify-between">
          <div className="p-4 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-slate-50/55">
            <div>
              <h3 className="font-display font-bold text-sm text-slate-800 flex items-center gap-2">
                <Users className="w-5 h-5 text-indigo-600" />
                Thống kê chi tiết tất cả thí sinh đã thi
              </h3>
              <p className="text-[11px] text-slate-400 mt-0.5">
                Danh sách tổng hợp toàn bộ thí sinh đã tham gia thi trực tuyến, tổng hợp số cuộc thi, số lượt thi và điểm số.
              </p>
            </div>
            
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs bg-indigo-50 text-indigo-700 font-bold px-3 py-1.5 rounded-lg border border-indigo-200">
                Thí sinh đã thi: {candidateStats.length} sinh viên
              </span>
              <button
                onClick={handleExportCandidatesCSV}
                className="bg-indigo-600 hover:bg-indigo-700 text-white font-semibold text-xs px-3 py-1.5 rounded-lg border border-indigo-700 flex items-center gap-1.5 transition shadow-xs cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" /> Xuất danh sách (Excel)
              </button>
            </div>
          </div>

          {/* Filter Bar */}
          <div className="p-4 border-b border-slate-100 bg-slate-50/20 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
            <div>
              <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">Tìm kiếm thí sinh</label>
              <div className="relative">
                <input
                  type="text"
                  placeholder="Nhập MSSV hoặc Họ tên..."
                  value={candSearch}
                  onChange={(e) => setCandSearch(e.target.value)}
                  className="w-full pl-8 pr-3 py-1.5 bg-white border border-slate-200 rounded-lg text-xs focus:outline-none focus:ring-1 focus:ring-indigo-500 font-semibold"
                />
                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-2.5" />
              </div>
            </div>

            <div>
              <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">Lọc Liên Chi Hội</label>
              <select
                value={candFaculty}
                onChange={(e) => setCandFaculty(e.target.value)}
                className="w-full bg-white border border-slate-200 rounded-lg text-xs px-2.5 py-1.5 focus:outline-none focus:ring-1 focus:ring-indigo-500 font-semibold text-slate-700"
              >
                <option value="Tất cả">Tất cả Liên Chi hội</option>
                {FACULTY_ASSOCIATIONS.map(fac => (
                  <option key={fac} value={fac}>{fac}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">Lọc cuộc thi</label>
              <select
                value={candExamId}
                onChange={(e) => setCandExamId(e.target.value)}
                className="w-full bg-white border border-slate-200 rounded-lg text-xs px-2.5 py-1.5 focus:outline-none focus:ring-1 focus:ring-indigo-500 font-semibold text-slate-700"
              >
                <option value="Tất cả">Tất cả cuộc thi</option>
                {exams.map(e => (
                  <option key={e.id} value={e.id}>{e.title}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">Kết quả chung</label>
              <select
                value={candStatus}
                onChange={(e) => setCandStatus(e.target.value)}
                className="w-full bg-white border border-slate-200 rounded-lg text-xs px-2.5 py-1.5 focus:outline-none focus:ring-1 focus:ring-indigo-500 font-semibold text-slate-700"
              >
                <option value="Tất cả">Tất cả kết quả</option>
                <option value="Đạt">Đạt</option>
                <option value="Chưa đạt">Chưa đạt</option>
              </select>
            </div>

            <div className="flex items-end">
              <div className="text-[11px] text-slate-500 font-semibold bg-slate-100 flex-1 py-1.5 px-3 rounded-lg border border-slate-200 flex justify-between items-center whitespace-nowrap">
                <span>Kết quả lọc:</span>
                <span className="font-mono text-indigo-700 font-bold">{filteredCandidateStats.length} / {candidateStats.length}</span>
              </div>
            </div>
          </div>

          <div className="overflow-x-auto max-h-[420px] overflow-y-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead className="sticky top-0 bg-slate-50 z-10 shadow-xs">
                <tr className="border-b border-slate-200 text-slate-500 font-bold uppercase tracking-wider">
                  <th className="py-2.5 px-4 text-center w-12 bg-slate-50">STT</th>
                  <th className="py-2.5 px-4 bg-slate-50">MSSV</th>
                  <th className="py-2.5 px-4 bg-slate-50">Họ và tên</th>
                  <th className="py-2.5 px-3 bg-slate-50">Liên Chi hội / Lớp</th>
                  <th className="py-2.5 px-4 text-center bg-slate-50">Số cuộc thi</th>
                  <th className="py-2.5 px-4 text-center bg-slate-50">Tổng lượt thi</th>
                  <th className="py-2.5 px-4 text-center bg-slate-50">Điểm cao nhất</th>
                  <th className="py-2.5 px-4 text-center bg-slate-50">Điểm trung bình</th>
                  <th className="py-2.5 px-4 text-center bg-slate-50">Kết quả</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 font-medium whitespace-nowrap">
                {filteredCandidateStats.length === 0 ? (
                  <tr>
                    <td colSpan={9} className="py-8 text-center text-slate-400 font-medium">
                      Không tìm thấy thí sinh nào phù hợp với bộ lọc hiện tại.
                    </td>
                  </tr>
                ) : (
                  filteredCandidateStats.map((cand, idx) => {
                    return (
                      <tr key={cand.studentId} className="hover:bg-indigo-50/15">
                        <td className="py-2.5 px-4 text-center text-slate-400 font-semibold font-mono">{idx + 1}</td>
                        <td className="py-2.5 px-4 font-mono font-bold text-slate-800">{cand.studentId}</td>
                        <td className="py-2.5 px-4 font-bold text-slate-800 text-[13px]">{cand.studentName}</td>
                        <td className="py-2.5 px-3 whitespace-normal">
                          <div className="flex flex-col">
                            <span className="text-slate-700 font-semibold">{cand.faculty}</span>
                            {cand.classGroupStr && (
                              <span className="text-[10px] text-slate-400 font-mono font-light">{cand.classGroupStr} - {cand.studentMajor}</span>
                            )}
                          </div>
                        </td>
                        <td className="py-2.5 px-4 text-center font-mono font-bold text-blue-700">{cand.uniqueExamsCount} đề</td>
                        <td className="py-2.5 px-4 text-center font-mono font-semibold text-slate-600">{cand.totalRuns} lần thi</td>
                        <td className="py-2.5 px-4 text-center font-bold text-sm text-emerald-600 font-mono bg-emerald-50/30">{cand.maxScore}/{cand.totalPoints}</td>
                        <td className="py-2.5 px-4 text-center font-mono text-slate-500">{cand.avgScore}</td>
                        <td className="py-2.5 px-4 text-center">
                          <span className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold ${
                            cand.isPassed 
                              ? 'bg-emerald-50 text-emerald-700 border border-emerald-200' 
                              : 'bg-red-50 text-red-700 border border-red-200'
                          }`}>
                            <span className={`w-1.5 h-1.5 rounded-full ${cand.isPassed ? 'bg-emerald-500' : 'bg-red-500'}`}></span>
                            {cand.isPassed ? "ĐẠT" : "CHƯA ĐẠT"}
                          </span>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Data exporters summary block */}
        <div className="lg:col-span-12 bg-white rounded-xl border border-slate-200 shadow-sm p-5 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="space-y-1.5 md:max-w-md">
            <h3 className="font-display font-bold text-sm text-slate-800 flex items-center gap-2">
              <FileSpreadsheet className="w-4 h-4 text-[#1E3A8A]" />
              Công cụ xuất dữ liệu & In
            </h3>
            <p className="text-xs text-slate-500 leading-relaxed">
              Trang bị các chức năng lập biểu đồ, xuất báo cáo tổng hợp danh sách thí sinh làm bài thi trực tuyến để thuận tiện lưu trữ học vụ và in ấn.
            </p>
          </div>

          <div className="flex flex-col sm:flex-row gap-2 sm:items-center">
            <button
              onClick={() => handleExportCSV('submissions')}
              className="bg-[#1E3A8A]/90 hover:bg-[#1E3A8A] text-white font-semibold px-4 py-2.5 rounded-lg text-xs flex items-center justify-center gap-2 transition cursor-pointer"
            >
              <Download className="w-4 h-4" />
              Xuất bài thi đã nộp
            </button>

            <button
              onClick={handleExportFacultyCSV}
              className="bg-emerald-600 hover:bg-emerald-700 text-white font-semibold px-4 py-2.5 rounded-lg text-xs flex items-center justify-center gap-2 transition cursor-pointer"
            >
              <FileSpreadsheet className="w-4 h-4" />
              Xuất báo cáo Liên Chi hội (Excel)
            </button>

            <button
              onClick={handlePrintPDF}
              className="bg-slate-800 hover:bg-slate-900 text-white font-semibold px-4 py-2.5 rounded-lg text-xs flex items-center justify-center gap-2 transition cursor-pointer"
            >
              <Printer className="w-4 h-4" />
              In bảng xếp hạng (In PDF)
            </button>
          </div>

          <div className="border-t md:border-t-0 md:border-l border-slate-200 pt-4 md:pt-0 md:pl-6 space-y-1.5 text-xs min-w-[200px]">
            <div className="flex justify-between text-slate-650 font-medium">
              <span>Đề thi mở hoạt động:</span>
              <span className="font-bold font-mono">{exams.length}</span>
            </div>
            <div className="flex justify-between text-slate-650 font-medium">
              <span>Bài ôn thi nộp:</span>
              <span className="font-bold font-mono">{validSubmissions.length}</span>
            </div>
            <div className="flex justify-between text-slate-650 font-medium text-emerald-600 font-bold">
              <span>Hiệu suất phòng thi:</span>
              <span className="font-bold font-mono">Đạt 98%</span>
            </div>
          </div>
        </div>

      </div>

    </div>
  );
}
