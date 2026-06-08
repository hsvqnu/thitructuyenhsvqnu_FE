import React, { useState } from 'react';
import { Exam, QuestionBank, Question } from '../types';
import * as XLSX from 'xlsx';
import { Plus, Search, Calendar, Clock, Edit2, Trash2, CheckCircle, Info, FileSpreadsheet } from 'lucide-react';
import { formatDateTimeToDDMMYY } from '../utils';
import { ACADEMIC_YEARS, CONTEST_TYPES } from '../data';

interface AdminExamsProps {
  exams: Exam[];
  onAddExam: (exam: Exam) => void;
  onUpdateExam: (updated: Exam) => void;
  onDeleteExam: (id: string) => void;
  banks: QuestionBank[];
  questions: Question[];
}

export default function AdminExams({ exams, onAddExam, onUpdateExam, onDeleteExam, banks, questions }: AdminExamsProps) {
  const [search, setSearch] = useState('');
  const [filterStatus, setFilterStatus] = useState<'Tất cả' | 'Đang diễn ra' | 'Sắp diễn ra' | 'Đã kết thúc'>('Tất cả');
  
  // Modal/Form variables
  const [showModal, setShowModal] = useState(false);
  const [editMode, setEditMode] = useState(false);
  const [selectedExamId, setSelectedExamId] = useState('');
  const [title, setTitle] = useState('');
  const [startTime, setStartTime] = useState('');
  const [endTime, setEndTime] = useState('');
  const [duration, setDuration] = useState<number>(15);
  const [totalPoints, setTotalPoints] = useState(10);
  const [status, setStatus] = useState<'Đang diễn ra' | 'Sắp diễn ra' | 'Đã kết thúc'>('Đang diễn ra');
  const [maxAttempts, setMaxAttempts] = useState<number>(1);
  const [questionSource, setQuestionSource] = useState<'static' | 'bank'>('static');
  const [bankId, setBankId] = useState<string>('');
  const [randomQuestionCount, setRandomQuestionCount] = useState<number>(10);
  const [isPerQuestionLimit, setIsPerQuestionLimit] = useState(false);
  const [perQuestionSec, setPerQuestionSec] = useState<number>(60);
  const [academicYear, setAcademicYear] = useState<string>('2025-2026');
  const [contestType, setContestType] = useState<string>('Chính trị - Pháp luật');
  const [passQuestionCount, setPassQuestionCount] = useState<number | ''>('');
  const [isPublished, setIsPublished] = useState(true);
  const [randomizeQuestions, setRandomizeQuestions] = useState(true);
  const [randomizeAnswers, setRandomizeAnswers] = useState(true);
  const [confirmingDeleteExamId, setConfirmingDeleteExamId] = useState<string | null>(null);

  // Auto-calculate total exam duration when "Thời gian từng câu hỏi" is active
  React.useEffect(() => {
    if (isPerQuestionLimit) {
      let qCount = 0;
      if (questionSource === 'bank') {
        qCount = Number(randomQuestionCount) || 0;
      } else {
        if (questions) {
          if (editMode && selectedExamId) {
            // Count existing static questions linked to this exam
            qCount = questions.filter(q => q.examId === selectedExamId).length;
          } else {
            // For new exams in static mode, assume a standard default of 20 questions for timing calculation reference
            qCount = 20;
          }
        } else {
          qCount = 20;
        }
      }
      
      // Calculate duration and round UP to nearest integer (database requires INTEGER)
      const calculatedDuration = Math.ceil((qCount * perQuestionSec) / 60);
      setDuration(calculatedDuration);
    }
  }, [isPerQuestionLimit, perQuestionSec, questionSource, randomQuestionCount, editMode, selectedExamId, questions]);

  // Safeguard: Ensure bankId is synchronized and always defaults to a valid available bank when questionSource is 'bank'
  React.useEffect(() => {
    if (banks && banks.length > 0) {
      if (!bankId || !banks.some(b => b.id === bankId)) {
        setBankId(banks[0].id);
      }
    }
  }, [banks, bankId, questionSource]);

  const exportExamsToExcel = () => {
    const headers = [
      "Mã kỳ thi",
      "Tên kỳ thi",
      "Thời gian mở đề",
      "Thời gian đóng đề",
      "Thời gian làm bài (phút)",
      "Thang điểm",
      "Số lần tham gia",
      "Trạng thái",
      "Số lượng thí sinh tham gia",
      "Số lượng đã nộp bài"
    ];

    const rows = filteredExams.map(e => [
      e.id,
      e.title,
      formatDateTimeToDDMMYY(e.startTime),
      formatDateTimeToDDMMYY(e.endTime),
      e.duration,
      e.totalPoints,
      e.maxAttempts ? `${e.maxAttempts} lần` : "Không giới hạn",
      e.status,
      e.studentCount ?? 0,
      e.submittedCount ?? 0
    ]);

    const worksheet = XLSX.utils.aoa_to_sheet([headers, ...rows]);
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, "Exams");
    XLSX.writeFile(workbook, `QNU_DanhSachKyThi_${new Date().toISOString().slice(0, 10)}.xlsx`);
  };

  const handleOpenAdd = () => {
    setEditMode(false);
    setTitle('');
    // populate default start & end dates (today to +3 days)
    const now = new Date();
    const formatDate = (d: Date) => {
      const day = String(d.getDate()).padStart(2, '0');
      const month = String(d.getMonth() + 1).padStart(2, '0');
      const year = d.getFullYear();
      const hr = String(d.getHours()).padStart(2, '0');
      const min = String(d.getMinutes()).padStart(2, '0');
      return `${day}/${month}/${year} ${hr}:${min}`;
    };
    setStartTime(formatDate(now));
    
    const future = new Date();
    future.setDate(future.getDate() + 3);
    setEndTime(formatDate(future));

    setDuration(15);
    setTotalPoints(10);
    setStatus('Đang diễn ra');
    setMaxAttempts(1);
    setQuestionSource('static');
    setBankId(banks[0]?.id || '');
    setRandomQuestionCount(5);
    setIsPerQuestionLimit(false);
    setPerQuestionSec(60);
    setAcademicYear('2025-2026');
    setContestType('Chính trị - Pháp luật');
    setPassQuestionCount('');
    setIsPublished(true);
    setRandomizeQuestions(true);
    setRandomizeAnswers(true);
    setShowModal(true);
  };

  const handleOpenEdit = (exam: Exam) => {
    setEditMode(true);
    setSelectedExamId(exam.id);
    setTitle(exam.title);
    setStartTime(formatDateTimeToDDMMYY(exam.startTime));
    setEndTime(formatDateTimeToDDMMYY(exam.endTime));
    setDuration(exam.duration);
    setTotalPoints(exam.totalPoints);
    setStatus(exam.status);
    setMaxAttempts(exam.maxAttempts ?? 1);
    setQuestionSource(exam.questionSource ?? 'static');
    setBankId(exam.bankId ?? (banks[0]?.id || ''));
    setRandomQuestionCount(exam.randomQuestionCount ?? 5);
    setAcademicYear(exam.academicYear ?? '2025-2026');
    setContestType(exam.contestType ?? 'Chính trị - Pháp luật');
    setPassQuestionCount(exam.passQuestionCount !== undefined && exam.passQuestionCount !== null ? exam.passQuestionCount : '');
    setIsPublished(exam.isPublished !== false);
    setRandomizeQuestions(exam.randomizeQuestions !== false);
    setRandomizeAnswers(exam.randomizeAnswers !== false);
    if (exam.perQuestionLimitSec && exam.perQuestionLimitSec > 0) {
      setIsPerQuestionLimit(true);
      setPerQuestionSec(exam.perQuestionLimitSec);
    } else {
      setIsPerQuestionLimit(false);
      setPerQuestionSec(60);
    }
    setShowModal(true);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !startTime || !endTime) {
      alert("Vui lòng nhập đầy đủ tên cuộc thi, thời gian mở và đóng đề!");
      return;
    }

    const dateTimeRegex = /^(\d{2})\/(\d{2})\/(\d{4})\s+(\d{2}):(\d{2})$/;
    let startYYYYMMDD = startTime.trim();
    let endYYYYMMDD = endTime.trim();

    if (!dateTimeRegex.test(startYYYYMMDD)) {
      const standardRegex = /^(\d{4})-(\d{2})-(\d{2})\s+(\d{2}):(\d{2})$/;
      if (!standardRegex.test(startYYYYMMDD)) {
        alert("Thời gian mở đề không đúng định dạng dd/mm/yyyy HH:mm (Ví dụ: 24/05/2026 08:00)");
        return;
      }
    } else {
      const match = startYYYYMMDD.match(dateTimeRegex)!;
      startYYYYMMDD = `${match[3]}-${match[2]}-${match[1]} ${match[4]}:${match[5]}`;
    }

    if (!dateTimeRegex.test(endYYYYMMDD)) {
      const standardRegex = /^(\d{4})-(\d{2})-(\d{2})\s+(\d{2}):(\d{2})$/;
      if (!standardRegex.test(endYYYYMMDD)) {
        alert("Thời gian đóng đề không đúng định dạng dd/mm/yyyy HH:mm (Ví dụ: 27/05/2026 12:00)");
        return;
      }
    } else {
      const match = endYYYYMMDD.match(dateTimeRegex)!;
      endYYYYMMDD = `${match[3]}-${match[2]}-${match[1]} ${match[4]}:${match[5]}`;
    }

    if (questionSource === 'bank') {
      if (!bankId) {
        alert("Vui lòng chọn hoặc biên soạn một Ngân hàng câu hỏi trước khi tạo cuộc thi rút ngẫu nhiên!");
        return;
      }
      const selectedBankObj = banks.find(b => b.id === bankId);
      if (!selectedBankObj) {
        alert("Ngân hàng câu hỏi được chọn không hợp lệ hoặc đã bị xóa!");
        return;
      }
      const questionsCountInBank = questions.filter(q => q.bankId === bankId).length;
      if (questionsCountInBank === 0) {
        alert(`Ngân hàng câu hỏi "${selectedBankObj.name}" hiện chưa có câu hỏi nào! Hãy bổ sung câu hỏi vào ngân hàng này trước để tránh rớt liên kết cuộc thi.`);
        return;
      }
      if (Number(randomQuestionCount) > questionsCountInBank) {
        alert(`Số lượng câu hỏi rút ngẫu nhiên (${randomQuestionCount} câu) không được lớn hơn tổng số câu hỏi đang có trong ngân hàng đề "${selectedBankObj.name}" (${questionsCountInBank} câu). Vui lòng thêm câu hỏi hoặc giảm số lượng rút.`);
        return;
      }
    }

    if (editMode) {
      const updatedExam: Exam = {
        id: selectedExamId,
        title,
        startTime: startYYYYMMDD,
        endTime: endYYYYMMDD,
        duration: Math.floor(Number(duration)),
        totalPoints: Number(totalPoints),
        status,
        studentCount: exams.find(e => e.id === selectedExamId)?.studentCount ?? 0,
        submittedCount: exams.find(e => e.id === selectedExamId)?.submittedCount ?? 0,
        maxAttempts,
        questionSource,
        bankId: questionSource === 'bank' ? bankId : null,
        randomQuestionCount: questionSource === 'bank' ? Math.floor(Number(randomQuestionCount)) : null,
        perQuestionLimitSec: isPerQuestionLimit ? Math.floor(Number(perQuestionSec)) : null,
        academicYear,
        contestType,
        passQuestionCount: passQuestionCount !== '' ? Math.floor(Number(passQuestionCount)) : null,
        isPublished,
        randomizeQuestions,
        randomizeAnswers,
      };
      onUpdateExam(updatedExam);
    } else {
      const uniqueSuffix = Math.random().toString(36).substring(2, 6).toUpperCase();
      const newExam: Exam = {
        id: `EX${String(exams.length + 1).padStart(2, '0')}-${uniqueSuffix}`,
        title,
        startTime: startYYYYMMDD,
        endTime: endYYYYMMDD,
        duration: Math.floor(Number(duration)),
        totalPoints: Number(totalPoints),
        status,
        studentCount: 0,
        submittedCount: 0,
        maxAttempts,
        questionSource,
        bankId: questionSource === 'bank' ? bankId : null,
        randomQuestionCount: questionSource === 'bank' ? Math.floor(Number(randomQuestionCount)) : null,
        perQuestionLimitSec: isPerQuestionLimit ? Math.floor(Number(perQuestionSec)) : null,
        academicYear,
        contestType,
        passQuestionCount: passQuestionCount !== '' ? Math.floor(Number(passQuestionCount)) : null,
        isPublished,
        randomizeQuestions,
        randomizeAnswers,
      };
      onAddExam(newExam);
    }
    setShowModal(false);
  };

  const filteredExams = exams.filter(e => {
    const matchesSearch = e.title.toLowerCase().includes(search.toLowerCase()) || e.id.toLowerCase().includes(search.toLowerCase());
    const matchesFilter = filterStatus === 'Tất cả' || e.status === filterStatus;
    return matchesSearch && matchesFilter;
  });

  return (
    <div className="space-y-6">
      
      {/* Top action block */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h2 className="font-display font-extrabold text-xl text-slate-800 flex items-center gap-2.5">
            <span>Quản lý cuộc thi trực tuyến</span>
          </h2>
          <p className="text-xs text-slate-500 mt-1">
            Thiết lập đề thi, cài đặt thời gian và cấu hình chi tiết bài làm. Các thay đổi tại đây được đồng bộ và cập nhật tự động đến tất cả thiết bị của thí sinh.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={exportExamsToExcel}
            className="bg-amber-600 hover:bg-amber-705 text-white font-semibold py-2 px-3.5 rounded-xl text-xs flex items-center gap-1.5 shadow transition-all active:scale-98"
            title="Xuất danh sách cuộc thi hiện hành ra file Excel"
          >
            <FileSpreadsheet className="w-4 h-4" />
            Xuất Excel cuộc thi
          </button>

          <button
            onClick={handleOpenAdd}
            className="bg-blue-600 hover:bg-blue-700 text-white font-semibold py-2 px-4 rounded-xl text-xs flex items-center gap-2 shadow transition-all duration-150 transform hover:-translate-y-0.5 active:translate-y-0"
          >
            <Plus className="w-4 h-4" />
            Tạo cuộc thi mới
          </button>
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div className="bg-white p-4 rounded-xl border border-slate-100 shadow-sm flex flex-col md:flex-row md:items-center gap-4 justify-between">
        
        {/* State filters */}
        <div className="flex flex-wrap items-center gap-1.5 bg-slate-50 p-1.5 rounded-lg border border-slate-200/50 self-start">
          {(['Tất cả', 'Đang diễn ra', 'Sắp diễn ra', 'Đã kết thúc'] as const).map((st) => (
            <button
              key={st}
              onClick={() => setFilterStatus(st)}
              className={`px-3 py-1.5 rounded-md text-xs font-semibold whitespace-nowrap transition-colors ${
                filterStatus === st 
                  ? 'bg-white text-blue-600 shadow' 
                  : 'text-slate-500 hover:text-slate-800'
              }`}
            >
              {st}
            </button>
          ))}
        </div>

        {/* Search Input Bar */}
        <div className="relative w-full md:max-w-xs">
          <span className="absolute inset-y-0 left-0 flex items-center pl-3 text-slate-400">
            <Search className="h-4 w-4" />
          </span>
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Tìm kiếm cuộc thi, đề thi..."
            className="w-full pl-9 pr-3 py-1.5 border border-slate-200 rounded-lg text-xs bg-slate-50/50 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-colors"
          />
        </div>
      </div>

      {/* Primary Exams Grid */}
      <div className="bg-white rounded-xl border border-slate-100 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-150 text-slate-500 font-bold uppercase tracking-wider">
                <th className="py-3 px-4 w-12 text-center">Mã</th>
                <th className="py-3 px-4">Tên cuộc thi</th>
                <th className="py-3 px-4">Thời gian mở đề</th>
                <th className="py-3 px-4">Thời gian đóng đề</th>
                <th className="py-3 px-4 text-center">Thời gian làm bài</th>
                <th className="py-3 px-4 text-center">Thang điểm</th>
                <th className="py-3 px-4 text-center">Số lần thi</th>
                <th className="py-3 px-4">Trạng thái</th>
                <th className="py-3 px-4 text-center">Thí sinh</th>
                <th className="py-3 px-4 text-center">Đã nộp</th>
                <th className="py-3 px-4 text-center">Công khai</th>
                <th className="py-3 px-4 text-right">Hành động</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredExams.length === 0 ? (
                <tr>
                  <td colSpan={12} className="py-8 text-center text-slate-400">
                    Không tìm thấy cuộc thi trực tuyến nào phù hợp.
                  </td>
                </tr>
              ) : (
                filteredExams.map((exam) => (
                  <tr key={exam.id} className="hover:bg-slate-50/50 transition-colors">
                    <td className="py-3 px-4 font-mono font-bold text-slate-400 text-center">{exam.id}</td>
                    <td className="py-3 px-4 font-bold text-slate-800 text-slate-755">
                      <div>{exam.title}</div>
                      <div className="flex flex-wrap gap-1 mt-1">
                        <span className="inline-flex items-center text-[9px] text-[#1E3A8A] bg-blue-50/50 border border-[#1E3A8A]/10 px-1.5 py-0.2 rounded font-medium">
                          NH: {exam.academicYear || "2025-2026"}
                        </span>
                        <span className="inline-flex items-center text-[9px] text-emerald-850 bg-emerald-50 border border-emerald-200 px-1.5 py-0.2 rounded font-medium">
                          {exam.contestType || "Chính trị - Pháp luật"}
                        </span>
                        {exam.randomizeQuestions !== false && (
                          <span className="inline-flex items-center text-[9px] text-amber-700 bg-amber-50 border border-amber-200/60 px-1.5 py-0.2 rounded font-semibold" title="Trộn ngẫu nhiên câu hỏi đối với từng sinh viên">
                            Trộn câu hỏi 🔀
                          </span>
                        )}
                        {exam.randomizeAnswers !== false && (
                          <span className="inline-flex items-center text-[9px] text-amber-700 bg-amber-50 border border-amber-200/60 px-1.5 py-0.2 rounded font-semibold" title="Trộn ngẫu nhiên các lựa chọn đáp án">
                            Trộn đáp án 🔄
                          </span>
                        )}
                      </div>
                      {exam.questionSource === 'bank' ? (
                        <div className="inline-flex items-center gap-1 text-[9px] text-blue-700 bg-blue-50 border border-blue-200 px-1.5 py-0.5 rounded font-medium mt-1">
                          <span className="uppercase text-[8px] font-bold tracking-wider px-1 py-0.2 rounded bg-blue-100">Ngân hàng</span>
                          <span className="font-black text-slate-700">
                            {exam.bankId ? (banks.find(b => b.id === exam.bankId)?.name || 'Không xác định') : 'Chưa liên kết ngân hàng đề!'}
                          </span>
                          <span className="text-slate-350">|</span>
                          <span className="text-slate-600">Lấy ngẫu nhiên <strong className="text-blue-700">{exam.randomQuestionCount || 10}</strong> câu</span>
                        </div>
                      ) : (
                        <div className="inline-flex items-center gap-1 text-[9px] text-slate-600 bg-slate-50 border border-slate-150 px-1.5 py-0.5 rounded font-medium mt-1">
                          <span className="uppercase text-[8px] font-bold tracking-wider px-1 py-0.2 rounded bg-slate-200 text-slate-700">Tĩnh</span>
                          <span className="text-slate-500">Bộ câu hỏi biên soạn cố định</span>
                        </div>
                      )}
                      
                      {exam.perQuestionLimitSec !== undefined && exam.perQuestionLimitSec > 0 && (
                        <div className="inline-flex items-center gap-1 text-[9px] text-amber-700 bg-amber-50 border border-amber-200 px-1.5 py-0.5 rounded font-medium mt-1 ml-1.5">
                          <span className="uppercase text-[8px] font-bold tracking-wider px-1 py-0.2 rounded bg-amber-100">Giới hạn</span>
                          <span className="font-bold text-amber-800">{exam.perQuestionLimitSec}s/câu</span>
                        </div>
                      )}

                      {exam.passQuestionCount !== undefined && exam.passQuestionCount > 0 && (
                        <div className="inline-flex items-center gap-1 text-[9px] text-blue-700 bg-blue-50 border border-blue-200 px-1.5 py-0.5 rounded font-medium mt-1 ml-1.5 animate-pulse-subtle">
                          <span className="uppercase text-[8px] font-bold tracking-wider px-1 py-0.2 rounded bg-blue-100 text-blue-800">Đạt từ</span>
                          <span className="font-bold text-blue-800">{exam.passQuestionCount} câu đúng</span>
                        </div>
                      )}
                    </td>
                    <td className="py-3 px-4 text-slate-500 font-mono">{formatDateTimeToDDMMYY(exam.startTime)}</td>
                    <td className="py-3 px-4 text-slate-500 font-mono">{formatDateTimeToDDMMYY(exam.endTime)}</td>
                    <td className="py-3 px-4 text-center font-mono font-semibold text-slate-600 bg-slate-50/50">
                      {exam.duration} phút
                    </td>
                    <td className="py-3 px-4 text-center font-mono font-bold text-blue-600">
                      {exam.totalPoints}
                    </td>
                    <td className="py-3 px-4 text-center font-semibold text-slate-600">
                      {exam.maxAttempts ? `${exam.maxAttempts} lần` : 'Không giới hạn'}
                    </td>
                    <td className="py-3 px-4">
                      <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                        exam.status === 'Đang diễn ra' 
                          ? 'bg-emerald-50 text-emerald-700 border border-emerald-200' 
                          : exam.status === 'Sắp diễn ra'
                          ? 'bg-blue-50 text-blue-700 border border-blue-200'
                          : 'bg-slate-100 text-slate-600 border border-slate-200'
                      }`}>
                        {exam.status}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-center font-semibold font-mono text-slate-600">{exam.studentCount}</td>
                    <td className="py-3 px-4 text-center font-semibold font-mono text-slate-600">{exam.submittedCount}</td>
                    <td className="py-3 px-4 text-center">
                      <button
                        onClick={() => {
                          const updated = {
                            ...exam,
                            isPublished: exam.isPublished === false ? true : false
                          };
                          onUpdateExam(updated);
                        }}
                        className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-bold border transition-colors cursor-pointer ${
                          exam.isPublished !== false
                            ? 'bg-[rgba(16,185,129,0.1)] text-emerald-700 border-emerald-200 hover:bg-emerald-100/50'
                            : 'bg-slate-100 text-slate-500 border-slate-200 hover:bg-slate-200/80'
                        }`}
                        title={exam.isPublished !== false ? "Click để ẩn cuộc thi với thí sinh" : "Click để công khai cuộc thi tới thí sinh"}
                      >
                        <span className={`w-1.5 h-1.5 rounded-full ${exam.isPublished !== false ? 'bg-emerald-500 animate-pulse' : 'bg-slate-400'}`}></span>
                        {exam.isPublished !== false ? 'Công khai' : 'Ẩn (Thí sinh)'}
                      </button>
                    </td>
                    <td className="py-3 px-4 text-right">
                      <div className="flex items-center justify-end gap-1.5">
                        <button
                          onClick={() => handleOpenEdit(exam)}
                          className="p-1 px-2 text-blue-600 stroke-2 hover:bg-blue-50 rounded text-[11px] font-semibold transition"
                          title="Chỉnh sửa cuộc thi"
                        >
                          Sửa
                        </button>
                        {confirmingDeleteExamId === exam.id ? (
                          <div className="flex items-center gap-1 bg-red-50 border border-red-200 p-1 rounded">
                            <span className="text-[9px] font-extrabold text-red-800 uppercase px-1 px-1.5 blinking animate-pulse">Xóa?</span>
                            <button
                              onClick={() => {
                                onDeleteExam(exam.id);
                                setConfirmingDeleteExamId(null);
                              }}
                              className="px-1.5 py-0.5 bg-red-600 text-white rounded text-[9px] font-black uppercase tracking-wider hover:bg-red-700 active:scale-95 transition"
                            >
                              Có
                            </button>
                            <button
                              onClick={() => setConfirmingDeleteExamId(null)}
                              className="px-1.5 py-0.5 bg-slate-200 text-slate-700 rounded text-[9px] font-black uppercase tracking-wider hover:bg-slate-300 active:scale-95 transition"
                            >
                              Không
                            </button>
                          </div>
                        ) : (
                          <button
                            onClick={() => {
                              setConfirmingDeleteExamId(exam.id);
                            }}
                            className="p-1 px-2 text-red-600 stroke-2 hover:bg-red-50 rounded text-[11px] font-semibold transition"
                            title="Xóa cuộc thi"
                          >
                            Xóa
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Setup Exam Modal Form */}
      {showModal && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 z-50 animate-fade-in">
          <div className="bg-white rounded-xl shadow-xl w-full max-w-lg border border-slate-100 overflow-hidden max-h-[90vh] flex flex-col">
            <div className="bg-[#0d3b66] p-4 text-white flex items-center justify-between flex-shrink-0">
              <h3 className="font-display font-semibold text-sm uppercase tracking-wide">
                {editMode ? 'Chỉnh sửa thông tin cuộc thi' : 'Tạo mới cuộc thi trực tuyến'}
              </h3>
              <button 
                onClick={() => setShowModal(false)}
                className="text-white/60 hover:text-white font-bold text-sm"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleSubmit} className="p-5 space-y-4 text-slate-700 overflow-y-auto flex-1">
              
              <div>
                <label className="block text-[11px] font-semibold text-slate-500 uppercase tracking-wider mb-1">
                  Tên cuộc thi / Đề kiểm tra *
                </label>
                <input
                  type="text"
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="Ví dụ: Tìm hiểu biển đảo quê hương"
                  className="w-full px-3 py-1.5 border border-slate-200 rounded-lg text-xs focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-[11px] font-semibold text-slate-500 uppercase tracking-wider mb-1">
                    Năm học *
                  </label>
                  <select
                    required
                    value={academicYear}
                    onChange={(e) => setAcademicYear(e.target.value)}
                    className="w-full px-3 py-1.5 border border-slate-200 bg-white rounded-lg text-xs focus:outline-none focus:ring-2"
                  >
                    {ACADEMIC_YEARS.map(y => (
                      <option key={y} value={y}>{y}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-[11px] font-semibold text-slate-500 uppercase tracking-wider mb-1">
                    Loại cuộc thi *
                  </label>
                  <input
                    type="text"
                    required
                    list="contest-types"
                    value={contestType}
                    onChange={(e) => setContestType(e.target.value)}
                    className="w-full px-3 py-1.5 border border-slate-200 bg-white rounded-lg text-xs focus:outline-none focus:ring-2"
                    placeholder="Chọn hoặc tự điền Loại cuộc thi..."
                  />
                  <datalist id="contest-types">
                    {Array.from(new Set([
                      ...CONTEST_TYPES,
                      ...exams.map(e => e.contestType).filter(Boolean) as string[]
                    ])).map(t => (
                      <option key={t} value={t} />
                    ))}
                  </datalist>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-[11px] font-semibold text-slate-500 uppercase tracking-wider mb-1">
                    Thời gian mở đề *
                  </label>
                  <input
                    type="text"
                    required
                    value={startTime}
                    onChange={(e) => setStartTime(e.target.value)}
                    placeholder="dd/mm/yyyy HH:mm"
                    className="w-full px-3 py-1.5 border border-slate-200 rounded-lg text-xs font-mono focus:outline-none focus:ring-2 focus:ring-blue-500/20"
                  />
                  <span className="text-[10px] text-slate-400 mt-1 block">Định dạng: dd/mm/yyyy HH:mm</span>
                </div>

                <div>
                  <label className="block text-[11px] font-semibold text-slate-500 uppercase tracking-wider mb-1">
                    Thời gian đóng đề *
                  </label>
                  <input
                    type="text"
                    required
                    value={endTime}
                    onChange={(e) => setEndTime(e.target.value)}
                    placeholder="dd/mm/yyyy HH:mm"
                    className="w-full px-3 py-1.5 border border-slate-200 rounded-lg text-xs font-mono focus:outline-none focus:ring-2 focus:ring-blue-500/20"
                  />
                  <span className="text-[10px] text-slate-400 mt-1 block">Ví dụ: 25/05/2026 20:00</span>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-2">
                <div>
                  <label className="block text-[11px] font-semibold text-slate-500 uppercase tracking-wider mb-1">
                    Làm bài (phút) *
                  </label>
                  <input
                    type="number"
                    step="any"
                    min={0.1}
                    required
                    disabled={isPerQuestionLimit}
                    value={duration}
                    onChange={(e) => setDuration(Math.floor(Number(e.target.value) || 0))}
                    className={`w-full px-3 py-1.5 border border-slate-200 rounded-lg text-xs font-mono focus:outline-none focus:ring-2 focus:ring-blue-500/20 ${
                      isPerQuestionLimit ? 'bg-slate-100 text-slate-500 font-bold' : ''
                    }`}
                  />
                  {isPerQuestionLimit && (
                    <span className="text-[10px] text-amber-700 font-bold block mt-1 animate-pulse">⏰ Tự động tính</span>
                  )}
                </div>

                <div>
                  <label className="block text-[11px] font-semibold text-slate-500 uppercase tracking-wider mb-1">
                    Tổng điểm *
                  </label>
                  <input
                    type="number"
                    min={1}
                    required
                    value={totalPoints}
                    onChange={(e) => setTotalPoints(Number(e.target.value))}
                    className="w-full px-3 py-1.5 border border-slate-200 rounded-lg text-xs font-mono focus:outline-none focus:ring-2 focus:ring-blue-500/20"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-semibold text-slate-500 uppercase tracking-wider mb-1">
                    Trạng thái
                  </label>
                  <select
                    value={status}
                    onChange={(e) => setStatus(e.target.value as any)}
                    className="w-full px-2 py-1.5 border border-slate-200 bg-white rounded-lg text-xs focus:outline-none focus:ring-2"
                  >
                    <option value="Đang diễn ra">Đang diễn ra</option>
                    <option value="Sắp diễn ra">Sắp diễn ra</option>
                    <option value="Đã kết thúc">Đã kết thúc</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-slate-500 uppercase tracking-wider mb-1">
                  Số lần tham gia tối đa của sinh viên *
                </label>
                <select
                  value={maxAttempts}
                  onChange={(e) => setMaxAttempts(Number(e.target.value))}
                  className="w-full px-3 py-1.5 border border-slate-200 bg-white rounded-lg text-xs focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
                >
                  <option value={1}>1 lần</option>
                  <option value={2}>2 lần</option>
                  <option value={3}>3 lần</option>
                  <option value={5}>5 lần</option>
                  <option value={0}>Không giới hạn (Thi tự do ôn luyện)</option>
                </select>
                <span className="text-[10px] text-slate-400 mt-1 block">
                  Hệ thống tự động kiểm tra lịch sử nộp bài và chặn sinh viên tham gia kỳ thi này nếu đã thi hết lượt quy định.
                </span>
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-slate-500 uppercase tracking-wider mb-1 font-display">
                  Số câu trả lời đúng tối thiểu để ĐẠT
                </label>
                <input
                  type="number"
                  min={1}
                  placeholder="Để trống/0 để tự động quy đổi (mặc định ≥ 50% số câu)"
                  value={passQuestionCount}
                  onChange={(e) => setPassQuestionCount(e.target.value === '' ? '' : Math.floor(Number(e.target.value) || 0))}
                  className="w-full px-3 py-1.5 border border-slate-200 rounded-lg text-xs font-mono focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
                />
                <span className="text-[10px] text-slate-400 mt-1 block">
                  Căn cứ để đánh giá kết quả của sinh viên là ĐẠT hoặc CHƯA ĐẠT dựa trên tổng số câu hỏi thực tế trong cuộc thi.
                </span>
              </div>

              {/* CẤU HÌNH HÌNH THỨC TÍNH THỜI GIAN */}
              <div className="p-4 bg-slate-50 rounded-xl border border-slate-200 space-y-3.5">
                <label className="block text-[11px] font-bold text-slate-600 uppercase tracking-wider">
                  Hình thức tính thời gian thi
                </label>
                
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  <button
                    type="button"
                    onClick={() => setIsPerQuestionLimit(false)}
                    className={`p-3 rounded-xl border text-left transition cursor-pointer ${
                      !isPerQuestionLimit 
                        ? 'bg-blue-50/50 border-blue-400 text-blue-950 ring-2 ring-blue-500/5 font-bold shadow-xs' 
                        : 'bg-white border-slate-150 text-slate-650 hover:bg-slate-100/50'
                    }`}
                  >
                    <div className="font-bold text-xs mb-1 flex items-center gap-1.5">
                      Thời gian toàn cuộc thi
                    </div>
                    <p className="text-[10px] text-slate-450 leading-relaxed font-normal">
                      Sử dụng thời gian tổng làm bài (chỉ chịu giới hạn tổng cuộc thi). Sinh viên <strong>có thể xem lại câu trước</strong>.
                    </p>
                  </button>

                  <button
                    type="button"
                    onClick={() => setIsPerQuestionLimit(true)}
                    className={`p-3 rounded-xl border text-left transition cursor-pointer ${
                      isPerQuestionLimit 
                        ? 'bg-amber-50/50 border-amber-400 text-amber-950 ring-2 ring-amber-500/5 font-bold shadow-xs' 
                        : 'bg-white border-slate-150 text-slate-650 hover:bg-slate-100/50'
                    }`}
                  >
                    <div className="font-bold text-xs mb-1 flex items-center gap-1.5 font-display">
                      Thời gian từng câu hỏi
                    </div>
                    <p className="text-[10px] text-slate-450 leading-relaxed font-normal">
                      Cấu hình số giây giới hạn riêng cho từng câu hỏi. Hết giờ <strong>tự chuyển câu khác</strong>, chặn hoàn toàn xem lại câu trước.
                    </p>
                  </button>
                </div>

                {isPerQuestionLimit && (
                  <div className="pt-2 border-t border-amber-200/50 flex items-center gap-3 animate-fade-in">
                    <span className="text-[11px] font-semibold text-slate-600 whitespace-nowrap">Thời gian tối đa mỗi câu:</span>
                    <select
                      value={perQuestionSec}
                      onChange={(e) => setPerQuestionSec(Math.floor(Number(e.target.value) || 1))}
                      className="bg-white border border-slate-200 rounded-lg text-xs font-bold px-2.5 py-1.5 focus:border-blue-500 focus:outline-none cursor-pointer flex-1"
                    >
                      <option value="15">15 giây</option>
                      <option value="20">20 giây</option>
                      <option value="30">30 giây</option>
                      <option value="45">45 giây</option>
                      <option value="60">60 giây (1 phút)</option>
                      <option value="90">90 giây (1.5 phút)</option>
                      <option value="120">120 giây (2 phút)</option>
                    </select>
                  </div>
                )}
              </div>

              {/* Cấu hình Ngân hàng câu hỏi & Lấy ngẫu nhiên */}
              <div className="p-4 bg-slate-50 rounded-xl border border-slate-200 space-y-3">
                <label className="block text-[11px] font-bold text-slate-600 uppercase tracking-wider">
                  Nguồn & Phương thức lấy câu hỏi
                </label>
                
                <div className="grid grid-cols-2 gap-3">
                  <label className="flex items-center gap-2 p-2 bg-white rounded-lg border border-slate-200 hover:bg-slate-100/50 cursor-pointer transition">
                    <input
                      type="radio"
                      name="questionSource"
                      checked={questionSource === 'static'}
                      onChange={() => setQuestionSource('static')}
                      className="accent-blue-600"
                    />
                    <span className="text-xs font-semibold text-slate-700">Đề thi cố định</span>
                  </label>
                  <label className="flex items-center gap-2 p-2 bg-white rounded-lg border border-slate-200 hover:bg-slate-100/50 cursor-pointer transition">
                    <input
                      type="radio"
                      name="questionSource"
                      checked={questionSource === 'bank'}
                      onChange={() => setQuestionSource('bank')}
                      className="accent-blue-600"
                    />
                    <span className="text-xs font-bold text-blue-700">Rút từ Ngân hàng</span>
                  </label>
                </div>

                {questionSource === 'bank' && (
                  <div className="grid grid-cols-2 gap-3 pt-2 border-t border-slate-200/60 animate-fade-in col-span-2">
                    <div>
                      <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1">
                        Chọn ngân hàng câu hỏi
                      </label>
                      <select
                        value={bankId}
                        onChange={(e) => setBankId(e.target.value)}
                        className="w-full px-2 py-1.5 border border-slate-200 bg-white rounded-lg text-xs font-medium focus:outline-none focus:ring-1 focus:ring-blue-550"
                      >
                        {banks.map((b) => {
                          const count = questions.filter(q => q.bankId === b.id).length;
                          return (
                            <option key={b.id} value={b.id}>
                              {b.name} ({count} câu)
                            </option>
                          );
                        })}
                      </select>
                    </div>

                    <div>
                      <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1">
                        Số câu random rút từ ngân hàng *
                      </label>
                      <input
                        type="number"
                        min={1}
                        required
                        value={randomQuestionCount}
                        onChange={(e) => setRandomQuestionCount(Math.floor(Number(e.target.value) || 1))}
                        className="w-full px-2.5 py-1.5 border border-slate-200 rounded-lg text-xs font-mono font-bold focus:outline-none focus:ring-1 focus:ring-blue-550"
                      />
                    </div>

                    {/* Show live warning messages right inside the form */}
                    {bankId && (() => {
                      const selectedBankCount = questions.filter(q => q.bankId === bankId).length;
                      if (selectedBankCount === 0) {
                        return (
                          <div className="col-span-2 p-2.5 bg-red-50 text-red-700 rounded-lg border border-red-100 text-[10px] leading-relaxed flex items-center gap-2">
                            <span>⚠️ Ngân hàng được chọn hiện chưa có câu hỏi nào. Bạn hãy soạn câu hỏi trước để tránh sự cố rớt liên kết cuộc thi!</span>
                          </div>
                        );
                      }
                      if (Number(randomQuestionCount) > selectedBankCount) {
                        return (
                          <div className="col-span-2 p-2.5 bg-amber-50 text-amber-700 rounded-lg border border-amber-200/80 text-[10px] leading-relaxed flex items-center gap-2">
                            <span>⚠️ Lưu ý: Số câu lấy ngẫu nhiên ({randomQuestionCount} câu) vượt quá số lượng câu hiện hữu trong ngân hàng đề này ({selectedBankCount} câu). Vui lòng cấu hình hợp lệ trước khi lưu!</span>
                          </div>
                        );
                      }
                      return null;
                    })()}
                  </div>
                )}
              </div>

              {/* Cài đặt Trộn Đề & Chống Gian Lận */}
              <div className="p-4 bg-amber-50/40 rounded-xl border border-amber-200/60 space-y-3 shadow-3xs">
                <label className="block text-[11px] font-bold text-amber-800 uppercase tracking-wider leading-none">
                  Trộn đề & Chống gian lận (Cheating Prevention)
                </label>
                
                <div className="space-y-2.5">
                  <label className="flex items-start gap-2.5 cursor-pointer select-none">
                    <input
                      type="checkbox"
                      id="randomizeQuestionsCheckbox"
                      checked={randomizeQuestions}
                      onChange={(e) => setRandomizeQuestions(e.target.checked)}
                      className="w-4 h-4 mt-0.5 rounded text-amber-600 focus:ring-amber-500 border-slate-300 accent-amber-650 cursor-pointer"
                    />
                    <div className="text-left">
                      <span className="text-xs font-bold text-slate-700">Trộn ngẫu nhiên câu hỏi đối với từng sinh viên</span>
                      <p className="text-[10px] text-slate-500 leading-normal font-normal">Hệ thống xáo trộn trật tự câu hỏi của đề thi để mỗi thí sinh nhận được một bản đề thi duy nhất (mã đề độc lập).</p>
                    </div>
                  </label>

                  <label className="flex items-start gap-2.5 cursor-pointer select-none pt-2 border-t border-amber-150">
                    <input
                      type="checkbox"
                      id="randomizeAnswersCheckbox"
                      checked={randomizeAnswers}
                      onChange={(e) => setRandomizeAnswers(e.target.checked)}
                      className="w-4 h-4 mt-0.5 rounded text-amber-600 focus:ring-amber-500 border-slate-300 accent-amber-650 cursor-pointer"
                    />
                    <div className="text-left">
                      <span className="text-xs font-bold text-slate-700">Trộn ngẫu nhiên các lựa chọn đáp án (A, B, C, D)</span>
                      <p className="text-[10px] text-slate-500 leading-normal font-normal">Xáo trộn trật tự các câu lựa chọn của toàn bộ các câu hỏi. Triệt tiêu hoàn toàn khả năng trao đổi, chép đáp án theo ký tự.</p>
                    </div>
                  </label>
                </div>
              </div>

              {/* Trạng thái công khai tới thí sinh */}
              <div className="flex items-center gap-2.5 p-3.5 bg-blue-50/40 rounded-xl border border-blue-100">
                <input
                  type="checkbox"
                  id="isPublishedCheckbox"
                  checked={isPublished}
                  onChange={(e) => setIsPublished(e.target.checked)}
                  className="w-4 h-4 rounded text-blue-600 focus:ring-blue-500 border-slate-300 accent-blue-600 cursor-pointer"
                />
                <label htmlFor="isPublishedCheckbox" className="text-xs font-bold text-slate-700 cursor-pointer select-none">
                  Công khai cuộc thi trực tuyến này tới thí sinh (Cho phép thí sinh xem và thi)
                </label>
              </div>

              <div className="pt-4 border-t border-slate-100 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  className="px-3.5 py-1.5 border border-slate-200 text-slate-600 rounded-lg text-xs hover:bg-slate-50 transition font-medium"
                >
                  Hủy bỏ
                </button>
                <button
                  type="submit"
                  className="px-4 py-1.5 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-xs font-semibold shadow transition"
                >
                  Đồng ý lưu
                </button>
              </div>

            </form>
          </div>
        </div>
      )}

    </div>
  );
}
