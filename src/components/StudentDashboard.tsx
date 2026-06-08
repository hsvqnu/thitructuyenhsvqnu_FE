import React, { useState, useEffect } from 'react';
import { Student, Exam, Question, Submission, OnlineUser, QuestionBank } from '../types';
import { MAJORS, FACULTY_ASSOCIATIONS, BRANCHES_BY_FACULTY } from '../data';
import { formatDateToDDMMYY, formatDateTimeToDDMMYY, getAvailableCohorts, CLASS_GROUPS, getLocalCurrentDateTimeString, formatDurationToMMSS } from '../utils';
import logoUrl from '../assets/images/regenerated_image_1779545747415.webp';
import { 
  GraduationCap, 
  MapPin, 
  Calendar, 
  User, 
  Phone, 
  Mail, 
  FileText, 
  Clock, 
  CheckCircle, 
  AlertTriangle, 
  LogOut, 
  Lock,
  ShieldAlert,
  Play, 
  Check, 
  Award, 
  Search,
  BookOpen,
  Send,
  Sliders,
  ChevronRight,
  ShieldCheck,
  History,
  Info,
  Trophy,
  Medal,
  Users,
  Zap,
  Menu,
  X,
  Cloud,
  HelpCircle
} from 'lucide-react';

interface StudentDashboardProps {
  currentStudent: Student;
  exams: Exam[];
  questions: Question[];
  submissions: Submission[];
  onLogout: () => void;
  onUpdateProfile: (updated: Student) => void;
  onAddSubmission: (newSub: Submission) => void;
  onlineUsers: OnlineUser[];
  onModifyOnlineUser: (updates: OnlineUser[]) => void;
  banks: QuestionBank[];
  students?: Student[];
}

export default function StudentDashboard({
  currentStudent,
  exams,
  questions,
  submissions,
  onLogout,
  onUpdateProfile,
  onAddSubmission,
  onlineUsers,
  onModifyOnlineUser,
  banks,
  students = []
}: StudentDashboardProps) {

  const [activeTab, setActiveTab] = useState<'onluyen' | 'lichsu' | 'canhan' | 'bangxephang'>('onluyen');
  const [isMenuOpen, setIsMenuOpen] = useState<boolean>(false);
  const [selectedLeaderboardExamId, setSelectedLeaderboardExamId] = useState<string>('');
  const [leaderboardSearch, setLeaderboardSearch] = useState<string>('');
  const [leaderboardMajorFilter, setLeaderboardMajorFilter] = useState<string>('all');

  // Find current academic year based on today's date (format: YYYY-YYYY, e.g. "2025-2026")
  const getCurrentSchoolYear = (): string => {
    const today = new Date();
    const year = today.getFullYear();
    const month = today.getMonth() + 1;
    const startYear = month >= 9 ? year : year - 1;
    return `${startYear}-${startYear + 1}`;
  };

  const defaultYear = getCurrentSchoolYear();

  // Create list of academic years containing all years from actual exams and default year
  const academicYears = Array.from(new Set([
    defaultYear,
    ...exams.map(e => e.academicYear).filter((y): y is string => !!y)
  ])).sort((a, b) => b.localeCompare(a));

  const [selectedAcademicYear, setSelectedAcademicYear] = useState<string>(defaultYear);

  // Tự động chọn cuộc thi hiển thị trong bảng xếp hạng theo độ ưu tiên:
  // 1. Cuộc thi đang diễn ra (ưu tiên tuyệt đối)
  // 2. Cuộc thi đã kết thúc gần nhất (khi không có cuộc thi nào đang diễn ra)
  // 3. Fallback: bất kỳ cuộc thi nào còn lại
  useEffect(() => {
    const publishedExams = exams.filter(e => e.isPublished !== false);
    if (publishedExams.length === 0) return;

    // Ưu tiên 1: cuộc thi đang diễn ra
    const ongoing = publishedExams
      .filter(e => e.status === 'Đang diễn ra')
      .sort((a, b) => b.startTime.localeCompare(a.startTime));
    if (ongoing.length > 0) {
      setSelectedLeaderboardExamId(ongoing[0].id);
      return;
    }

    // Ưu tiên 2: cuộc thi đã kết thúc gần nhất — chỉ set nếu chưa có hoặc đang chọn 1 cuộc thi "sắp diễn ra"
    const ended = publishedExams
      .filter(e => e.status === 'Đã kết thúc')
      .sort((a, b) => b.endTime.localeCompare(a.endTime));
    if (ended.length > 0) {
      const currentExam = publishedExams.find(e => e.id === selectedLeaderboardExamId);
      // Chỉ ghi đè nếu chưa chọn gì hoặc đang chọn cuộc thi sắp diễn ra
      if (!currentExam || currentExam.status === 'Sắp diễn ra') {
        setSelectedLeaderboardExamId(ended[0].id);
      }
      return;
    }

    // Fallback: sắp diễn ra hoặc bất kỳ
    if (!selectedLeaderboardExamId) {
      const sorted = [...publishedExams].sort((a, b) => b.startTime.localeCompare(a.startTime));
      setSelectedLeaderboardExamId(sorted[0].id);
    }
  }, [exams]);
  const [selectedExam, setSelectedExam] = useState<Exam | null>(null);
  const [examStarted, setExamStarted] = useState(false);
  const [examLocked, setExamLocked] = useState(false); // Lock all interactions when time is up
  const hasSubmittedRef = React.useRef(false); // Track if exam has been submitted to prevent double submission
  const [examQuestions, setExamQuestions] = useState<Question[]>([]);
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [showResult, setShowResult] = useState<Submission | null>(null);
  const [examToConfirm, setExamToConfirm] = useState<Exam | null>(null);
  const [showNoQuestionsModal, setShowNoQuestionsModal] = useState<boolean>(false);

  // States and refs to detect new exams in real-time
  const [newExamToast, setNewExamToast] = useState<Exam | null>(null);
  const knownExamIdsRef = React.useRef<Set<string>>(new Set());
  const isFirstRender = React.useRef<boolean>(true);

  React.useEffect(() => {
    const publishedActive = exams.filter(e => e.isPublished !== false && e.status === 'Đang diễn ra');
    const currentOnlRefs = new Set(publishedActive.map(e => e.id));

    if (isFirstRender.current) {
      knownExamIdsRef.current = currentOnlRefs;
      isFirstRender.current = false;
    } else {
      // Find matches in currentOnlRefs that are NOT in knownExamIdsRef
      const brandNewActive = publishedActive.find(e => !knownExamIdsRef.current.has(e.id));
      if (brandNewActive) {
        // Notification popup disabled per teacher's request
        if (navigator.vibrate) {
          navigator.vibrate([100, 50, 100]);
        }
      }
      knownExamIdsRef.current = currentOnlRefs;
    }
  }, [exams]);

  // Timer state for current quiz
  const [timeLeft, setTimeLeft] = useState<number>(0); // in seconds

  // States for per-question timers
  const [activeQuestionIdx, setActiveQuestionIdx] = useState<number>(0);
  const [questionTimes, setQuestionTimes] = useState<Record<string, number>>({}); // tracks elapsed seconds per question ID
  const [focusMode, setFocusMode] = useState<boolean>(true); // default to true (Focus view)
  const [isPerQuestionTimeLimit, setIsPerQuestionTimeLimit] = useState<boolean>(false); // toggle per-question limit countdown override
  const [perQuestionLimitSec, setPerQuestionLimitSec] = useState<number>(60); // standard: 60s per question
  const [timeLeftPerQuestion, setTimeLeftPerQuestion] = useState<number>(60); // countdown for current question
  const [markedQuestions, setMarkedQuestions] = useState<Record<string, boolean>>({}); // tracking reviewed questions
  
  // States for custom submission confirmation modal
  const [showConfirmSubmit, setShowConfirmSubmit] = useState<boolean>(false);
  const [unansweredCount, setUnansweredCount] = useState<number>(0);

  // Tab-switching violation detection
  const MAX_TAB_SWITCHES = 3;
  const [tabSwitchCount, setTabSwitchCount] = useState<number>(0);
  const [showTabWarning, setShowTabWarning] = useState<boolean>(false);
  const [tabWarningMsg, setTabWarningMsg] = useState<string>('');
  const tabSwitchCountRef = React.useRef<number>(0); // ref for access inside event listener
  
  // Profile Form state
  const [fullName, setFullName] = useState(currentStudent.fullName);
  const [major, setMajor] = useState(currentStudent.major);
  const [phone, setPhone] = useState(currentStudent.phone);
  const [email, setEmail] = useState(currentStudent.email);
  const [password, setPassword] = useState(currentStudent.password ?? '123');
  const [dob, setDob] = useState(formatDateToDDMMYY(currentStudent.dob));
  const [gender, setGender] = useState(currentStudent.gender);
  const [facultyAssociation, setFacultyAssociation] = useState(currentStudent.facultyAssociation ?? '');
  const [classBranch, setClassBranch] = useState(currentStudent.classBranch ?? '');
  const [cohort, setCohort] = useState(currentStudent.cohort ?? '');
  const [classGroup, setClassGroup] = useState(currentStudent.classGroup ?? '');
  const [profileSuccess, setProfileSuccess] = useState('');

  // Track student connection / status on loading
  useEffect(() => {
    // Notify admin real-time that student is logged in
    const fresh: OnlineUser = {
      username: currentStudent.username,
      fullName: currentStudent.fullName,
      major: currentStudent.major,
      status: examStarted ? 'Đang làm bài' : 'Đang xem danh sách',
      activeExamId: selectedExam?.id,
      activeExamTitle: selectedExam?.title,
      timeLeft: timeLeft > 0 ? timeLeft : undefined,
      lastActive: getLocalCurrentDateTimeString()
    };
    
    const others = onlineUsers.filter(u => u.username !== currentStudent.username);
    onModifyOnlineUser([...others, fresh]);
  }, [examStarted, selectedExam, activeTab]);

  // FILTER & RATED ITEMS FOR LEADERBOARD
  const selectedLeaderboardExam = React.useMemo(() => {
    return exams.find(e => e.id === selectedLeaderboardExamId);
  }, [exams, selectedLeaderboardExamId]);

  // Helper to get faculty department of a student, resolving default if missing
  const getStudentFaculty = (studentId: string, studentMajor: string): string => {
    const student = (students || []).find(s => s.username === studentId);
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

  // Filter submissions so that any entries from deleted student accounts are automatically ignored 
  const validSubmissions = React.useMemo(() => {
    if (!students || students.length === 0) return submissions;
    return submissions.filter(sub => students.some(s => s.username === sub.studentId));
  }, [submissions, students]);

  const examSubmissions = React.useMemo(() => {
    return validSubmissions.filter(s => s.examId === selectedLeaderboardExamId);
  }, [validSubmissions, selectedLeaderboardExamId]);

  const bestSubmissionsByStudent = React.useMemo(() => {
    const map: Record<string, Submission> = {};
    examSubmissions.forEach(sub => {
      const existing = map[sub.studentId];
      if (!existing) {
        map[sub.studentId] = sub;
      } else {
        if (Number(sub.score) > Number(existing.score)) {
          map[sub.studentId] = sub;
        } else if (Number(sub.score) === Number(existing.score)) {
          if (sub.durationUsed < existing.durationUsed) {
            map[sub.studentId] = sub;
          } else if (sub.durationUsed === existing.durationUsed) {
            if (sub.submittedAt < existing.submittedAt) {
              map[sub.studentId] = sub;
            }
          }
        }
      }
    });
    return Object.values(map);
  }, [examSubmissions]);

  const itemsWithRank = React.useMemo(() => {
    const examDuration = selectedLeaderboardExam?.duration || 15;
    const examTotalPoints = selectedLeaderboardExam?.totalPoints || 10;

    const ratedItems = bestSubmissionsByStudent.map(sub => {
      const accuracyRatio = Number(sub.score) / (examTotalPoints || 10);
      const timeRatio = examDuration > 0 ? Math.max(0, (examDuration - sub.durationUsed) / examDuration) : 0;
      
      // Calculate final rating score:
      // Accuracy weight = 800 pts
      // Speed weight = 200 pts
      const pointsAccuracy = accuracyRatio * 800;
      const pointsSpeed = timeRatio * 200;
      const ratingScore = Math.round(pointsAccuracy + pointsSpeed);
      
      return {
        ...sub,
        ratingScore,
        accuracyPercentage: Math.round(accuracyRatio * 100)
      };
    });

    // Sort rated items
    ratedItems.sort((a, b) => {
      if (b.ratingScore !== a.ratingScore) {
        return b.ratingScore - a.ratingScore;
      }
      if (Number(b.score) !== Number(a.score)) {
        return Number(b.score) - Number(a.score);
      }
      if (a.durationUsed !== b.durationUsed) {
        return a.durationUsed - b.durationUsed;
      }
      return a.submittedAt.localeCompare(b.submittedAt);
    });

    return ratedItems;
  }, [bestSubmissionsByStudent, selectedLeaderboardExam]);

  // Handle live searches and filters
  const filteredLeaderboard = React.useMemo(() => {
    return itemsWithRank.filter(item => {
      const matchesSearch = 
        item.studentName.toLowerCase().includes(leaderboardSearch.toLowerCase()) ||
        item.studentId.includes(leaderboardSearch);
        
      const itemFaculty = getStudentFaculty(item.studentId, item.studentMajor);
      const matchesFaculty = 
        leaderboardMajorFilter === 'all' || 
        itemFaculty === leaderboardMajorFilter;
        
      return matchesSearch && matchesFaculty;
    });
  }, [itemsWithRank, leaderboardSearch, leaderboardMajorFilter, students]);

  // Statistics for the selected leaderboard exam
  const leaderboardStats = React.useMemo(() => {
    const totalCount = bestSubmissionsByStudent.length;
    if (totalCount === 0) return { totalCount, avgScore: 0, minDuration: 0 };
    
    const sumScore = bestSubmissionsByStudent.reduce((sum, s) => sum + Number(s.score), 0);
    const avgScore = Number((sumScore / totalCount).toFixed(2));
    const minDuration = Math.min(...bestSubmissionsByStudent.map(s => s.durationUsed));
    
    return {
      totalCount,
      avgScore,
      minDuration
    };
  }, [bestSubmissionsByStudent]);

  // Reset countdown for individual question timer whenever state variables change
  useEffect(() => {
    setTimeLeftPerQuestion(perQuestionLimitSec);
  }, [activeQuestionIdx, perQuestionLimitSec, isPerQuestionTimeLimit]);

  // Exam timer control logic - using ref to avoid stale closure and prevent re-creating interval every second
  const timerRef = React.useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => {
    // Clear any existing timer first
    if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }

    if (!examStarted) return;

    timerRef.current = setInterval(() => {
      setTimeLeft(prev => {
        if (prev <= 1) {
          // Time's up! clear timer and auto-submit
          if (timerRef.current) {
            clearInterval(timerRef.current);
            timerRef.current = null;
          }
          return 0;
        }
        return prev - 1;
      });

      // Increment elapsed time for the focused question
      const activeQ = examQuestions[activeQuestionIdx];
      if (activeQ) {
        setQuestionTimes(prev => ({
          ...prev,
          [activeQ.id]: (prev[activeQ.id] || 0) + 1
        }));
      }

      // Decrement the active question's remaining seconds when per-question countdown limit is enabled
      if (isPerQuestionTimeLimit) {
        setTimeLeftPerQuestion(prev => {
          if (prev <= 1) {
            if (activeQuestionIdx < examQuestions.length - 1) {
              setActiveQuestionIdx(prevIdx => prevIdx + 1);
              return perQuestionLimitSec;
            } else {
              // Đây là câu cuối cùng và hết giờ → tự động nộp bài
              setTimeout(() => {
                handleSubmitExam();
              }, 0);
              return 0;
            }
          }
          return prev - 1;
        });
      }
    }, 1000);

    return () => {
      if (timerRef.current) {
        clearInterval(timerRef.current);
        timerRef.current = null;
      }
    };
  }, [examStarted, activeQuestionIdx, isPerQuestionTimeLimit, examQuestions, perQuestionLimitSec]);

  // Auto-submit when timeLeft reaches 0
  useEffect(() => {
    if (examStarted && timeLeft === 0 && selectedExam) {
      console.log('🔴 Hết giờ - tự động nộp bài!');
      handleSubmitExam();
    }
  }, [timeLeft, examStarted, selectedExam]);

  // Force-submit when exam endTime is reached (server-side wall-clock deadline)
  useEffect(() => {
    if (!examStarted || !selectedExam) return;

    const checkExamDeadline = () => {
      const endStr = selectedExam.endTime.includes('T')
        ? selectedExam.endTime
        : selectedExam.endTime.replace(' ', 'T');
      const endTime = new Date(endStr).getTime();
      const now = Date.now();

      if (now >= endTime) {
        console.log('🔒 Cuộc thi đã hết thời gian - khóa bài và tự động nộp!');
        // Stop the countdown timer immediately
        if (timerRef.current) {
          clearInterval(timerRef.current);
          timerRef.current = null;
        }
        setTimeLeft(0);
        handleSubmitExam();
      }
    };

    // Check immediately
    checkExamDeadline();

    // Then check every second
    const deadlineTimer = setInterval(checkExamDeadline, 1000);
    return () => clearInterval(deadlineTimer);
  }, [examStarted, selectedExam]);

  // Tab-switching detection: warn on switch, auto-submit after MAX_TAB_SWITCHES
  useEffect(() => {
    if (!examStarted) return;

    const handleVisibilityChange = () => {
      // Only trigger when document becomes hidden (user switches away)
      if (document.hidden) {
        tabSwitchCountRef.current += 1;
        const newCount = tabSwitchCountRef.current;
        setTabSwitchCount(newCount);

        if (newCount >= MAX_TAB_SWITCHES) {
          // Auto-submit immediately
          setTabWarningMsg(`🚨 Bạn đã rời khỏi tab thi ${newCount} lần. Hệ thống tự động nộp bài!`);
          setShowTabWarning(true);
          // Small delay to show message before submitting
          setTimeout(() => {
            handleSubmitExam();
          }, 1500);
        } else {
          const remaining = MAX_TAB_SWITCHES - newCount;
          setTabWarningMsg(
            `⚠️ Cảnh báo lần ${newCount}/${MAX_TAB_SWITCHES}: Bạn vừa rời khỏi màn hình thi!\nCòn ${remaining} lần cảnh báo trước khi hệ thống tự động nộp bài.`
          );
          setShowTabWarning(true);
          // Rung thiết bị di động (nếu hỗ trợ)
          if (navigator.vibrate) navigator.vibrate([200, 100, 200]);
        }
      }
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);
    return () => {
      document.removeEventListener('visibilitychange', handleVisibilityChange);
    };
  }, [examStarted]);

  // Handle beginning an exam
  const handleStartExam = (exam: Exam) => {
    let list: Question[] = [];
    if (exam.questionSource === 'bank' && exam.bankId) {
      list = questions.filter(q => q.bankId === exam.bankId);
      if (list.length === 0) {
        setShowNoQuestionsModal(true);
        return;
      }
    } else {
      list = questions.filter(q => q.examId === exam.id);
      if (list.length === 0) {
        setShowNoQuestionsModal(true);
        return;
      }
    }
    // Check attempt limit
    const studentAttempts = submissions.filter(
      s => s.studentId === currentStudent.username && s.examId === exam.id
    ).length;
    if (exam.maxAttempts !== undefined && exam.maxAttempts > 0 && studentAttempts >= exam.maxAttempts) {
      alert(`Bạn đã tham gia cuộc thi này ${studentAttempts} lần, đạt giới hạn cho phép tối đa (${exam.maxAttempts} lần).`);
      return;
    }
    setExamToConfirm(exam);
  };

  const handleConfirmStartExam = () => {
    if (!examToConfirm) return;
    // Double check attempt limit
    const studentAttempts = submissions.filter(
      s => s.studentId === currentStudent.username && s.examId === examToConfirm.id
    ).length;
    if (examToConfirm.maxAttempts !== undefined && examToConfirm.maxAttempts > 0 && studentAttempts >= examToConfirm.maxAttempts) {
      alert("Bạn đã hết lượt tham gia cuộc thi này!");
      setExamToConfirm(null);
      return;
    }
    
    let finalSelection: Question[] = [];
    if (examToConfirm.questionSource === 'bank' && examToConfirm.bankId) {
      const bankQuestions = questions.filter(q => q.bankId === examToConfirm.bankId);
      if (bankQuestions.length === 0) {
        alert("Ngân hàng câu hỏi liên kết cho cuộc thi này hiện chưa có câu hỏi nào. Quản trị viên đang cập nhật!");
        setExamToConfirm(null);
        return;
      }
      
      const shuffledBank = [...bankQuestions];
      for (let i = shuffledBank.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        const temp = shuffledBank[i];
        shuffledBank[i] = shuffledBank[j];
        shuffledBank[j] = temp;
      }
      
      const drawn = shuffledBank.slice(0, examToConfirm.randomQuestionCount || 10);
      
      if (examToConfirm.randomizeQuestions === false) {
        finalSelection = drawn.sort((a, b) => {
          const indexA = bankQuestions.findIndex(q => q.id === a.id);
          const indexB = bankQuestions.findIndex(q => q.id === b.id);
          return indexA - indexB;
        });
      } else {
        finalSelection = drawn;
      }
    } else {
      const staticQuestions = questions.filter(q => q.examId === examToConfirm.id);
      if (examToConfirm.randomizeQuestions !== false) {
        const shuffledStatic = [...staticQuestions];
        for (let i = shuffledStatic.length - 1; i > 0; i--) {
          const j = Math.floor(Math.random() * (i + 1));
          const temp = shuffledStatic[i];
          shuffledStatic[i] = shuffledStatic[j];
          shuffledStatic[j] = temp;
        }
        finalSelection = shuffledStatic;
      } else {
        finalSelection = [...staticQuestions];
      }
    }

    if (examToConfirm.randomizeAnswers !== false) {
      finalSelection = finalSelection.map(q => {
        const pairedOptions = q.options.map((opt, idx) => ({ text: opt, originalIdx: idx }));
        for (let i = pairedOptions.length - 1; i > 0; i--) {
          const j = Math.floor(Math.random() * (i + 1));
          const temp = pairedOptions[i];
          pairedOptions[i] = pairedOptions[j];
          pairedOptions[j] = temp;
        }
        const shuffledOptionsList = pairedOptions.map(p => p.text);
        const newCorrectIdx = pairedOptions.findIndex(p => p.originalIdx === q.correctOptionIndex);
        
        return {
          ...q,
          options: shuffledOptionsList,
          correctOptionIndex: newCorrectIdx !== -1 ? newCorrectIdx : q.correctOptionIndex
        };
      });
    }
    
    const limitSec = examToConfirm.perQuestionLimitSec && examToConfirm.perQuestionLimitSec > 0 
      ? examToConfirm.perQuestionLimitSec 
      : 60;
    const hasLimit = !!(examToConfirm.perQuestionLimitSec && examToConfirm.perQuestionLimitSec > 0);

    setSelectedExam(examToConfirm);
    setExamQuestions(finalSelection);
    setAnswers({});
    setQuestionTimes({});
    setMarkedQuestions({});
    setActiveQuestionIdx(0);
    setIsPerQuestionTimeLimit(hasLimit);
    setPerQuestionLimitSec(limitSec);
    setTimeLeftPerQuestion(limitSec);
    if (hasLimit) {
      setFocusMode(true);
    }
    setTimeLeft(examToConfirm.duration * 60);
    hasSubmittedRef.current = false; // Reset submission guard for new exam
    setExamLocked(false); // Reset lock state for new exam
    setTabSwitchCount(0); // Reset tab switch counter
    tabSwitchCountRef.current = 0;
    setShowTabWarning(false);
    setExamStarted(true);
    setShowResult(null);
    setExamToConfirm(null);
  };

  // Answer choosing helper
  const handleSelectAnswer = (qId: string, optIdx: number) => {
    // Block answer changes when exam is locked (time's up)
    if (examLocked) return;
    setAnswers(prev => ({
      ...prev,
      [qId]: optIdx
    }));
  };

  // Submit assessment logic
  const handleSubmitExam = () => {
    if (!selectedExam) return;
    
    // Prevent double submission
    if (hasSubmittedRef.current) {
      console.log('⚠️  Submission already in progress, skipping duplicate call');
      return;
    }
    hasSubmittedRef.current = true;

    // Lock all interactions immediately
    setExamLocked(true);

    // Stop timer immediately
    if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }

    // Calculate score: dynamically divide totalPoints equally among all questions
    const totalQuestions = examQuestions.length;
    const pointsPerQuestion = totalQuestions > 0 ? selectedExam.totalPoints / totalQuestions : 0;
    let score = 0;
    let correctCount = 0;
    examQuestions.forEach(q => {
      if (answers[q.id] === q.correctOptionIndex) {
        score += pointsPerQuestion;
        correctCount += 1;
      }
    });

    const finalScore = Number(score.toFixed(1));

    // Evaluate custom correct answer threshold to determine if Passed
    const requiredCorrect = selectedExam.passQuestionCount !== undefined && selectedExam.passQuestionCount !== null && selectedExam.passQuestionCount > 0
      ? selectedExam.passQuestionCount
      : Math.ceil(totalQuestions / 2);

    const isPassed = correctCount >= requiredCorrect;

    const newSub: Submission = {
      id: `SUB_${Date.now()}`,
      examId: selectedExam.id,
      examTitle: selectedExam.title,
      studentId: currentStudent.username,
      studentName: currentStudent.fullName,
      studentMajor: currentStudent.major,
      score: finalScore,
      totalPoints: selectedExam.totalPoints,
      submittedAt: getLocalCurrentDateTimeString(),
      durationUsed: Math.max(0, (selectedExam.duration * 60 - timeLeft) / 60),
      answers: answers,
      questionTimes: questionTimes,
      isPassed: isPassed,
      examQuestions: examQuestions // Snapshot câu hỏi đã shuffle để xem lại chính xác
    };

    onAddSubmission(newSub);
    setShowResult(newSub);
    setExamStarted(false);
    setSelectedExam(null);
    setExamLocked(false);
    setShowTabWarning(false); // Close tab warning modal so result screen shows

    // Update real-time info back to idle inside database
    const idleUser: OnlineUser = {
      username: currentStudent.username,
      fullName: currentStudent.fullName,
      major: currentStudent.major,
      status: 'Đã hoàn thành',
      lastActive: getLocalCurrentDateTimeString()
    };
    const others = onlineUsers.filter(u => u.username !== currentStudent.username);
    onModifyOnlineUser([...others, idleUser]);
  };

  const handleUpdateProfile = (e: React.FormEvent) => {
    e.preventDefault();
    if (!fullName || !phone || !email || !password || !dob || !facultyAssociation || !classBranch || !cohort) {
      alert('Vui lòng điền đầy đủ các thông tin bắt buộc (*).');
      return;
    }

    const dobRegex = /^(\d{2})\/(\d{2})\/(\d{4})$/;
    if (!dobRegex.test(dob.trim())) {
      alert('Ngày sinh không hợp lệ! Vui lòng nhập đúng định dạng ngày sinh dd/mm/yyyy (Ví dụ: 15/10/2002).');
      return;
    }

    // Parse dob from dd/mm/yyyy to standard YYYY-MM-DD
    const dobParts = dob.trim().split('/');
    const dobYYYYMMDD = `${dobParts[2]}-${dobParts[1]}-${dobParts[0]}`;

    const updated: Student = {
      ...currentStudent,
      fullName,
      major: classBranch || 'Công nghệ thông tin',
      phone,
      email,
      password,
      dob: dobYYYYMMDD,
      gender,
      facultyAssociation,
      classBranch,
      cohort,
      classGroup
    };
    onUpdateProfile(updated);
    setProfileSuccess('Cập nhật hồ sơ thành công!');
    setTimeout(() => setProfileSuccess(''), 2000);
  };

  // State xem chi tiết kết quả bài làm
  const [reviewingSubmission, setReviewingSubmission] = useState<Submission | null>(null);

  // Student specific exam submissions history list
  const studentHistory = submissions
    .filter(s => s.studentId === currentStudent.username)
    .sort((a, b) => new Date(b.submittedAt).getTime() - new Date(a.submittedAt).getTime());

  const formatEndTime = (endTimeStr: string) => {
    return formatDateTimeToDDMMYY(endTimeStr);
  };

  return (
    <div className="min-h-screen bg-[#F1F5F9] flex flex-col font-sans">
      
      {/* 📋 MODAL XÁC NHẬN THÔNG TIN CUỘC THI 📋 */}
      {examToConfirm && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 z-50 overflow-y-auto">
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-md border border-slate-100 overflow-hidden transform scale-100 transition-all duration-300 animate-fade-in my-8">
            
            {/* Modal Header */}
            <div className="bg-gradient-to-r from-blue-700 to-indigo-850 text-white p-5 flex items-center gap-3">
              <div className="p-2 bg-white/10 rounded-xl">
                <Info className="w-5 h-5 text-blue-100" />
              </div>
              <div>
                <h3 className="font-display font-extrabold text-sm uppercase tracking-wide">THÔNG TIN CUỘC THI</h3>
                <p className="text-[10px] text-white/70 font-semibold uppercase tracking-wider">Hội Sinh viên Việt Nam Trường ĐH Quy Nhơn</p>
              </div>
            </div>

            {/* Modal Body */}
            <div className="p-5 space-y-4 max-h-[70vh] overflow-y-auto">
              {/* Exam Info List */}
              <div className="space-y-3 pb-4 border-b border-slate-150">
                <div className="grid grid-cols-12 gap-1 text-xs">
                  <div className="col-span-4 text-slate-500 font-medium">Tên cuộc thi:</div>
                  <div className="col-span-8 text-slate-800 font-extrabold pr-2 leading-tight">
                    {examToConfirm.title}
                  </div>
                </div>

                <div className="grid grid-cols-12 gap-1 text-xs">
                  <div className="col-span-4 text-slate-500 font-medium">Mã cuộc thi:</div>
                  <div className="col-span-8 text-slate-800 font-mono font-bold">
                    {examToConfirm.id}
                  </div>
                </div>

                <div className="grid grid-cols-12 gap-1 text-xs">
                  <div className="col-span-4 text-slate-500 font-medium">Số lượng câu hỏi:</div>
                  <div className="col-span-8 text-slate-800 font-bold">
                    {examToConfirm.questionSource === 'bank' && examToConfirm.bankId ? (
                      <span className="text-blue-700">
                        {examToConfirm.randomQuestionCount || 10} câu (ngẫu nhiên từ {banks.find(b => b.id === examToConfirm.bankId)?.name || 'Ngân hàng'})
                      </span>
                    ) : (
                      <span>{questions.filter(q => q.examId === examToConfirm.id).length} câu (cố định)</span>
                    )}
                  </div>
                </div>

                <div className="grid grid-cols-12 gap-1 text-xs">
                  <div className="col-span-4 text-slate-500 font-medium">Thời gian làm bài:</div>
                  <div className="col-span-8 text-slate-800 font-bold">
                    {examToConfirm.duration} phút
                  </div>
                </div>

                <div className="grid grid-cols-12 gap-1 text-xs">
                  <div className="col-span-4 text-slate-500 font-medium">Thang điểm tối đa:</div>
                  <div className="col-span-8 text-slate-800 font-bold">
                    {examToConfirm.totalPoints} điểm
                  </div>
                </div>

                <div className="grid grid-cols-12 gap-1 text-xs">
                  <div className="col-span-4 text-slate-500 font-medium">Hình thức:</div>
                  <div className="col-span-8 text-slate-705 font-semibold">
                    Trắc nghiệm trực tuyến
                  </div>
                </div>

                <div className="grid grid-cols-12 gap-1 text-xs">
                  <div className="col-span-4 text-slate-500 font-medium">Câu hỏi:</div>
                  <div className="col-span-8 text-slate-705 font-semibold">
                    Hệ thống tự động trộn ngẫu nhiên
                  </div>
                </div>

                <div className="grid grid-cols-12 gap-1 text-xs">
                  <div className="col-span-4 text-slate-500 font-medium">Số lần tham gia:</div>
                  <div className="col-span-8 text-slate-705 font-semibold">
                    {examToConfirm.maxAttempts && examToConfirm.maxAttempts > 0 
                      ? `${examToConfirm.maxAttempts} lần` 
                      : "Không giới hạn"
                    }
                  </div>
                </div>

                <div className="grid grid-cols-12 gap-1 text-xs">
                  <div className="col-span-4 text-slate-500 font-medium">Tiêu chuẩn ĐẠT:</div>
                  <div className="col-span-8 text-emerald-700 font-bold">
                    {examToConfirm.passQuestionCount !== undefined && examToConfirm.passQuestionCount !== null && examToConfirm.passQuestionCount > 0 
                      ? `Đạt tối thiểu ${examToConfirm.passQuestionCount} câu đúng` 
                      : `Mặc định đạt khi điểm ≥ 5.0 (đạt từ 50% số câu)`
                    }
                  </div>
                </div>

                <div className="grid grid-cols-12 gap-1 text-xs">
                  <div className="col-span-4 text-slate-500 font-medium">Thời gian kết thúc:</div>
                  <div className="col-span-8 text-rose-600 font-bold">
                    {formatEndTime(examToConfirm.endTime)}
                  </div>
                </div>
              </div>

              {/* Notice / Warning Block */}
              <div className="bg-amber-50 border-l-4 border-amber-500 p-4 rounded-r-xl space-y-1">
                <span className="text-[11px] font-extrabold text-amber-800 uppercase block tracking-wider">Lưu ý quan trọng:</span>
                <p className="text-amber-800 text-[11px] font-medium leading-relaxed">
                  Thời gian làm bài sẽ được tính ngay sau khi nhấn <strong className="text-amber-950">“Bắt đầu làm bài”</strong>. Hệ thống sẽ tự động nộp bài khi hết thời gian quy định.
                </p>
              </div>
            </div>

            {/* Modal Actions */}
            <div className="bg-slate-50 px-6 py-4 flex items-center justify-end gap-3 border-t border-slate-100">
              <button
                onClick={() => setExamToConfirm(null)}
                className="px-4 py-2 border border-slate-200 text-slate-500 hover:bg-slate-100 hover:text-slate-705 rounded-xl text-xs font-bold transition duration-150 cursor-pointer"
              >
                Hủy bỏ
              </button>
              <button
                onClick={handleConfirmStartExam}
                className="bg-blue-600 hover:bg-blue-700 text-white font-extrabold py-2 px-5 rounded-xl text-xs flex items-center gap-1.5 shadow-sm hover:shadow transition-all duration-150 active:scale-98 cursor-pointer"
              >
                Bắt đầu làm bài
              </button>
            </div>

          </div>
        </div>
      )}
      
      {/* Top Header banner */}
      <header className="bg-[#1E3A8A] text-white py-3 px-6 flex items-center justify-between border-b border-white/10 shadow-md z-30">
        <div className="flex items-center gap-3">
          {/* Mobile menu toggle (hamburger button) */}
          {!examStarted && (
            <button
              type="button"
              onClick={() => setIsMenuOpen(!isMenuOpen)}
              className="md:hidden p-2 hover:bg-white/10 rounded-lg text-white transition focus:outline-none cursor-pointer flex items-center justify-center mr-1"
              aria-label="Toggle navigation"
            >
              {isMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
            </button>
          )}

          <div className="w-10 h-10 flex items-center justify-center flex-shrink-0 select-none drop-shadow-md">
            <img 
              src={logoUrl} 
              alt="Hội Sinh viên Việt Nam Logo" 
              className="w-10 h-10 object-contain"
              referrerPolicy="no-referrer"
            />
          </div>
          <div>
            <h1 className="font-display font-extrabold text-xs md:text-sm tracking-wider uppercase leading-none">HỘI SINH VIÊN QNU</h1>
            <span className="text-[9px] text-white/70 uppercase font-bold tracking-widest mt-1 block">Trang thi trực tuyến</span>
          </div>
        </div>



        {/* Action controllers */}
        <div className="flex items-center gap-4 text-xs">
          

          <div className="hidden sm:flex items-center gap-2 border-r border-white/10 pr-4">
            <div className="w-8 h-8 rounded-full bg-white/10 text-white border border-white/15 flex items-center justify-center font-bold">
              <User className="w-4 h-4" />
            </div>
            <div className="text-left font-medium">
              <p className="text-slate-100">{currentStudent.fullName}</p>
              <p className="text-[10px] text-white/50 font-mono">MSSV: {currentStudent.username}</p>
            </div>
          </div>

          <button
            onClick={onLogout}
            className="flex items-center gap-1.5 bg-red-650 hover:bg-red-700 text-red-100 font-semibold px-3 py-2 rounded-lg transition"
          >
            <LogOut className="w-4 h-4" />
            Đăng xuất
          </button>
        </div>
      </header>

      {/* Mobile Drawer Menu Overlay */}
      {isMenuOpen && (
        <div 
          className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-40 md:hidden transition-opacity duration-300"
          onClick={() => setIsMenuOpen(false)}
        />
      )}

      {/* Floating Side Drawer for Mobile */}
      <div className={`fixed top-0 left-0 bottom-0 w-[290px] bg-white z-50 md:hidden shadow-2xl transition-transform duration-300 ease-in-out transform flex flex-col justify-between ${
        isMenuOpen ? 'translate-x-0' : '-translate-x-full'
      }`}>
        {/* Drawer Header */}
        <div className="p-4 border-b border-slate-100 flex items-center justify-between bg-[#1E3A8A] text-white shadow-sm">
          <div className="flex items-center gap-2">
            <img 
              src={logoUrl} 
              alt="QNU" 
              className="w-8 h-8 object-contain"
            />
            <div className="text-left">
              <h3 className="font-extrabold text-xs tracking-wider uppercase leading-none">HỘI SINH VIÊN QNU</h3>
            </div>
          </div>
          <button 
            type="button"
            onClick={() => setIsMenuOpen(false)}
            className="p-1.5 hover:bg-white/10 rounded-lg text-white transition focus:outline-none cursor-pointer"
            aria-label="Close menu"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Drawer Body - Scrollable content */}
        <div className="flex-1 overflow-y-auto p-4 space-y-4">
          {/* Student details display inside mobile menu */}
          <div className="bg-slate-50 p-3.5 rounded-xl border border-slate-200/50 shadow-sm">
            <div className="flex items-center gap-3 mb-2.5">
              <div className="w-8.5 h-8.5 rounded-full bg-[#1E3A8A]/10 text-[#1E3A8A] border border-[#1E3A8A]/10 flex items-center justify-center font-bold">
                <User className="w-4 h-4" />
              </div>
              <div className="text-left">
                <h4 className="font-extrabold text-slate-800 text-xs truncate max-w-[180px]">{currentStudent.fullName}</h4>
                <p className="text-[10px] text-slate-400 font-mono">MSSV: {currentStudent.username}</p>
              </div>
            </div>
            <div className="text-[10px] text-slate-500 space-y-1.5 pt-2 border-t border-slate-200/50 leading-relaxed font-semibold text-left">
              <p className="flex items-center gap-1.5">
                <GraduationCap className="w-3.5 h-3.5 shrink-0 text-slate-400" />
                Ngành: <span className="text-slate-700">{currentStudent.major}</span>
              </p>
              {currentStudent.facultyAssociation && (
                <p className="flex items-center gap-1.5">
                  <ShieldCheck className="w-3.5 h-3.5 shrink-0 text-slate-400" />
                  LCH: <span className="text-slate-700">{currentStudent.facultyAssociation}</span>
                </p>
              )}
            </div>
          </div>

          {/* Navigation Links inside Mobile Drawer */}
          <div className="flex flex-col gap-1.5">
            <h4 className="text-[10px] uppercase font-bold tracking-wider text-slate-400 pl-2 mb-1 text-left">Chức năng hệ thống</h4>
            
            <button
              type="button"
              onClick={() => { setActiveTab('onluyen'); setShowResult(null); setIsMenuOpen(false); }}
              className={`w-full flex items-center gap-3 px-3.5 py-3 rounded-xl text-xs font-bold text-left transition cursor-pointer ${
                activeTab === 'onluyen' ? 'bg-[#1E3A8A] text-white shadow-sm' : 'text-slate-600 hover:bg-slate-50'
              }`}
            >
              <BookOpen className="w-4.5 h-4.5 shrink-0" />
              <span className="truncate">Cuộc thi đang diễn ra</span>
            </button>

            <button
              type="button"
              onClick={() => { setActiveTab('lichsu'); setShowResult(null); setIsMenuOpen(false); }}
              className={`w-full flex items-center gap-3 px-3.5 py-3 rounded-xl text-xs font-bold text-left transition cursor-pointer ${
                activeTab === 'lichsu' ? 'bg-[#1E3A8A] text-white shadow-sm' : 'text-slate-600 hover:bg-slate-50'
              }`}
            >
              <History className="w-4.5 h-4.5 shrink-0" />
              <span className="truncate">Lịch sử tham gia</span>
            </button>

            <button
              type="button"
              onClick={() => { setActiveTab('bangxephang'); setShowResult(null); setIsMenuOpen(false); }}
              className={`w-full flex items-center gap-3 px-3.5 py-3 rounded-xl text-xs font-bold text-left transition cursor-pointer ${
                activeTab === 'bangxephang' ? 'bg-[#1E3A8A] text-white shadow-sm' : 'text-slate-600 hover:bg-slate-50'
              }`}
            >
              <Award className="w-4.5 h-4.5 shrink-0" />
              <span className="truncate">Bảng xếp hạng thành tích</span>
            </button>

            <button
              type="button"
              onClick={() => { setActiveTab('canhan'); setShowResult(null); setIsMenuOpen(false); }}
              className={`w-full flex items-center gap-3 px-3.5 py-3 rounded-xl text-xs font-bold text-left transition cursor-pointer ${
                activeTab === 'canhan' ? 'bg-[#1E3A8A] text-white shadow-sm' : 'text-slate-600 hover:bg-slate-50'
              }`}
            >
              <User className="w-4.5 h-4.5 shrink-0" />
              <span className="truncate">Cập nhật thông tin cá nhân</span>
            </button>
          </div>

          {/* Account Assistance Section */}
          <div className="bg-slate-50 border border-slate-200/55 p-3.5 rounded-xl text-[11px] space-y-1.5 text-slate-500 font-medium text-left">
            <h4 className="font-bold text-slate-700">Hỗ trợ tài khoản:</h4>
            <p className="leading-snug text-slate-500">Văn phòng Đoàn - Hội, Phòng 36, Tầng 3, Tòa 15 tầng, Trường Đại học Quy Nhơn</p>
            <p>Điện thoại: <span className="font-semibold text-slate-700">033 99 077 06</span></p>
            <p className="truncate">Email: <span className="font-semibold text-slate-[#1E3A8A]">hoisinhvien@qnu.edu.vn</span></p>
          </div>
        </div>

        {/* Drawer Footer - Red logout button */}
        <div className="p-4 border-t border-slate-100 bg-slate-50">
          <button
            type="button"
            onClick={() => { setIsMenuOpen(false); onLogout(); }}
            className="w-full flex items-center justify-center gap-2 bg-red-600 hover:bg-red-700 text-white py-2.5 rounded-xl font-bold text-xs transition duration-150 shadow-sm hover:shadow active:scale-98 cursor-pointer"
          >
            <LogOut className="w-4 h-4" />
            Đăng xuất tài khoản
          </button>
        </div>
      </div>

      {/* Main layout container split */}
      {examStarted && selectedExam ? (
        
        /* 🚨 ACTIVE QUIZ ROOM 🚨 */
        <div className="flex-1 grid grid-cols-1 lg:grid-cols-12 gap-6 p-4 md:p-6 relative">

          {/* 🔒 EXAM LOCKED OVERLAY — shown when time is up and submitting */}
          {examLocked && (
            <div className="absolute inset-0 z-50 bg-slate-900/80 backdrop-blur-sm flex flex-col items-center justify-center rounded-xl gap-4">
              <div className="bg-white rounded-2xl shadow-2xl p-8 flex flex-col items-center gap-4 max-w-sm text-center">
                <div className="w-16 h-16 rounded-full bg-red-100 flex items-center justify-center">
                  <Clock className="w-8 h-8 text-red-600" />
                </div>
                <h2 className="font-extrabold text-xl text-slate-800">Hết thời gian!</h2>
                <p className="text-slate-500 text-sm leading-relaxed">
                  Cuộc thi đã kết thúc. Bài làm của bạn đang được tự động nộp lên hệ thống...
                </p>
                <div className="flex items-center gap-2 text-blue-600 font-semibold text-sm">
                  <svg className="animate-spin h-4 w-4" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 22 6.477 22 12h-4z"></path>
                  </svg>
                  Đang nộp bài...
                </div>
              </div>
            </div>
          )}
          
          {/* Grid Left: Questions content */}
          <div className="lg:col-span-9 space-y-4">
            
            <div className="bg-white p-4 rounded-xl border border-rose-100 shadow-sm flex items-center justify-between gap-3">
              <div className="flex-1 min-w-0">
                <h2 className="font-display font-extrabold text-sm md:text-base text-slate-800 mt-1 uppercase truncate">
                  {selectedExam.title}
                </h2>
              </div>

              {/* Tab-switch violation indicator */}
              {tabSwitchCount > 0 && (
                <div className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl border text-xs font-bold shrink-0 ${
                  tabSwitchCount >= MAX_TAB_SWITCHES
                    ? 'bg-red-600 border-red-700 text-white'
                    : tabSwitchCount >= MAX_TAB_SWITCHES - 1
                    ? 'bg-red-100 border-red-400 text-red-700'
                    : 'bg-amber-100 border-amber-400 text-amber-700'
                }`}>
                  <span>⚠️</span>
                  <span>{tabSwitchCount}/{MAX_TAB_SWITCHES} vi phạm</span>
                </div>
              )}

              {/* Ticking physical timer clock */}
              <div className={`border rounded-xl px-4 py-2 flex items-center gap-2 font-mono text-medium shrink-0 ${
                timeLeft === 0
                  ? 'bg-red-600 border-red-700 text-white'
                  : timeLeft <= 60
                  ? 'bg-red-100 border-red-400 text-red-700 animate-pulse'
                  : timeLeft <= 300
                  ? 'bg-orange-50 border-orange-300 text-orange-700'
                  : 'bg-rose-50 border-rose-200 text-rose-700'
              }`}>
                <Clock className="w-4.5 h-4.5" />
                <span className="font-bold text-base md:text-lg">
                  {timeLeft === 0
                    ? 'HẾT GIỜ'
                    : `${Math.floor(timeLeft / 60).toString().padStart(2, '0')}:${Math.floor(timeLeft % 60).toString().padStart(2, '0')}`
                  }
                </span>
              </div>
            </div>



            {/* List questions to fill / Single Focus Question */}
            {focusMode ? (
              /* FOCUS MODE CARD */
              <div className="space-y-4 pt-1">
                {(() => {
                  const q = examQuestions[activeQuestionIdx];
                  if (!q) return null;
                  const isMarked = markedQuestions[q.id];
                  const unanswered = answers[q.id] === undefined;
                  const elapsed = questionTimes[q.id] || 0;
                  
                  return (
                    <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-6 space-y-6">
                      
                      {/* Top Meta info */}
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between border-b border-slate-100 pb-4 gap-3">
                        <div className="flex items-center gap-2">
                          <span className="bg-[#1E3A8A] text-white font-extrabold font-mono text-xs px-3 py-1 rounded-lg">
                            Câu {activeQuestionIdx + 1} / {examQuestions.length}
                          </span>
                        </div>

                        {/* Individual Question Ticking Display */}
                        {isPerQuestionTimeLimit && (
                          <div className="flex items-center gap-4">
                            <div className="text-rose-600 font-bold text-xs flex items-center gap-1.5">
                              <span className="relative flex h-2 w-2">
                                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-rose-400 opacity-75"></span>
                                <span className="relative inline-flex rounded-full h-2 w-2 bg-rose-500"></span>
                              </span>
                              <span>Riêng câu này còn:</span>
                              <span className={`font-mono px-2 py-0.5 rounded-lg border font-black ${
                                timeLeftPerQuestion <= 10 
                                  ? 'bg-rose-100 text-rose-700 border-rose-300 animate-pulse' 
                                  : 'bg-rose-55 text-rose-600 border-rose-150'
                              }`}>
                                {timeLeftPerQuestion}s
                              </span>
                            </div>
                          </div>
                        )}
                      </div>

                      {/* Progress Line Bar for Single Question Countdowns */}
                      {isPerQuestionTimeLimit && (
                        <div className="w-full bg-slate-100 h-2 rounded-full overflow-hidden">
                          <div
                            className={`h-full transition-all duration-1000 ${
                              (timeLeftPerQuestion / perQuestionLimitSec) < 0.25 
                                ? 'bg-rose-500' 
                                : (timeLeftPerQuestion / perQuestionLimitSec) < 0.5 
                                  ? 'bg-amber-500' 
                                  : 'bg-emerald-500'
                            }`}
                            style={{ width: `${(timeLeftPerQuestion / perQuestionLimitSec) * 100}%` }}
                          />
                        </div>
                      )}

                      {/* Main content of active question */}
                      <div className="space-y-4">
                        <p className="font-extrabold text-slate-800 text-sm md:text-base leading-relaxed">
                          {q.content}
                        </p>

                        <div className="grid grid-cols-1 gap-3 pt-2">
                          {q.options.map((opt, oIdx) => {
                            const isChosen = answers[q.id] === oIdx;
                            return (
                              <button
                                key={oIdx}
                                onClick={() => handleSelectAnswer(q.id, oIdx)}
                                className={`w-full text-left p-4 rounded-xl border text-xs sm:text-sm font-semibold flex items-center gap-3 transition active:scale-[0.995] duration-100 cursor-pointer ${
                                  isChosen 
                                    ? 'bg-blue-50 border-blue-450 text-[#1E3A8A] shadow-xs' 
                                    : 'bg-slate-50 border-slate-150 hover:bg-slate-100/80 text-slate-700'
                                }`}
                              >
                                <span className={`w-7 h-7 rounded-full flex items-center justify-center font-extrabold font-mono border text-xs flex-shrink-0 ${
                                  isChosen 
                                    ? 'bg-[#1E3A8A] text-white border-[#1E3A8A] shadow-xs' 
                                    : 'bg-white text-slate-500 border-slate-300'
                                }`}>
                                  {String.fromCharCode(65 + oIdx)}
                                </span>
                                <span className="flex-1 leading-relaxed">{opt}</span>
                              </button>
                            );
                          })}
                        </div>
                      </div>

                      {/* Lower navigational handles */}
                      <div className="flex items-center justify-between pt-6 border-t border-slate-100 gap-4">
                        <button
                          onClick={() => {
                            if (isPerQuestionTimeLimit) {
                              alert("Kỳ thi này được giới hạn thời gian từng câu hỏi. Bạn không thể quay lại câu hỏi trước!");
                              return;
                            }
                            if (activeQuestionIdx > 0) {
                              setActiveQuestionIdx(activeQuestionIdx - 1);
                            }
                          }}
                          disabled={activeQuestionIdx === 0 || isPerQuestionTimeLimit}
                          className="px-5 py-2.5 bg-slate-100 text-slate-650 hover:bg-slate-200 disabled:opacity-40 disabled:hover:bg-slate-100 rounded-xl text-xs font-bold transition flex items-center gap-1 cursor-pointer"
                          title={isPerQuestionTimeLimit ? "Chế độ từng câu không cho phép lùi lại" : ""}
                        >
                          ‹ Trước đó
                        </button>

                        <button
                          onClick={() => {
                            if (examLocked) return;
                            if (activeQuestionIdx < examQuestions.length - 1) {
                              setActiveQuestionIdx(activeQuestionIdx + 1);
                            } else {
                              const answerQty = Object.keys(answers).length;
                              setUnansweredCount(examQuestions.length - answerQty);
                              setShowConfirmSubmit(true);
                            }
                          }}
                          disabled={examLocked}
                          className={`px-5 py-2.5 rounded-xl text-xs font-bold transition flex items-center gap-1 ${
                            examLocked
                              ? 'bg-slate-300 text-slate-500 cursor-not-allowed opacity-60'
                              : activeQuestionIdx === examQuestions.length - 1
                              ? 'bg-emerald-600 hover:bg-emerald-700 text-white shadow-xs cursor-pointer'
                              : 'bg-[#1E3A8A] hover:bg-[#152e6f] text-white shadow-xs cursor-pointer'
                          }`}
                        >
                          {activeQuestionIdx === examQuestions.length - 1 ? 'Nộp bài thi ✓' : 'Tiếp theo ›'}
                        </button>
                      </div>

                    </div>
                  );
                })()}
              </div>
            ) : (
              /* SCROLL/LIST MODE */
              <div className="space-y-4 pt-1 pb-10">
                {examQuestions.map((q, idx) => {
                  const isActive = activeQuestionIdx === idx;
                  const elapsed = questionTimes[q.id] || 0;
                  const isMarked = markedQuestions[q.id];
                  
                  return (
                    <div 
                      key={q.id} 
                      id={`q-anchor-${q.id}`} 
                      onClick={() => setActiveQuestionIdx(idx)}
                      className={`bg-white p-5 rounded-xl border transition duration-200 space-y-4 cursor-pointer relative ${
                        isActive 
                          ? 'border-blue-450 shadow-xs ring-1 ring-blue-100' 
                          : 'border-slate-150 hover:border-slate-200 shadow-2xs'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex items-start gap-3">
                          <span className={`font-bold font-mono px-2 py-0.5 rounded text-[11px] mt-0.5 flex-shrink-0 ${
                            isActive ? 'bg-blue-600 text-white' : 'bg-slate-200 text-slate-600'
                          }`}>
                            Câu {idx + 1}
                          </span>
                          <p className="font-bold text-slate-800 text-sm leading-relaxed">{q.content}</p>
                        </div>

                        {/* Top corner review flag & time indicators */}
                        <div className="flex items-center gap-2 flex-shrink-0 text-[10px]">
                          {isMarked && (
                            <span className="text-amber-500 font-bold text-xs">*</span>
                          )}
                          <span className={`font-mono px-1.5 py-0.5 rounded font-bold ${
                            isActive ? 'bg-blue-50 text-blue-700 border border-blue-200 animate-pulse' : 'bg-slate-100 text-slate-500'
                          }`}>
                            {elapsed}s làm
                          </span>
                        </div>
                      </div>

                      <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5 pl-0 md:pl-10">
                        {q.options.map((opt, oIdx) => {
                          const isChosen = answers[q.id] === oIdx;
                          return (
                            <button
                              key={oIdx}
                              onClick={(e) => {
                                e.stopPropagation(); // prevent resetting activeQuestionIdx on card onClick
                                handleSelectAnswer(q.id, oIdx);
                                setActiveQuestionIdx(idx);
                              }}
                              className={`w-full text-left p-3 rounded-lg border text-xs font-semibold flex items-center gap-2.5 transition active:scale-[0.99] duration-100 cursor-pointer ${
                                isChosen 
                                  ? 'bg-blue-50 border-blue-400 text-blue-800 shadow-2xs' 
                                  : 'bg-slate-50 border-slate-100 hover:bg-slate-100/70 text-slate-650'
                              }`}
                            >
                              <span className={`w-6 h-6 rounded-full flex items-center justify-center font-bold font-mono border flex-shrink-0 ${
                                isChosen ? 'bg-blue-600 text-white border-blue-600' : 'bg-white text-slate-500 border-slate-300'
                              }`}>
                                {String.fromCharCode(65 + oIdx)}
                              </span>
                              <span className="flex-1 leading-relaxed">{opt}</span>
                            </button>
                          );
                        })}
                      </div>

                      {/* Individual control row in card footer */}
                      <div className="pl-0 md:pl-10 pt-2 flex items-center justify-between text-xs text-slate-400 border-t border-slate-100/70">
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            setMarkedQuestions(prev => ({
                              ...prev,
                              [q.id]: !prev[q.id]
                            }));
                          }}
                          className="hover:text-amber-600 text-[11px] font-semibold transition flex items-center gap-1 cursor-pointer"
                        >
                          {isMarked ? 'Hủy đánh dấu xem lại' : 'Đánh dấu câu hỏi này'}
                        </button>
                        <span className="text-[11px]">Đã làm câu này: <strong className="font-mono text-[#1E3A8A] font-bold">{elapsed} giây</strong></span>
                      </div>

                    </div>
                  );
                })}
              </div>
            )}

          </div>

          {/* Grid Right: Exam overview list, progress check */}
          <div className="lg:col-span-3 space-y-4">
            
            <div className="bg-white p-4 rounded-xl border border-slate-100 shadow-sm space-y-4 sticky top-4">
              <h3 className="font-display font-semibold text-xs text-slate-500 uppercase tracking-wider pb-2 border-b border-slate-100 mb-2">
                Tiến độ làm bài
              </h3>

              <div className="grid grid-cols-5 gap-2 pb-4">
                {examQuestions.map((q, idx) => {
                  const answered = answers[q.id] !== undefined;
                  const isCurrent = activeQuestionIdx === idx;
                  const isMarked = markedQuestions[q.id];
                  return (
                    <button
                      key={q.id}
                      onClick={() => {
                        if (isPerQuestionTimeLimit) {
                          alert("Kỳ thi này sử dụng hình thức tính thời gian riêng cho từng câu hỏi độc lập. Bạn phải làm tuần tự và không được tự ý nhảy câu!");
                          return;
                        }
                        setActiveQuestionIdx(idx);
                        if (!focusMode) {
                          setTimeout(() => {
                            const el = document.getElementById(`q-anchor-${q.id}`);
                            el?.scrollIntoView({ behavior: 'smooth', block: 'center' });
                          }, 50);
                        }
                      }}
                      className={`h-9 rounded-lg text-xs font-mono font-bold flex items-center justify-center transition relative ${
                        isCurrent
                          ? 'ring-2 ring-blue-500 bg-blue-100 text-blue-850 font-extrabold'
                          : isPerQuestionTimeLimit
                            ? 'bg-slate-50 border border-slate-150 text-slate-300 cursor-not-allowed opacity-60'
                            : answered 
                              ? 'bg-blue-600 text-white hover:bg-blue-700 cursor-pointer' 
                              : 'bg-slate-100 text-slate-500 hover:bg-slate-200 cursor-pointer'
                      }`}
                      title={isPerQuestionTimeLimit ? "Tiến trình câu hỏi bị khóa ở chế độ tính giờ từng câu" : ""}
                    >
                      {isPerQuestionTimeLimit && !isCurrent ? (
                        <span className="text-[10px]">Khóa</span>
                      ) : (
                        idx + 1
                      )}
                      {isMarked && !isPerQuestionTimeLimit && (
                        <span className="absolute -top-1 -right-1 text-[9px] drop-shadow-sm select-none">*</span>
                      )}
                    </button>
                  );
                })}
              </div>

              <div className="space-y-2.5 text-xs pt-2 border-t border-slate-100">
                <div className="flex justify-between text-slate-500">
                  <span>Tổng số câu hỏi:</span>
                  <span className="font-bold text-slate-705 font-mono">{examQuestions.length}</span>
                </div>
                <div className="flex justify-between text-slate-500">
                  <span>Đã trả lời:</span>
                  <span className="font-bold text-blue-600 font-mono">
                    {Object.keys(answers).length} / {examQuestions.length}
                  </span>
                </div>
              </div>

              <button
                onClick={() => {
                  if (examLocked) return;
                  const answerQty = Object.keys(answers).length;
                  setUnansweredCount(examQuestions.length - answerQty);
                  setShowConfirmSubmit(true);
                }}
                disabled={examLocked}
                className={`w-full font-bold py-2.5 rounded-xl text-xs flex items-center justify-center gap-2 shadow transition transform active:translate-y-0 ${
                  examLocked
                    ? 'bg-slate-300 text-slate-500 cursor-not-allowed opacity-60'
                    : 'bg-emerald-600 hover:bg-emerald-700 text-white hover:-translate-y-0.5 cursor-pointer'
                }`}
              >
                <Send className="w-4 h-4" />
                {examLocked ? 'Đang nộp bài...' : 'Nộp bài & Kết thúc'}
              </button>
            </div>

          </div>

        </div>

      ) : (

        /* 🏠 STANDARD STUDENT TABS (ÔN THI, LỊCH SỬ, THÔNG TIN CÁ NHÂN) 🏠 */
        <div className="flex-1 max-w-7xl w-full mx-auto p-4 md:p-6 grid grid-cols-1 md:grid-cols-12 gap-6">
          
          {/* Vertical Menu Sidebar on Desktop (Thanh menu theo chiều dọc) */}
          <div className="hidden md:block md:col-span-3 space-y-4">
            <div className="bg-white p-4 rounded-xl border border-slate-200/80 shadow-sm flex flex-col gap-1.5">
              <span className="text-[10px] uppercase font-bold tracking-wider text-slate-400 pl-2.5 mb-1.5 text-left block">
                Danh mục thi
              </span>
              
              <button
                type="button"
                onClick={() => { setActiveTab('onluyen'); setShowResult(null); }}
                className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-xs font-semibold text-left transition duration-150 cursor-pointer ${
                  activeTab === 'onluyen' 
                    ? 'bg-[#1E3A8A] text-white shadow-sm font-bold' 
                    : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
                }`}
              >
                <BookOpen className="w-4 h-4 shrink-0" />
                <span className="truncate">Cuộc thi đang diễn ra</span>
              </button>

              <button
                type="button"
                onClick={() => { setActiveTab('lichsu'); setShowResult(null); }}
                className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-xs font-semibold text-left transition duration-150 cursor-pointer ${
                  activeTab === 'lichsu' 
                    ? 'bg-[#1E3A8A] text-white shadow-sm font-bold' 
                    : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
                }`}
              >
                <History className="w-4 h-4 shrink-0" />
                <span className="truncate">Lịch sử tham gia</span>
              </button>

              <button
                type="button"
                onClick={() => { setActiveTab('bangxephang'); setShowResult(null); }}
                className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-xs font-semibold text-left transition duration-150 cursor-pointer ${
                  activeTab === 'bangxephang' 
                    ? 'bg-[#1E3A8A] text-white shadow-sm font-bold' 
                    : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
                }`}
              >
                <Award className="w-4 h-4 shrink-0" />
                <span className="truncate">Bảng xếp hạng thành tích</span>
              </button>

              <button
                type="button"
                onClick={() => { setActiveTab('canhan'); setShowResult(null); }}
                className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-xs font-semibold text-left transition duration-150 cursor-pointer ${
                  activeTab === 'canhan' 
                    ? 'bg-[#1E3A8A] text-white shadow-sm font-bold' 
                    : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
                }`}
              >
                <User className="w-4 h-4 shrink-0" />
                <span className="truncate">Cập nhật thông tin cá nhân</span>
              </button>
            </div>

            {/* Account Assistance Info Box */}
            <div className="bg-slate-50 border border-slate-200/50 p-4 rounded-xl text-xs space-y-1.5 text-slate-500 font-medium text-left">
              <h4 className="font-bold text-slate-700 pb-1 border-b border-slate-200/40 mb-1.5">Hỗ trợ tài khoản:</h4>
              <p className="leading-relaxed">Văn phòng Đoàn - Hội, Phòng 36, Tầng 3, Tòa 15 tầng, Trường Đại học Quy Nhơn</p>
              <p>Điện thoại: <span className="font-semibold text-slate-700">033 99 077 06</span></p>
              <p className="truncate">Email: <span className="font-semibold text-[#1E3A8A]">hoisinhvien@qnu.edu.vn</span></p>
            </div>
          </div>

          {/* Right principal view content */}
          <div className="md:col-span-9 space-y-6">
            
            {showResult ? (
              
              /* 📝 VIEW RESULT EXPOSITION PANEL 📝 */
              <div className="bg-white p-5 md:p-8 rounded-xl border border-slate-100 shadow-sm space-y-6 animate-fade-in text-slate-700 text-xs">
                
                <div className="text-center space-y-2 pb-6 border-b border-slate-100">
                  <div className="w-14 h-14 bg-emerald-50 text-emerald-600 rounded-full flex items-center justify-center mx-auto shadow-inner">
                    <ShieldCheck className="w-8 h-8" />
                  </div>
                  <h2 className="font-display font-extrabold text-base uppercase text-slate-800">Cảm ơn bạn đã nộp bài thành công</h2>
                  <p className="text-xs text-slate-400">Hệ thống thi trực tuyến Hội Sinh viên QNU đã ghi nhận và lưu bài làm của bạn thành công!</p>
                </div>

                {/* Score details banner */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div className="bg-slate-50 p-4 rounded-xl border border-slate-100 text-center flex flex-col justify-center min-h-[92px]">
                    <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest block">Điểm số đạt được</span>
                    {(() => {
                      const exam = exams.find(e => e.id === showResult.examId);
                      const isEnded = exam ? exam.status === 'Đã kết thúc' : false;
                      if (isEnded) {
                        return (
                          <span className="text-3xl font-mono font-extrabold text-blue-600 tracking-tight block mt-1">
                            {showResult.score} <span className="text-xs text-slate-500 font-sans">/ {showResult.totalPoints}</span>
                          </span>
                        );
                      } else {
                        return (
                          <span className="text-[11px] font-semibold text-slate-500 bg-slate-100/80 px-2 py-1.5 rounded-lg block mt-2 font-sans">
                            Chờ công bố sau khi cuộc thi kết thúc
                          </span>
                        );
                      }
                    })()}
                  </div>

                  <div className="bg-slate-50 p-4 rounded-xl border border-slate-100 text-center flex flex-col justify-center min-h-[92px]">
                    <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest block">Kết quả chung</span>
                    {(() => {
                      const exam = exams.find(e => e.id === showResult.examId);
                      const isEnded = exam ? exam.status === 'Đã kết thúc' : false;
                      if (isEnded) {
                        return (
                          <span className={`text-base font-extrabold block mt-2 ${
                            showResult.isPassed ? 'text-emerald-600' : 'text-red-500'
                          }`}>
                            {showResult.isPassed ? 'ĐẠT (PASSED)' : 'CHƯA ĐẠT'}
                          </span>
                        );
                      } else {
                        return (
                          <span className="text-[11px] font-semibold text-slate-500 bg-slate-100/80 px-2 py-1.5 rounded-lg block mt-2 font-sans">
                            Chờ công bố sau khi cuộc thi kết thúc
                          </span>
                        );
                      }
                    })()}
                  </div>

                  <div className="bg-slate-50 p-4 rounded-xl border border-slate-100 text-center">
                    <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest block">Thời gian làm bài</span>
                    <span className="text-base font-mono font-extrabold text-slate-700 block mt-2">
                      {formatDurationToMMSS(showResult.durationUsed)}
                    </span>
                  </div>
                </div>



                <div className="flex justify-end gap-2.5">
                  <button
                    onClick={() => setShowResult(null)}
                    className="bg-blue-600 hover:bg-blue-700 text-white font-semibold py-2 px-4 rounded-xl text-xs transition"
                  >
                    Về danh sách thi
                  </button>
                </div>
              </div>

            ) : activeTab === 'onluyen' ? (
              
              /* 📱 EXAMS SELECTION HOME TAB 📱 */
              <div className="space-y-6">
                
                {/* Visual Banner card */}
                <div className="bg-gradient-to-br from-blue-700 via-blue-600 to-indigo-800 text-white p-6 rounded-xl relative overflow-hidden shadow">
                  <div className="absolute top-0 right-0 w-80 h-80 bg-blue-550 rounded-full mix-blend-multiply filter blur-3xl opacity-20 translate-x-20 -translate-y-20"></div>
                  <div className="relative z-10 space-y-2">
                    <h2 className="font-display font-extrabold text-base md:text-lg uppercase tracking-wide">
                      CHÀO MỪNG, {currentStudent.fullName.toUpperCase()}!
                    </h2>
                    <p className="text-xs text-blue-100 max-w-xl leading-relaxed">
                      Chào mừng bạn đến với hệ thống thi trực tuyến của Hội Sinh viên Việt Nam Trường Đại học Quy Nhơn. Hãy lựa chọn các cuộc thi, chương trình tìm hiểu kiến thức, hoạt động học tập và rèn luyện đang diễn ra để tham gia và nâng cao kỹ năng, kiến thức của bản thân.
                    </p>
                  </div>
                </div>

                {/* Sub title category list */}
                <div className="space-y-3">
                  <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 pb-2 border-b border-slate-100">
                    <h3 className="font-display font-black text-sm text-slate-800 uppercase tracking-wider">DANH SÁCH CUỘC THI ĐANG DIỄN RA</h3>
                    <div className="flex items-center gap-2">
                      <span className="text-xs text-slate-500 font-bold whitespace-nowrap">Năm học:</span>
                      <select
                        id="student-academic-year-filter"
                        value={selectedAcademicYear}
                        onChange={(e) => setSelectedAcademicYear(e.target.value)}
                        className="bg-white border border-slate-200 text-slate-705 text-xs rounded-lg px-2.5 py-1.5 font-bold focus:outline-none focus:ring-2 focus:ring-blue-500 cursor-pointer shadow-xs min-w-[130px]"
                      >
                        <option value="all">Tất cả năm học</option>
                        {academicYears.map((year) => (
                          <option key={year} value={year}>
                            Năm học {year}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>
                  
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {(() => {
                      const filteredExams = exams.filter(exam => {
                        if (exam.isPublished === false) return false;
                        if (selectedAcademicYear === 'all') return true;
                        return (exam.academicYear || '2025-2026') === selectedAcademicYear;
                      });

                      const sortedFilteredExams = [...filteredExams].sort((a, b) => {
                        // 1. Sort by status priority: "Đang diễn ra" (3), "Sắp diễn ra" (2), "Đã kết thúc" (1)
                        const getPriority = (status: string) => {
                          if (status === 'Đang diễn ra') return 3;
                          if (status === 'Sắp diễn ra') return 2;
                          if (status === 'Đã kết thúc') return 1;
                          return 0;
                        };
                        const aPriority = getPriority(a.status);
                        const bPriority = getPriority(b.status);
                        if (aPriority !== bPriority) {
                          return bPriority - aPriority;
                        }
                        
                        // 2. Newest first (by startTime) within each status category
                        const aTime = new Date(a.startTime).getTime() || 0;
                        const bTime = new Date(b.startTime).getTime() || 0;
                        if (aTime !== bTime) {
                          return bTime - aTime;
                        }
                        return b.id.localeCompare(a.id);
                      });

                      if (sortedFilteredExams.length === 0) {
                        return (
                          <div className="col-span-full bg-slate-50 border border-dashed border-slate-200 rounded-xl p-8 text-center space-y-2">
                            <FileText className="w-8 h-8 text-slate-400 mx-auto" />
                            <p className="text-xs font-semibold text-slate-500">
                              Không có cuộc thi nào của năm học đã chọn.
                            </p>
                          </div>
                        );
                      }

                      return sortedFilteredExams.map(exam => {
                        const isActive = exam.status === 'Đang diễn ra';
                        return (
                          <div key={exam.id} className="bg-white p-5 rounded-xl border border-slate-100 shadow-sm flex flex-col justify-between hover:border-blue-300 transition-all duration-150">
                            <div className="space-y-2">
                              <div className="flex items-center justify-between gap-2">
                                <span className="font-mono font-bold text-[10px] text-slate-400">Mã đề: {exam.id}</span>
                                <span className={`px-2 py-0.5 rounded text-[9px] font-black uppercase ${
                                  isActive 
                                    ? 'bg-emerald-50 text-emerald-700 border border-emerald-200' 
                                    : 'bg-slate-100 text-slate-500 border border-slate-200'
                                }`}>
                                  {exam.status}
                                </span>
                              </div>

                              <h4 className="font-sans font-bold text-sm text-slate-800 leading-snug">
                                {exam.title}
                              </h4>

                              <div className="space-y-1 text-slate-500 text-[11px] font-medium pt-1">
                                <p className="flex items-center gap-1">Thời gian: <span className="font-semibold font-mono text-slate-705">{exam.duration} phút</span></p>
                                <p className="flex items-center gap-1">Thang điểm tối đa: <span className="font-semibold font-mono text-slate-705">{exam.totalPoints}</span></p>
                                <p className="flex items-center gap-1">
                                  Số lần thi: <span className="font-semibold font-mono text-slate-705">
                                    {exam.maxAttempts && exam.maxAttempts > 0 
                                      ? `${submissions.filter(s => s.studentId === currentStudent.username && s.examId === exam.id).length} / ${exam.maxAttempts} lần` 
                                      : "Không giới hạn"
                                    }
                                  </span>
                                </p>
                                <p className="flex items-center gap-1 uppercase text-[10px] text-slate-400">Mở: {formatDateTimeToDDMMYY(exam.startTime)}</p>
                                <p className="flex items-center gap-1 uppercase text-[10px] text-slate-400">Đóng: {formatDateTimeToDDMMYY(exam.endTime)}</p>
                              </div>
                            </div>

                            <div className="pt-4 mt-2 border-t border-slate-50 flex items-center justify-between">
                              <span className="text-[10px] font-medium text-slate-400">Đã nộp: {exam.submittedCount}/{exam.studentCount}</span>
                              {(() => {
                                const studentAttempts = submissions.filter(
                                  s => s.studentId === currentStudent.username && s.examId === exam.id
                                ).length;
                                const hasExceeded = exam.maxAttempts !== undefined && exam.maxAttempts > 0 && studentAttempts >= exam.maxAttempts;
                                const isBtnDisabled = !isActive || hasExceeded;
                                return (
                                  <button
                                    onClick={() => handleStartExam(exam)}
                                    disabled={isBtnDisabled}
                                    className={`px-3 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 transition active:scale-[0.98] ${
                                      hasExceeded
                                        ? 'bg-red-50 text-red-600 border border-red-200 cursor-not-allowed'
                                        : isActive 
                                        ? 'bg-blue-600 hover:bg-blue-700 text-white shadow-xs' 
                                        : 'bg-slate-100 text-slate-400 border border-slate-200 cursor-not-allowed'
                                    }`}
                                  >
                                    {hasExceeded ? 'Hết lượt thi' : 'Vào làm bài'}
                                  </button>
                                );
                              })()}
                            </div>
                          </div>
                        );
                      });
                    })()}
                  </div>
                </div>

              </div>

            ) : activeTab === 'lichsu' ? (
              
              /* 📅 MY COMPLETED RESULTS GRID 📅 */
              <div className="bg-white rounded-xl border border-slate-100 shadow-sm overflow-hidden flex flex-col justify-between p-5 space-y-4">
                <div>
                  <h3 className="font-display font-black text-sm text-slate-800 uppercase tracking-wider">Lịch sử bài kiểm tra của bạn</h3>
                  <p className="text-slate-400 text-xs mt-0.5">Danh sách các bài thi trắc nghiệm bạn đã tham gia trong các chương trình học tập, rèn luyện và hoạt động của Hội Sinh viên Việt Nam Trường Đại học Quy Nhơn.</p>
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse text-xs">
                    <thead>
                      <tr className="bg-slate-50 border-b border-slate-150 text-slate-500 font-bold uppercase tracking-wider">
                        <th className="py-2.5 px-4">Tên cuộc thi</th>
                        <th className="py-2.5 px-4 text-center">Thời lượng</th>
                        <th className="py-2.5 px-4 text-center">Nộp bài lúc</th>
                        <th className="py-2.5 px-4 text-center">Thang điểm</th>
                        <th className="py-2.5 px-4 text-center">Đánh giá</th>
                        <th className="py-2.5 px-4 text-center">Chi tiết</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 font-medium text-slate-700">
                      {studentHistory.length === 0 ? (
                        <tr>
                          <td colSpan={6} className="py-8 text-center text-slate-400">
                            Chưa có dữ liệu tham gia cuộc thi trực tuyến!
                          </td>
                        </tr>
                      ) : (
                        studentHistory.map(sub => (
                          <tr key={sub.id} className="hover:bg-slate-50/20">
                            <td className="py-3 px-4">
                              <span className="font-bold text-slate-800 text-xs block">{sub.examTitle}</span>
                              <span className="text-[10px] text-slate-400 font-mono">Mã nộp: {sub.id}</span>
                            </td>
                            <td className="py-3 px-4 text-center font-mono font-semibold text-slate-600 bg-slate-50/30">
                              {formatDurationToMMSS(sub.durationUsed)}
                            </td>
                            <td className="py-3 px-4 text-center text-slate-500 font-mono">{formatDateTimeToDDMMYY(sub.submittedAt)}</td>
                            <td className="py-3 px-4 text-center">
                              {(() => {
                                const exam = exams.find(e => e.id === sub.examId);
                                const isEnded = exam ? exam.status === 'Đã kết thúc' : false;
                                return isEnded ? (
                                  <span className="font-mono font-extrabold text-blue-600 py-1 px-2 rounded bg-blue-50">
                                    {sub.score} / {sub.totalPoints}
                                  </span>
                                ) : (
                                  <span className="text-[10px] font-bold text-slate-500 py-1 px-2 rounded bg-slate-100 flex items-center justify-center gap-1 mx-auto max-w-[110px]" title="Chờ công bố sau khi cuộc thi kết thúc">
                                    Chờ công bố
                                  </span>
                                );
                              })()}
                            </td>
                            <td className="py-3 px-4 text-center">
                              {(() => {
                                const exam = exams.find(e => e.id === sub.examId);
                                const isEnded = exam ? exam.status === 'Đã kết thúc' : false;
                                return isEnded ? (
                                  <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                                    sub.isPassed ? 'bg-emerald-50 text-emerald-700' : 'bg-red-50 text-red-700'
                                  }`}>
                                    {sub.isPassed ? 'ĐẠT' : 'CHƯA ĐẠT'}
                                  </span>
                                ) : (
                                  <span className="text-[10px] font-bold text-slate-500 py-1 px-2 rounded bg-slate-100 flex items-center justify-center gap-1 mx-auto max-w-[110px]" title="Chờ đánh giá sau khi cuộc thi kết thúc">
                                    Chờ đánh giá
                                  </span>
                                );
                              })()}
                            </td>
                            <td className="py-3 px-4 text-center">
                              {(() => {
                                const exam = exams.find(e => e.id === sub.examId);
                                const isEnded = exam ? exam.status === 'Đã kết thúc' : false;
                                return isEnded ? (
                                  <button
                                    onClick={() => setReviewingSubmission(sub)}
                                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-indigo-50 text-indigo-700 text-[10px] font-bold hover:bg-indigo-100 transition cursor-pointer"
                                  >
                                    Xem lại
                                  </button>
                                ) : (
                                  <span className="text-[10px] text-slate-300 font-medium">—</span>
                                );
                              })()}
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </div>

            ) : activeTab === 'bangxephang' ? (
              
              /* 🏆 BẢNG XẾP HẠNG THÀNH TÍCH 🏆 */
              <div className="bg-white rounded-xl border border-slate-100 shadow-sm p-6 space-y-6 animate-fade-in text-xs text-slate-700 font-medium">
                {/* Header title & desc */}
                <div className="flex flex-col md:flex-row md:items-center justify-between border-b border-slate-100 pb-5 gap-4">
                  <div>
                    <h3 className="font-display font-black text-sm md:text-base text-slate-800 uppercase tracking-wider flex items-center gap-2">
                      BẢNG XẾP HẠNG THÀNH TÍCH HỌC TẬP & PHONG TRÀO SINH VIÊN QNU
                    </h3>
                    <p className="text-slate-400 text-xs mt-1 font-normal">Hệ thống tự động xếp hạng kết quả dựa trên độ chính xác của bài làm và thời gian hoàn thành bài thi. Trường hợp các thí sinh có cùng điểm số, hệ thống sẽ ưu tiên xếp hạng thí sinh có thời gian hoàn thành nhanh hơn.</p>
                  </div>
                  
                  {/* Select Exam Dropdown */}
                  <div className="shrink-0 flex items-center gap-2">
                    <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">Chọn cuộc thi:</span>
                    <select
                      value={selectedLeaderboardExamId}
                      onChange={(e) => {
                        setSelectedLeaderboardExamId(e.target.value);
                        setLeaderboardSearch('');
                        setLeaderboardMajorFilter('all');
                      }}
                      className="bg-[#F8FAFC] border border-slate-200 text-xs font-bold px-3 py-2 rounded-xl text-slate-700 focus:outline-[#1E3A8A] focus:border-[#1E3A8A] cursor-pointer max-w-[280px]"
                    >
                      {(() => {
                        const published = exams.filter(e => e.isPublished !== false);
                        const ongoing = published
                          .filter(e => e.status === 'Đang diễn ra')
                          .sort((a, b) => b.startTime.localeCompare(a.startTime));
                        const ended = published
                          .filter(e => e.status === 'Đã kết thúc')
                          .sort((a, b) => b.endTime.localeCompare(a.endTime));
                        const upcoming = published
                          .filter(e => e.status === 'Sắp diễn ra')
                          .sort((a, b) => a.startTime.localeCompare(b.startTime));
                        const sorted = [...ongoing, ...ended, ...upcoming];
                        return sorted.map(exam => (
                          <option key={exam.id} value={exam.id}>
                            {exam.status === 'Đang diễn ra' ? '🟢 ' : exam.status === 'Đã kết thúc' ? '⚫ ' : '🔵 '}
                            [{exam.id}] {exam.title}
                          </option>
                        ));
                      })()}
                    </select>
                  </div>
                </div>

                {selectedLeaderboardExam ? (
                  selectedLeaderboardExam.status === 'Đã kết thúc' ? (
                    <>
                    {/* Key Stats Cards */}
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                      {/* Stat 1: Participation Count */}
                      <div className="bg-[#EFF6FF] border border-[#BFDBFE] rounded-xl p-4 flex items-center gap-4">
                        <div className="p-3 bg-blue-100 rounded-xl text-blue-600">
                          <Users className="w-5.5 h-5.5" />
                        </div>
                        <div>
                          <span className="text-[10px] text-blue-500 font-black uppercase tracking-wider block">Tổng số thí sinh</span>
                          <span className="font-mono text-lg font-black text-blue-800 leading-none block">
                            {leaderboardStats.totalCount} <span className="text-xs text-blue-600 font-normal font-sans">sinh viên</span>
                          </span>
                        </div>
                      </div>

                      {/* Stat 2: Average Score */}
                      <div className="bg-[#ECFDF5] border border-[#A7F3D0] rounded-xl p-4 flex items-center gap-4">
                        <div className="p-3 bg-emerald-100 rounded-xl text-emerald-600">
                          <CheckCircle className="w-5.5 h-5.5" />
                        </div>
                        <div>
                          <span className="text-[10px] text-emerald-550 font-black uppercase tracking-wider block">Điểm trung bình</span>
                          <span className="font-mono text-lg font-black text-[#047857] leading-none block">
                            {leaderboardStats.avgScore} <span className="text-xs text-emerald-600 font-normal font-sans">/ {selectedLeaderboardExam.totalPoints}</span>
                          </span>
                        </div>
                      </div>

                      {/* Stat 3: Fastest Time */}
                      <div className="bg-[#FFFBEB] border border-[#FDE68A] rounded-xl p-4 flex items-center gap-4">
                        <div className="p-3 bg-amber-100 rounded-xl text-amber-600">
                          <Zap className="w-5.5 h-5.5" />
                        </div>
                        <div>
                          <span className="text-[10px] text-amber-500 font-black uppercase tracking-wider block">Nhanh kỷ lục nhất</span>
                          <span className="font-mono text-lg font-black text-amber-800 leading-none block">
                            {leaderboardStats.totalCount > 0 ? formatDurationToMMSS(leaderboardStats.minDuration) : "N/A"}
                          </span>
                        </div>
                      </div>
                    </div>

                    {/* Filters & Search Row */}
                    <div className="bg-slate-50 rounded-xl p-4 gap-4 grid grid-cols-1 md:grid-cols-12 items-center">
                      <div className="md:col-span-7 relative">
                        <span className="absolute inset-y-0 left-3 flex items-center text-slate-400">
                          <Search className="w-4 h-4" />
                        </span>
                        <input
                          type="text"
                          placeholder="Tìm nhanh thí sinh theo Họ tên hoặc MSSV..."
                          value={leaderboardSearch}
                          onChange={(e) => setLeaderboardSearch(e.target.value)}
                          className="w-full bg-white border border-slate-200 rounded-xl pl-9 pr-4 py-2 text-xs focus:ring-2 focus:ring-blue-500/20 text-slate-700 focus:outline-[#1E3A8A]"
                        />
                      </div>
                      
                      <div className="md:col-span-5 flex items-center gap-2">
                        <span className="text-[11px] text-slate-500 font-bold uppercase tracking-wider shrink-0">Liên Chi hội:</span>
                        <select
                          value={leaderboardMajorFilter}
                          onChange={(e) => setLeaderboardMajorFilter(e.target.value)}
                          className="w-full bg-white border border-slate-200 py-1.5 px-2.5 rounded-xl text-xs cursor-pointer focus:ring-2 focus:ring-blue-500/20 text-slate-700 focus:outline-[#1E3A8A]"
                        >
                          <option value="all">Tất cả Liên Chi hội</option>
                          {FACULTY_ASSOCIATIONS.map(f => (
                            <option key={f} value={f}>{f}</option>
                          ))}
                        </select>
                      </div>
                    </div>


                    {/* Explanation of Score System hidden */}

                    {/* Leaderboard Competitors Table */}
                    <div className="overflow-x-auto border border-slate-150 rounded-xl bg-white">
                      <table className="w-full text-left border-collapse text-xs">
                        <thead>
                          <tr className="bg-slate-50 border-b border-slate-200 text-slate-500 font-bold uppercase tracking-wider select-none text-[10px]">
                            <th className="py-3.5 px-4 text-center w-24">Thứ hạng</th>
                            <th className="py-3.5 px-4">Thông tin Thí sinh</th>
                            <th className="py-3.5 px-4 text-center">Độ chính xác</th>
                            <th className="py-3.5 px-4 text-center">Thời lượng</th>
                            <th className="py-3.5 px-4 text-center">Điểm BXH</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100 font-medium text-slate-700">
                          {filteredLeaderboard.length === 0 ? (
                            <tr>
                              <td colSpan={5} className="py-12 text-center text-slate-400 font-bold">
                                {bestSubmissionsByStudent.length === 0 
                                  ? "Kỳ thi này hiện chưa có sinh viên nào tham gia bài thi. Hãy tiên phong chinh phục cuộc thi ngay!"
                                  : "Không tìm thấy thí sinh với từ khóa truy vấn."}
                              </td>
                            </tr>
                          ) : (
                            filteredLeaderboard.map((item, index) => {
                              const rank = index + 1;
                              
                              let rankBadge = null;
                              if (rank === 1) {
                                rankBadge = (
                                  <span className="bg-yellow-50 text-yellow-800 border border-yellow-300 rounded-full w-7 h-7 flex items-center justify-center font-black text-sm mx-auto shadow-xs" title="Hạng 1">
                                    🥇
                                  </span>
                                );
                              } else if (rank === 2) {
                                rankBadge = (
                                  <span className="bg-slate-100 text-slate-800 border border-slate-300 rounded-full w-7 h-7 flex items-center justify-center font-black text-sm mx-auto shadow-xs" title="Hạng 2">
                                    🥈
                                  </span>
                                );
                              } else if (rank === 3) {
                                rankBadge = (
                                  <span className="bg-amber-50 text-amber-800 border border-amber-300 rounded-full w-7 h-7 flex items-center justify-center font-black text-sm mx-auto shadow-xs" title="Hạng 3">
                                    🥉
                                  </span>
                                );
                              } else {
                                rankBadge = (
                                  <span className="text-slate-500 font-mono font-bold text-xs">
                                    {rank}
                                  </span>
                                );
                              }

                              const isCurrentUser = item.studentId === currentStudent.username;

                              return (
                                <tr 
                                  key={item.id} 
                                  className={`transition hover:bg-slate-50/20 ${
                                    isCurrentUser 
                                      ? 'bg-amber-50/45 border-l-4 border-l-amber-500' 
                                      : ''
                                  }`}
                                >
                                  {/* Rank Column */}
                                  <td className="py-3 px-4 text-center">
                                    <div className="flex justify-center items-center">
                                      {rankBadge}
                                    </div>
                                  </td>
                                  
                                  {/* Name & Major Info Column */}
                                  <td className="py-3 px-4">
                                    <div className="flex items-center gap-2">
                                      <span className="font-extrabold text-slate-800 text-xs text-left leading-none">
                                        {item.studentName}
                                      </span>
                                      {isCurrentUser && (
                                        <span className="bg-amber-100 text-amber-800 text-[9px] font-black uppercase px-2 py-0.5 rounded-full border border-amber-305 animate-pulse shrink-0">
                                          Bạn
                                        </span>
                                      )}
                                    </div>
                                    <span className="text-[10px] text-slate-400 font-sans block mt-1.5 font-normal">
                                      {getStudentFaculty(item.studentId, item.studentMajor)}
                                    </span>
                                  </td>
                                  
                                  {/* Score & Accuracy Column */}
                                  <td className="py-3 px-4 text-center">
                                    <div className="font-mono font-semibold text-slate-800 text-xs text-center">
                                      {item.score} <span className="text-slate-400">/ {item.totalPoints}</span>
                                    </div>
                                    <div className="w-24 bg-slate-100 h-1.5 rounded-full overflow-hidden mx-auto mt-1">
                                      <div 
                                        className={`h-full ${
                                          item.score >= 8 
                                            ? 'bg-emerald-500' 
                                            : item.score >= 5 
                                              ? 'bg-blue-500' 
                                              : 'bg-rose-500'
                                        }`}
                                        style={{ width: `${item.accuracyPercentage}%` }}
                                      />
                                    </div>
                                  </td>
                                  
                                  {/* Duration Used Column */}
                                  <td className="py-3 px-4 text-center font-mono text-xs font-semibold text-slate-600 bg-slate-50/10">
                                    <span className="flex items-center justify-center gap-1.5">
                                      <Clock className="w-3.5 h-3.5 text-slate-400 font-normal" />
                                      {formatDurationToMMSS(item.durationUsed)}
                                    </span>
                                  </td>
                                  
                                  {/* Rating Unified Score Column */}
                                  <td className="py-3 px-4 text-center">
                                    <span className={`px-2.5 py-1 rounded-xl text-xs font-mono font-extrabold flex items-center justify-center gap-1 mx-auto max-w-[85px] border ${
                                      rank === 1 
                                        ? 'bg-yellow-50 text-yellow-700 border-yellow-250' 
                                        : rank === 2 
                                          ? 'bg-slate-50 text-slate-600 border-slate-205' 
                                          : rank === 3 
                                            ? 'bg-amber-50/50 text-amber-700 border-amber-205' 
                                            : 'bg-blue-50 text-blue-700 border-blue-150'
                                    }`}>
                                      <Medal className="w-3.5 h-3.5 shrink-0" />
                                      {item.ratingScore.toLocaleString()}
                                    </span>
                                  </td>
                                </tr>
                              );
                            })
                          )}
                        </tbody>
                      </table>
                    </div>
                  </>
                  ) : (
                    <div className="bg-[#F8FAFC] border border-slate-150 rounded-2xl p-8 md:p-12 text-center max-w-lg mx-auto my-6 space-y-4">
                      <h3 className="font-sans font-extrabold text-[#003B7C] uppercase tracking-normal text-sm">
                        Bảng xếp hạng đang được khóa
                      </h3>
                      <p className="text-slate-500 text-xs leading-relaxed font-normal">
                        Kết quả bài thi và thứ hạng thành tích của cuộc thi <strong>"[{selectedLeaderboardExam.id}] {selectedLeaderboardExam.title}"</strong> đang được tạm ẩn nhằm bảo đảm tính khách quan, bảo mật và công bằng cho các thí sinh khác đang tham gia.
                      </p>
                      <div className="bg-blue-50/50 border border-blue-100 rounded-xl p-3.5 text-blue-800 text-[11px] font-semibold">
                        Hệ thống sẽ tự động công bố bảng xếp hạng ngay khi thời gian tổ chức cuộc thi chính thức kết thúc.
                      </div>
                    </div>
                  )
                ) : (
                  <div className="py-12 text-center text-slate-400 font-semibold text-sm">
                    Vui lòng chọn một cuộc thi để hệ thống tải dữ liệu bảng xếp hạng.
                  </div>
                )}
              </div>

            ) : (
              
              /* 👤 CAP NHAT PROFILE TAB 👤 */
              <div className="bg-white p-6 rounded-xl border border-slate-100 shadow-sm space-y-4">
                <div>
                  <h3 className="font-display font-black text-sm text-slate-800 uppercase tracking-wider">Thông tin sinh viên QNU</h3>
                  <p className="text-slate-400 text-xs mt-0.5">Đề nghị cập nhật thông tin chính xác phục vụ cấp chứng nhận sau cuộc thi (nếu có).</p>
                </div>

                {profileSuccess && (
                  <div className="p-3 bg-emerald-50 border-l-4 border-emerald-500 text-emerald-700 font-semibold rounded-r">
                    {profileSuccess}
                  </div>
                )}

                <form onSubmit={handleUpdateProfile} className="space-y-4 text-xs text-slate-700 font-medium">
                  
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-[11px] font-semibold text-slate-500 uppercase tracking-wider mb-1">Mã sinh viên (Không thể sửa)</label>
                      <input
                        type="text"
                        disabled
                        value={currentStudent.username}
                        className="w-full px-3 py-2 border border-slate-200 bg-slate-100 text-slate-500 rounded-lg font-mono focus:outline-none"
                      />
                    </div>

                    <div>
                      <label className="block text-[11px] font-semibold text-slate-500 uppercase tracking-wider mb-1">Họ và tên *</label>
                      <input
                        type="text"
                        required
                        value={fullName}
                        onChange={(e) => setFullName(e.target.value)}
                        className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:ring-2 focus:ring-blue-500/20"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-[11px] font-semibold text-slate-500 uppercase tracking-wider mb-1">Ngày sinh (dd/mm/yyyy) *</label>
                      <input
                        type="text"
                        required
                        placeholder="Ví dụ: 15/10/2002"
                        value={dob}
                        onChange={(e) => setDob(e.target.value)}
                        className="w-full px-3 py-2 border border-slate-200 rounded-lg font-mono focus:outline-none focus:ring-2 placeholder:text-slate-400 text-sm"
                      />
                    </div>

                    <div>
                      <label className="block text-[11px] font-semibold text-slate-500 uppercase tracking-wider mb-1">Giới tính</label>
                      <div className="flex gap-4 py-2 font-semibold">
                        {['Nam', 'Nữ', 'Khác'].map(opt => (
                          <label key={opt} className="flex items-center gap-1.5 cursor-pointer">
                            <input
                              type="radio"
                              name="profile-gender"
                              checked={gender === opt}
                              onChange={() => setGender(opt)}
                              className="h-4 w-4 text-blue-600 focus:ring-blue-500"
                            />
                            {opt}
                          </label>
                        ))}
                      </div>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-[11px] font-semibold text-slate-500 uppercase tracking-wider mb-1">Liên Chi hội *</label>
                      <select
                        value={facultyAssociation}
                        onChange={(e) => {
                          const val = e.target.value;
                          setFacultyAssociation(val);
                          setClassBranch('');
                          setCohort('');
                          setClassGroup('');
                        }}
                        className="w-full px-2.5 py-2 border border-slate-200 bg-white rounded-lg focus:outline-none focus:ring-2 text-slate-700"
                      >
                        <option value="">Chọn Liên Chi hội</option>
                        {FACULTY_ASSOCIATIONS.map(opt => (
                          <option key={opt} value={opt}>{opt}</option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label className="block text-[11px] font-semibold text-slate-500 uppercase tracking-wider mb-1">Chi hội *</label>
                      <select
                        required
                        value={classBranch}
                        onChange={(e) => {
                          setClassBranch(e.target.value);
                          setCohort('');
                          setClassGroup('');
                        }}
                        disabled={!facultyAssociation}
                        className="w-full px-2.5 py-2 border border-slate-200 bg-white rounded-lg focus:outline-none focus:ring-2 text-slate-700 disabled:bg-slate-50 disabled:text-slate-400 disabled:cursor-not-allowed"
                      >
                        {!facultyAssociation ? (
                          <option value="">Chọn Liên Chi hội trước</option>
                        ) : (
                          <>
                            <option value="">Chọn Chi hội</option>
                            {(BRANCHES_BY_FACULTY[facultyAssociation] || []).map(branch => (
                              <option key={branch} value={branch}>{branch}</option>
                            ))}
                          </>
                        )}
                      </select>
                    </div>
                  </div>

                  {/* Khóa học & Lớp */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-[11px] font-semibold text-slate-500 uppercase tracking-wider mb-1">Khóa học *</label>
                      <select
                        required
                        value={cohort}
                        onChange={(e) => {
                          setCohort(e.target.value);
                          setClassGroup('');
                        }}
                        disabled={!classBranch}
                        className="w-full px-2.5 py-2 border border-slate-200 bg-white rounded-lg focus:outline-none focus:ring-2 text-slate-700 disabled:bg-slate-50 disabled:text-slate-400 disabled:cursor-not-allowed"
                      >
                        {!classBranch ? (
                          <option value="">Vui lòng chọn Chi hội trước</option>
                        ) : (
                          <>
                            <option value="">Chọn Khóa học</option>
                            {getAvailableCohorts().map(c => (
                              <option key={c} value={c}>{c}</option>
                            ))}
                          </>
                        )}
                      </select>
                    </div>

                    <div>
                      <label className="block text-[11px] font-semibold text-slate-500 uppercase tracking-wider mb-1">Lớp</label>
                      <select
                        value={classGroup}
                        onChange={(e) => setClassGroup(e.target.value)}
                        disabled={!cohort}
                        className="w-full px-2.5 py-2 border border-slate-200 bg-white rounded-lg focus:outline-none focus:ring-2 text-slate-700 disabled:bg-slate-50 disabled:text-slate-400 disabled:cursor-not-allowed"
                      >
                        {!cohort ? (
                          <option value="">Vui lòng chọn Khóa học trước</option>
                        ) : (
                          <>
                            <option value="">Chọn Lớp</option>
                            {CLASS_GROUPS.map(g => (
                              <option key={g} value={g}>{g}</option>
                            ))}
                          </>
                        )}
                      </select>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-[11px] font-semibold text-slate-500 uppercase tracking-wider mb-1">Số điện thoại di động *</label>
                      <input
                        type="text"
                        required
                        value={phone}
                        onChange={(e) => setPhone(e.target.value)}
                        className="w-full px-3 py-2 border border-slate-200 rounded-lg font-mono focus:ring-2 focus:ring-blue-500/20"
                      />
                    </div>

                    <div>
                      <label className="block text-[11px] font-semibold text-slate-500 uppercase tracking-wider mb-1">Gmail cá nhân *</label>
                      <input
                        type="email"
                        required
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:ring-2 focus:ring-blue-500/20"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-[11px] font-semibold text-slate-500 uppercase tracking-wider mb-1">Mật khẩu mới *</label>
                      <input
                        type="password"
                        required
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        className="w-full px-3 py-2 border border-slate-200 rounded-lg font-mono focus:ring-2"
                      />
                    </div>
                  </div>

                  <div className="pt-4 text-right">
                    <button
                      type="submit"
                      className="bg-blue-600 hover:bg-blue-700 text-white font-bold py-2 px-6 rounded-lg shadow cursor-pointer transition active:scale-[0.98]"
                    >
                      Cập nhật tài khoản
                    </button>
                  </div>

                </form>
              </div>

            )}

            {/* Standard footer with contact info */}
            <footer className="mt-8 pt-6 border-t border-slate-200 text-center text-[11px] text-slate-400 space-y-2 max-w-3xl mx-auto">
              <p className="font-bold text-slate-500 uppercase tracking-wider">Hệ thống thi trực tuyến Hội Sinh viên Trường Đại học Quy Nhơn</p>
              <p>Văn phòng Đoàn - Hội, Phòng 36, Tầng 3, Tòa 15 tầng, Trường Đại học Quy Nhơn</p>
              <p>Điện thoại hỗ trợ kỹ thuật: <span className="font-semibold text-slate-600">033 99 077 06</span> | Email: <span className="font-semibold text-[#1E3A8A]">hoisinhvien@qnu.edu.vn</span></p>
            </footer>

          </div>

        </div>
      )}

      {/* 🚀 GLOWING REAL-TIME TOAST POPUP FOR NEWLY INITIATED CONTESTS 🚀 */}
      {false && newExamToast && (
        <div className="fixed bottom-6 right-6 z-55 max-w-sm w-full bg-slate-950 border border-emerald-450 text-white rounded-2xl shadow-2xl p-4 flex flex-col gap-3 animate-fade-in backdrop-blur-md">
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="p-2.5 bg-emerald-500/10 rounded-xl relative flex-shrink-0">
                <span className="absolute top-1 right-1 flex h-2 w-2">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                  <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500"></span>
                </span>
                <Zap className="w-5 h-5 text-emerald-400 animate-pulse" />
              </div>
              <div className="text-left">
                <span className="text-[10px] font-black tracking-widest text-emerald-400 uppercase">CUỘC THI MỚI ONLINE</span>
                <h4 className="font-sans font-extrabold text-sm text-slate-100 uppercase tracking-tight line-clamp-1 mt-0.5">
                  {newExamToast?.title}
                </h4>
              </div>
            </div>
            <button 
              onClick={() => setNewExamToast(null)}
              className="text-slate-400 hover:text-white transition-colors cursor-pointer text-sm"
            >
              ✕
            </button>
          </div>
          
          <div className="p-3 bg-white/[0.04] border border-white/5 rounded-xl text-left space-y-1.5">
            <p className="text-[11px] text-slate-300 leading-relaxed">
              Một cuộc thi trực tuyến vừa được khởi tạo trực tiếp trên hệ thống Hội Sinh viên Việt Nam QNU. Sẵn sàng tham gia ngay!
            </p>
            <div className="flex flex-wrap gap-x-3 gap-y-1 pt-1 font-mono text-[10px]">
              <span className="text-slate-400">Thời gian: <strong className="text-emerald-300">{newExamToast?.duration} phút</strong></span>
              <span className="text-slate-450">•</span>
              <span className="text-slate-400">Thang điểm: <strong className="text-amber-300">{newExamToast?.totalPoints}</strong></span>
            </div>
          </div>

          <div className="flex gap-2">
            <button
              onClick={() => setNewExamToast(null)}
              className="flex-1 py-1.5 border border-white/10 hover:bg-white/[0.05] rounded-xl text-[11px] font-semibold transition cursor-pointer"
            >
              Xem sau
            </button>
            <button
              onClick={() => {
                if (newExamToast) {
                  handleStartExam(newExamToast);
                  setNewExamToast(null);
                }
              }}
              className="flex-1 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-[11px] font-extrabold shadow-md transition active:scale-95 cursor-pointer"
            >
              Vào thi ngay ⚡
            </button>
          </div>
        </div>
      )}

      {/* � TAB-SWITCH WARNING MODAL */}
      {showTabWarning && (
        <div className="fixed inset-0 z-[9999] flex items-center justify-center p-4"
             style={{ backgroundColor: 'rgba(15,23,42,0.75)', backdropFilter: 'blur(4px)' }}>
          <div className="bg-white rounded-2xl shadow-2xl max-w-sm w-full p-6 flex flex-col items-center gap-4 border-2 border-red-200 animate-bounce-once">
            {/* Icon */}
            <div className={`w-16 h-16 rounded-full flex items-center justify-center ${
              tabSwitchCount >= MAX_TAB_SWITCHES ? 'bg-red-100' : 'bg-amber-100'
            }`}>
              <span className="text-3xl">{tabSwitchCount >= MAX_TAB_SWITCHES ? '🚨' : '⚠️'}</span>
            </div>

            {/* Title */}
            <h3 className={`font-extrabold text-lg text-center ${
              tabSwitchCount >= MAX_TAB_SWITCHES ? 'text-red-700' : 'text-amber-700'
            }`}>
              {tabSwitchCount >= MAX_TAB_SWITCHES ? 'Tự động nộp bài!' : 'Cảnh báo vi phạm!'}
            </h3>

            {/* Message */}
            <div className={`w-full rounded-xl p-3 text-sm text-center font-medium leading-relaxed whitespace-pre-line ${
              tabSwitchCount >= MAX_TAB_SWITCHES
                ? 'bg-red-50 text-red-700 border border-red-200'
                : 'bg-amber-50 text-amber-800 border border-amber-200'
            }`}>
              {tabWarningMsg}
            </div>

            {/* Violation counter dots */}
            <div className="flex items-center gap-2">
              {Array.from({ length: MAX_TAB_SWITCHES }).map((_, i) => (
                <div key={i} className={`w-3 h-3 rounded-full transition-all ${
                  i < tabSwitchCount ? 'bg-red-500 scale-110' : 'bg-slate-200'
                }`} />
              ))}
            </div>

            {/* Button — only show if not auto-submitting */}
            {tabSwitchCount < MAX_TAB_SWITCHES && (
              <button
                onClick={() => setShowTabWarning(false)}
                className="w-full bg-amber-500 hover:bg-amber-600 text-white font-bold py-2.5 rounded-xl text-sm transition cursor-pointer"
              >
                Đã hiểu, quay lại làm bài
              </button>
            )}

            {tabSwitchCount >= MAX_TAB_SWITCHES && (
              <div className="flex items-center gap-2 text-red-600 text-sm font-semibold">
                <svg className="animate-spin h-4 w-4" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 22 6.477 22 12h-4z"></path>
                </svg>
                Đang nộp bài lên hệ thống...
              </div>
            )}
          </div>
        </div>
      )}

      {/* �🚀 BEAUTIFUL CUSTOM SUBMISSION CONFIRMATION DIALOG (FORGOT PASSWORD ALIGNMENT) 🚀 */}
      {showConfirmSubmit && (
        <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4 z-55 animate-fade-in animate-duration-200">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-xl border border-slate-100 transform scale-100 transition-all">
            <div className="flex items-center gap-3 text-[#0062FF] mb-3.5">
              <div className="w-10 h-10 rounded-full bg-blue-50 flex items-center justify-center text-[#0062FF]">
                <HelpCircle className="w-5 h-5" />
              </div>
              <h3 className="text-base font-bold text-slate-800">Xác nhận nộp bài thi</h3>
            </div>
            
            {unansweredCount > 0 ? (
              <div className="space-y-3 mb-6">
                <p className="text-sm text-slate-600 leading-relaxed">
                  Bạn phát hiện vẫn còn <span className="text-red-650 font-extrabold bg-red-50 border border-red-100 px-2 py-0.5 rounded text-xs">{unansweredCount} câu hỏi</span> chưa trả lời đáp án.
                </p>
                <p className="text-xs text-slate-500 leading-relaxed font-semibold">
                  Bạn có chắc chắn quyết định nộp bài thi ngay bây giờ không? Sau khi nộp, hệ thống sẽ ghi nhận điểm và không thể sửa lại.
                </p>
              </div>
            ) : (
              <p className="text-sm text-slate-650 leading-relaxed mb-6">
                Xác nhận nộp bài thi ôn luyện của bạn lên hệ thống khảo thí? Hệ thống sẽ tự động ghi nhận và tính điểm hiển thị kết quả ngay tức thì.
              </p>
            )}
            
            <div className="grid grid-cols-2 gap-3">
              <button
                onClick={() => setShowConfirmSubmit(false)}
                className="bg-slate-100 hover:bg-slate-200 text-slate-650 font-bold py-2.5 rounded-xl text-xs transition-all focus:outline-none cursor-pointer text-center"
              >
                Quay lại làm tiếp
              </button>
              <button
                onClick={() => {
                  setShowConfirmSubmit(false);
                  handleSubmitExam();
                }}
                className="bg-[#0062FF] hover:bg-[#0050E6] text-white font-extrabold py-2.5 rounded-xl text-xs transition-all focus:outline-none cursor-pointer text-center shadow-xs md:hover:shadow-md"
              >
                Đồng ý nộp bài
              </button>
            </div>
          </div>
        </div>
      )}

      {/* � MODAL XEM LẠI CHI TIẾT BÀI LÀM 📝 */}
      {reviewingSubmission && (() => {
        // Dùng examQuestions đã snapshot nếu có (bài thi mới)
        // Fallback cho bài thi cũ: lấy theo questionId có trong answers (hỗ trợ cả bank và static)
        const reviewQuestions: Question[] = reviewingSubmission.examQuestions && reviewingSubmission.examQuestions.length > 0
          ? reviewingSubmission.examQuestions
          : (() => {
              const answeredIds = Object.keys(reviewingSubmission.answers);
              if (answeredIds.length > 0) {
                // Ưu tiên lấy theo id câu hỏi đã trả lời (hỗ trợ cả bank lẫn static)
                return questions.filter(q => answeredIds.includes(q.id));
              }
              // Fallback cuối: lọc theo examId
              const exam = exams.find(e => e.id === reviewingSubmission.examId);
              if (exam?.questionSource === 'bank' && exam.bankId) {
                return questions.filter(q => q.bankId === exam.bankId);
              }
              return questions.filter(q => q.examId === reviewingSubmission.examId);
            })();

        const totalQ = reviewQuestions.length;
        const correctCount = reviewQuestions.filter(
          q => reviewingSubmission.answers[q.id] === q.correctOptionIndex
        ).length;
        const wrongCount = reviewQuestions.filter(
          q => reviewingSubmission.answers[q.id] !== undefined && reviewingSubmission.answers[q.id] !== q.correctOptionIndex
        ).length;
        const skippedCount = reviewQuestions.filter(q => reviewingSubmission.answers[q.id] === undefined).length;
        // Nếu không có snapshot (bài cũ), số câu đúng tính từ điểm thực tế
        const hasSnapshot = !!(reviewingSubmission.examQuestions && reviewingSubmission.examQuestions.length > 0);
        const displayCorrect = hasSnapshot
          ? correctCount
          : (totalQ > 0 && reviewingSubmission.totalPoints > 0
              ? Math.round(reviewingSubmission.score / (reviewingSubmission.totalPoints / totalQ))
              : correctCount);
        const displayWrong = hasSnapshot ? wrongCount : (totalQ - displayCorrect - skippedCount);

        return (
          <div className="fixed inset-0 bg-slate-900/70 backdrop-blur-sm flex items-start justify-center p-4 z-50 overflow-y-auto">
            <div className="bg-white rounded-2xl shadow-2xl w-full max-w-3xl border border-slate-100 my-6 animate-fade-in">

              {/* Modal Header */}
              <div className="bg-gradient-to-r from-[#1E3A8A] to-indigo-700 text-white p-5 rounded-t-2xl flex items-center justify-between gap-3">
                <div>
                  <h3 className="font-display font-extrabold text-sm uppercase tracking-wide">CHI TIẾT BÀI LÀM</h3>
                  <p className="text-[11px] text-white/70 font-medium mt-0.5 truncate max-w-[400px]">{reviewingSubmission.examTitle}</p>
                </div>
                <button
                  onClick={() => setReviewingSubmission(null)}
                  className="p-2 hover:bg-white/10 rounded-xl text-white/80 hover:text-white transition cursor-pointer shrink-0"
                  aria-label="Đóng"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {/* Summary Stats */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 p-5 border-b border-slate-100">
                <div className="bg-blue-50 border border-blue-100 rounded-xl p-3 text-center">
                  <div className="text-[10px] text-blue-500 font-bold uppercase tracking-wider mb-1">Điểm số</div>
                  <div className="font-mono text-lg font-extrabold text-blue-700">{reviewingSubmission.score}<span className="text-xs text-blue-500 font-normal">/{reviewingSubmission.totalPoints}</span></div>
                </div>
                <div className="bg-emerald-50 border border-emerald-100 rounded-xl p-3 text-center">
                  <div className="text-[10px] text-emerald-600 font-bold uppercase tracking-wider mb-1">Câu đúng</div>
                  <div className="font-mono text-lg font-extrabold text-emerald-700">{displayCorrect}<span className="text-xs text-emerald-500 font-normal">/{totalQ}</span></div>
                </div>
                <div className="bg-red-50 border border-red-100 rounded-xl p-3 text-center">
                  <div className="text-[10px] text-red-500 font-bold uppercase tracking-wider mb-1">Câu sai</div>
                  <div className="font-mono text-lg font-extrabold text-red-600">{displayWrong}<span className="text-xs text-red-400 font-normal">/{totalQ}</span></div>
                </div>
                <div className={`border rounded-xl p-3 text-center ${reviewingSubmission.isPassed ? 'bg-emerald-50 border-emerald-100' : 'bg-red-50 border-red-100'}`}>
                  <div className={`text-[10px] font-bold uppercase tracking-wider mb-1 ${reviewingSubmission.isPassed ? 'text-emerald-600' : 'text-red-500'}`}>Kết quả</div>
                  <div className={`text-sm font-extrabold ${reviewingSubmission.isPassed ? 'text-emerald-700' : 'text-red-600'}`}>
                    {reviewingSubmission.isPassed ? 'ĐẠT' : 'CHƯA ĐẠT'}
                  </div>
                </div>
              </div>

              {/* Question List */}
              <div className="p-5 space-y-4 max-h-[60vh] overflow-y-auto">
                {reviewQuestions.length === 0 ? (
                  <div className="text-center py-10 text-slate-400 text-sm">
                    Không tìm thấy dữ liệu câu hỏi cho bài thi này.
                  </div>
                ) : (
                  <>
                    {!hasSnapshot && (
                      <div className="flex items-start gap-2 bg-amber-50 border border-amber-200 rounded-xl px-4 py-3 text-[11px] text-amber-800 font-medium mb-2">
                        <AlertTriangle className="w-4 h-4 text-amber-500 shrink-0 mt-0.5" />
                        <span>Bài thi này được nộp trước khi tính năng xem lại chi tiết được cập nhật. Hệ thống hiển thị câu hỏi và đáp án đúng, nhưng <strong>không thể xác định chính xác đáp án bạn đã chọn</strong> từng câu do dữ liệu không còn lưu đủ.</span>
                      </div>
                    )}
                  {reviewQuestions.map((q, idx) => {
                    const selectedIdx = reviewingSubmission.answers[q.id];
                    // Luôn hiển thị đáp án thí sinh đã chọn (theo index lưu trong answers)
                    // Với snapshot: chính xác 100% vì options đã shuffle được lưu lại
                    // Với bài cũ: index theo options gốc (chính xác khi randomizeAnswers=false)
                    const canShowSelected = true;
                    const isCorrect = selectedIdx !== undefined && selectedIdx === q.correctOptionIndex;
                    const isSkipped = selectedIdx === undefined;
                    const displayStatus: 'correct' | 'wrong' | 'skipped' | 'unknown' =
                      isSkipped ? 'skipped'
                      : isCorrect ? 'correct'
                      : 'wrong';

                    return (
                      <div
                        key={q.id}
                        className={`rounded-xl border p-4 space-y-3 ${
                          displayStatus === 'skipped'
                            ? 'border-slate-200 bg-slate-50'
                            : displayStatus === 'correct'
                            ? 'border-emerald-200 bg-emerald-50/50'
                            : 'border-red-200 bg-red-50/50'
                        }`}
                      >
                        {/* Question header */}
                        <div className="flex items-start gap-2.5">
                          <span className={`shrink-0 text-[10px] font-extrabold px-2 py-0.5 rounded-md ${
                            displayStatus === 'skipped' ? 'bg-slate-200 text-slate-600'
                            : displayStatus === 'correct' ? 'bg-emerald-200 text-emerald-800'
                            : 'bg-red-200 text-red-800'
                          }`}>
                            Câu {idx + 1}
                          </span>
                          <p className="text-xs font-semibold text-slate-800 leading-relaxed flex-1">{q.content}</p>
                          <span className={`shrink-0 text-[10px] font-bold px-2 py-0.5 rounded-full ${
                            displayStatus === 'skipped' ? 'bg-slate-100 text-slate-500'
                            : displayStatus === 'correct' ? 'bg-emerald-100 text-emerald-700'
                            : 'bg-red-100 text-red-600'
                          }`}>
                            {displayStatus === 'skipped' ? 'Bỏ qua' : displayStatus === 'correct' ? '✓ Đúng' : '✗ Sai'}
                          </span>
                        </div>

                        {/* Options */}
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                          {q.options.map((opt, optIdx) => {
                            const isSelected = canShowSelected && selectedIdx === optIdx;
                            const isCorrectOpt = q.correctOptionIndex === optIdx;

                            let optClass = 'border-slate-200 bg-white text-slate-600';
                            if (isCorrectOpt && isSelected) {
                              optClass = 'border-emerald-400 bg-emerald-100 text-emerald-800 font-bold';
                            } else if (isCorrectOpt && !isSelected) {
                              optClass = 'border-emerald-300 bg-emerald-50 text-emerald-700 font-semibold';
                            } else if (isSelected && !isCorrectOpt) {
                              optClass = 'border-red-400 bg-red-100 text-red-700 font-bold';
                            }

                            const optLabel = String.fromCharCode(65 + optIdx); // A, B, C, D

                            return (
                              <div
                                key={optIdx}
                                className={`flex items-start gap-2 rounded-lg border px-3 py-2 text-xs ${optClass}`}
                              >
                                <span className="shrink-0 font-mono font-bold mt-0.5">{optLabel}.</span>
                                <span className="leading-relaxed flex-1">{opt}</span>
                                {isCorrectOpt && (
                                  <CheckCircle className="w-3.5 h-3.5 text-emerald-500 shrink-0 ml-1 mt-0.5" />
                                )}
                                {isSelected && !isCorrectOpt && (
                                  <X className="w-3.5 h-3.5 text-red-500 shrink-0 ml-1 mt-0.5" />
                                )}
                              </div>
                            );
                          })}
                        </div>

                        {/* Explanation row: câu sai → nhắc đáp án thí sinh chọn + đáp án đúng */}
                        {displayStatus === 'wrong' && (
                          <div className="space-y-1.5">
                            <div className="flex items-start gap-1.5 text-[11px] bg-red-50 border border-red-200 rounded-lg px-3 py-2">
                              <span className="text-red-600 font-bold shrink-0">Bạn đã chọn:</span>
                              <span className="text-red-700 font-semibold">
                                {selectedIdx !== undefined
                                  ? `${String.fromCharCode(65 + selectedIdx)}. ${q.options[selectedIdx] ?? '—'}`
                                  : '—'}
                              </span>
                            </div>
                            <div className="flex items-start gap-1.5 text-[11px] bg-white border border-emerald-200 rounded-lg px-3 py-2">
                              <span className="text-emerald-600 font-bold shrink-0">Đáp án đúng:</span>
                              <span className="text-emerald-700 font-semibold">
                                {String.fromCharCode(65 + q.correctOptionIndex)}. {q.options[q.correctOptionIndex]}
                              </span>
                            </div>
                          </div>
                        )}
                        {/* Câu bỏ qua → nhắc đáp án đúng */}
                        {displayStatus === 'skipped' && (
                          <div className="flex items-start gap-1.5 text-[11px] bg-white border border-slate-200 rounded-lg px-3 py-2">
                            <span className="text-slate-500 font-bold shrink-0">Đáp án đúng:</span>
                            <span className="text-emerald-700 font-semibold">
                              {String.fromCharCode(65 + q.correctOptionIndex)}. {q.options[q.correctOptionIndex]}
                            </span>
                          </div>
                        )}
                      </div>
                    );
                  })}
                  </>
                )}
              </div>

              {/* Footer */}
              <div className="p-4 border-t border-slate-100 bg-slate-50 rounded-b-2xl flex justify-end">
                <button
                  onClick={() => setReviewingSubmission(null)}
                  className="px-5 py-2 bg-[#1E3A8A] hover:bg-blue-800 text-white font-bold rounded-xl text-xs transition cursor-pointer"
                >
                  Đóng
                </button>
              </div>

            </div>
          </div>
        );
      })()}

      {/* �🚀 BEAUTIFUL CUSTOM NO QUESTIONS DIALOG (FORGOT PASSWORD ALIGNMENT) 🚀 */}
      {showNoQuestionsModal && (
        <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4 z-55 animate-fade-in animate-duration-200">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-xl border border-slate-100 transform scale-100 transition-all">
            <div className="flex items-center gap-3 text-amber-500 mb-3.5">
              <div className="w-10 h-10 rounded-full bg-amber-50 flex items-center justify-center">
                <ShieldAlert className="w-5 h-5" />
              </div>
              <h3 className="text-base font-bold text-slate-800">Thông báo từ ban chi hội</h3>
            </div>
            
            <p className="text-sm text-slate-650 leading-relaxed mb-6">
              Cuộc thi trực tuyến của Hội Sinh viên QNU hiện chưa có câu hỏi. Quản trị viên đang cập nhật và bổ sung nội dung.
            </p>
            
            <button
              onClick={() => setShowNoQuestionsModal(false)}
              className="w-full bg-[#0062FF] hover:bg-[#0050E6] text-white font-semibold py-2.5 rounded-xl text-sm transition-all focus:outline-none cursor-pointer"
            >
              Đồng ý
            </button>
          </div>
        </div>
      )}

    </div>
  );
}
