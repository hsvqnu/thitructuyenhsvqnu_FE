import React, { useState, useRef, useEffect } from 'react';
import { Exam, Question, QuestionBank } from '../types';
import * as XLSX from 'xlsx';
import { Plus, Trash2, Edit2, Search, HelpCircle, Save, Check, Download, Upload, FileSpreadsheet, FolderOpen, BookOpen } from 'lucide-react';

interface AdminQuestionsProps {
  exams: Exam[];
  questions: Question[];
  onAddQuestion: (q: Question) => void;
  onAddQuestions?: (qs: Question[]) => void;
  onUpdateQuestion: (updated: Question) => void;
  onDeleteQuestion: (id: string) => void;
  banks: QuestionBank[];
  onUpdateBanks: (updated: QuestionBank[]) => void;
  onDeleteBank: (id: string) => void;
}

export default function AdminQuestions({ 
  exams, 
  questions, 
  onAddQuestion, 
  onAddQuestions, 
  onUpdateQuestion, 
  onDeleteQuestion,
  banks,
  onUpdateBanks,
  onDeleteBank
}: AdminQuestionsProps) {
  // Navigation: 'cauhoi' (manage questions) or 'nganhang' (manage question banks)
  const [questionsViewTab, setQuestionsViewTab] = useState<'cauhoi' | 'nganhang'>('cauhoi');

  // Question Filter attributes
  const [filterMode, setFilterMode] = useState<'exam' | 'bank'>('bank');
  const [selectedExamId, setSelectedExamId] = useState(exams[0]?.id ?? '');
  const [selectedBankId, setSelectedBankId] = useState(banks[0]?.id ?? '');
  const [searchQuery, setSearchQuery] = useState('');

  // Synchronize target selections when data flows in real-time
  useEffect(() => {
    if (!selectedExamId && exams.length > 0) {
      setSelectedExamId(exams[0].id);
    }
  }, [exams, selectedExamId]);

  useEffect(() => {
    if (!selectedBankId && banks.length > 0) {
      setSelectedBankId(banks[0].id);
    }
  }, [banks, selectedBankId]);
  
  // Question Form attributes
  const [showForm, setShowForm] = useState(false);
  const [editMode, setEditMode] = useState(false);
  const [editingQuestionId, setEditingQuestionId] = useState('');
  
  const [content, setContent] = useState('');
  const [options, setOptions] = useState<string[]>(['', '', '', '']);
  const [correctOptionIndex, setCorrectOptionIndex] = useState<number>(0);
  const [points, setPoints] = useState<number>(2);

  // Form question mapping destination
  const [questionSourceType, setQuestionSourceType] = useState<'exam' | 'bank'>('bank');
  const [targetBankId, setTargetBankId] = useState<string>(banks[0]?.id || '');
  const [targetExamId, setTargetExamId] = useState<string>(exams[0]?.id || '');

  useEffect(() => {
    if (!targetExamId && exams.length > 0) {
      setTargetExamId(exams[0].id);
    }
  }, [exams, targetExamId]);

  useEffect(() => {
    if (!targetBankId && banks.length > 0) {
      setTargetBankId(banks[0].id);
    }
  }, [banks, targetBankId]);

  // Question Bank Editing modal states
  const [showBankModal, setShowBankModal] = useState(false);
  const [editBankMode, setEditBankMode] = useState(false);
  const [editingBankId, setEditingBankId] = useState('');
  const [bankName, setBankName] = useState('');
  const [bankDescription, setBankDescription] = useState('');
  const [confirmingDeleteBankId, setConfirmingDeleteBankId] = useState<string | null>(null);

  const fileInputRef = useRef<HTMLInputElement>(null);

  const parseRawCSV = (text: string) => {
    let lines = text.split(/\r?\n/).filter(line => line.trim() !== "");
    if (lines.length === 0) return [];
    
    // Auto-detect comma or semicolon, or read sep= metadata if present
    let sep = ';';
    if (lines[0].startsWith('sep=')) {
      sep = lines[0].substring(4).trim();
      lines = lines.slice(1);
    } else {
      const firstLine = lines[0];
      const commaCount = (firstLine.match(/,/g) || []).length;
      const semiCount = (firstLine.match(/;/g) || []).length;
      sep = semiCount > commaCount ? ';' : ',';
    }

    return lines.map(line => {
      const result: string[] = [];
      let current = '';
      let inQuotes = false;
      for (let i = 0; i < line.length; i++) {
        const char = line[i];
        if (char === '"') {
          if (inQuotes && line[i + 1] === '"') {
            current += '"';
            i++;
          } else {
            inQuotes = !inQuotes;
          }
        } else if (char === sep && !inQuotes) {
          result.push(current.trim());
          current = '';
        } else {
          current += char;
        }
      }
      result.push(current.trim());
      return result;
    });
  };

  const handleImportCSV = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (filterMode === 'exam' && !selectedExamId) {
      alert("Vui lòng chọn hoặc cấu hình cuộc thi trước khi nhập câu hỏi.");
      return;
    }
    if (filterMode === 'bank' && !selectedBankId) {
      alert("Vui lòng chọn ngân hàng câu hỏi trước khi nhập câu hỏi.");
      return;
    }
    const file = e.target.files?.[0];
    if (!file) return;

    const processRows = (rows: any[][]) => {
      if (rows.length <= 1) {
        alert("Không tìm thấy dữ liệu câu hỏi trong tập tin (hoặc chỉ có dòng tiêu đề).");
        return;
      }

      const importedQuestions: Question[] = [];
      let skippedCount = 0;

      for (let i = 1; i < rows.length; i++) {
        const row = rows[i];
        if (!row || row.length < 5) {
          if (row && row.join("").trim() !== "") {
            skippedCount++;
          }
          continue;
        }

        const qContent = row[0] ? String(row[0]).replace(/^"|"$/g, '').trim() : "";
        const optA = row[1] ? String(row[1]).replace(/^"|"$/g, '').trim() : "";
        const optB = row[2] ? String(row[2]).replace(/^"|"$/g, '').trim() : "";
        const optC = row[3] ? String(row[3]).replace(/^"|"$/g, '').trim() : "";
        const optD = row[4] ? String(row[4]).replace(/^"|"$/g, '').trim() : "";
        const rawCorrect = row[5] ? String(row[5]).replace(/^"|"$/g, '').trim().toUpperCase() : "";
        const rawPts = row[6] ? String(row[6]).replace(/^"|"$/g, '').trim() : "2";

        if (!qContent) {
          skippedCount++;
          continue;
        }

        if (!optA && !optB) {
          skippedCount++;
          continue;
        }

        const finalOptions = [
          optA || "Đáp án A",
          optB || "Đáp án B",
          optC || "Đáp án C",
          optD || "Đáp án D"
        ];

        let correctIdx = 0;
        if (rawCorrect === "B" || rawCorrect === "1") {
          correctIdx = 1;
        } else if (rawCorrect === "C" || rawCorrect === "2") {
          correctIdx = 2;
        } else if (rawCorrect === "D" || rawCorrect === "3") {
          correctIdx = 3;
        } else if (rawCorrect === "A" || rawCorrect === "0") {
          correctIdx = 0;
        } else {
          correctIdx = 0;
        }

        const ptsVal = parseFloat(rawPts) || 2;

        const activeTarget = filterMode === 'bank' ? selectedBankId : selectedExamId;
        importedQuestions.push({
          id: `Q${activeTarget}_${Date.now()}_index_${i}`,
          examId: filterMode === 'exam' ? selectedExamId : "",
          bankId: filterMode === 'bank' ? selectedBankId : undefined,
          content: qContent,
          options: finalOptions,
          correctOptionIndex: correctIdx,
          points: ptsVal
        });
      }

      if (importedQuestions.length === 0) {
        alert(`Không phân tích được câu hỏi hợp lệ nào. Hãy dùng nút "Tải file mẫu" để xem đúng format.`);
        return;
      }

      if (onAddQuestions) {
        onAddQuestions(importedQuestions);
      } else {
        importedQuestions.forEach(q => onAddQuestion(q));
      }

      const containerLabel = filterMode === 'bank' 
        ? `Ngân hàng "${banks.find(b => b.id === selectedBankId)?.name}"`
        : `cuộc thi "${exams.find(e => e.id === selectedExamId)?.title}"`;

      alert(`Đã nhập thành công ${importedQuestions.length} câu hỏi vào ${containerLabel}! (Đã bỏ qua ${skippedCount} dòng lỗi)`);
    };

    const isXlsx = file.name.endsWith('.xlsx') || file.name.endsWith('.xls');
    const reader = new FileReader();

    if (isXlsx) {
      reader.onload = (event) => {
        try {
          const data = new Uint8Array(event.target?.result as ArrayBuffer);
          const workbook = XLSX.read(data, { type: 'array' });
          const firstSheetName = workbook.SheetNames[0];
          const worksheet = workbook.Sheets[firstSheetName];
          const jsonData = XLSX.utils.sheet_to_json<any[]>(worksheet, { header: 1 });
          processRows(jsonData);
          if (e.target) e.target.value = '';
        } catch (err) {
          console.error(err);
          alert("Có lỗi bất ngờ xảy ra khi đọc file Excel. Vui lòng kiểm tra lại định dạng tệp.");
        }
      };
      reader.readAsArrayBuffer(file);
    } else {
      reader.onload = (event) => {
        try {
          const text = event.target?.result as string;
          if (!text) {
            alert("Tập tin rỗng hoặc lỗi.");
            return;
          }
          const rows = parseRawCSV(text);
          processRows(rows);
          if (e.target) e.target.value = '';
        } catch (err) {
          console.error(err);
          alert("Có lỗi bất ngờ xảy ra khi đọc file CSV. Vui lòng kiểm tra lại định dạng tệp.");
        }
      };
      reader.readAsText(file, "UTF-8");
    }
  };

  const exportQuestionsToExcel = () => {
    if (filterMode === 'exam' && !selectedExamId) {
      alert("Vui lòng chọn một cuộc thi trước khi xuất Excel.");
      return;
    }
    if (filterMode === 'bank' && !selectedBankId) {
      alert("Vui lòng chọn ngân hàng câu hỏi trước khi xuất Excel.");
      return;
    }
    const headers = [
      "Nội dung câu hỏi",
      "Phương án A",
      "Phương án B",
      "Phương án C",
      "Phương án D",
      "Đáp án đúng (A/B/C/D)",
      "Điểm số"
    ];

    const rows = filteredQuestionsList.map(q => {
      const correctChar = String.fromCharCode(65 + q.correctOptionIndex);
      return [
        q.content,
        q.options[0] || "",
        q.options[1] || "",
        q.options[2] || "",
        q.options[3] || "",
        correctChar,
        q.points || 2
      ];
    });

    const worksheet = XLSX.utils.aoa_to_sheet([headers, ...rows]);
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, "Questions");
    const fileSuffix = filterMode === 'bank' ? `NganHang_${selectedBankId}` : `DeThi_${selectedExamId}`;
    XLSX.writeFile(workbook, `QNU_NganHangCauHoi_${fileSuffix}_${new Date().toISOString().slice(0, 10)}.xlsx`);
  };

  const downloadTemplate = () => {
    const headers = [
      "Nội dung câu hỏi",
      "Phương án A",
      "Phương án B",
      "Phương án C",
      "Phương án D",
      "Đáp án đúng (A/B/C/D)",
      "Điểm số"
    ];

    const sampleRows = [
      [
        "Ai là người sáng lập ra Hội Liên hiệp Thanh niên Việt Nam?",
        "Chủ tịch Hồ Chí Minh",
        "Đại tướng Võ Nguyên Giáp",
        "Đồng chí Nguyễn Chí Thanh",
        "Đồng chí Nguyễn Văn Cừ",
        "A",
        2
      ],
      [
        "Trường Đại học Quy Nhơn được thành lập vào năm nào?",
        "Năm 1957",
        "Năm 1977",
        "Năm 1987",
        "Năm 1997",
        "B",
        2.5
      ]
    ];

    const worksheet = XLSX.utils.aoa_to_sheet([headers, ...sampleRows]);
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, "Template");
    XLSX.writeFile(workbook, "QNU_FileMau_DinhDang_CauHoi.xlsx");
  };

  const handleOpenAdd = () => {
    setEditMode(false);
    setContent('');
    setOptions(['', '', '', '']);
    setCorrectOptionIndex(0);
    setPoints(2);
    setQuestionSourceType(filterMode);
    setTargetBankId(selectedBankId || (banks[0]?.id || ''));
    setTargetExamId(selectedExamId || (exams[0]?.id || ''));
    setShowForm(true);
  };

  const handleOpenEdit = (q: Question) => {
    setEditMode(true);
    setEditingQuestionId(q.id);
    setContent(q.content);
    setOptions([...q.options]);
    setCorrectOptionIndex(q.correctOptionIndex);
    setPoints(q.points);
    if (q.bankId) {
      setQuestionSourceType('bank');
      setTargetBankId(q.bankId);
      setTargetExamId(exams[0]?.id || '');
    } else {
      setQuestionSourceType('exam');
      setTargetExamId(q.examId);
      setTargetBankId(banks[0]?.id || '');
    }
    setShowForm(true);
  };

  const handleOptionChange = (index: number, val: string) => {
    const updated = [...options];
    updated[index] = val;
    setOptions(updated);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!content.trim()) {
      alert("Nội dung câu hỏi không được bỏ trống.");
      return;
    }
    if (options.some(opt => !opt.trim())) {
      alert("Vui lòng nhập đầy đủ cả 4 phương án trả lời tham khảo.");
      return;
    }

    const examIdVal = questionSourceType === 'exam' ? targetExamId : "";
    const bankIdVal = questionSourceType === 'bank' ? targetBankId : undefined;

    if (editMode) {
      const updatedQuestion: Question = {
        id: editingQuestionId,
        examId: examIdVal,
        bankId: bankIdVal,
        content,
        options,
        correctOptionIndex,
        points: Number(points)
      };
      onUpdateQuestion(updatedQuestion);
    } else {
      const activePrefix = questionSourceType === 'bank' ? targetBankId : targetExamId;
      const newQuestion: Question = {
        id: `Q${activePrefix}_${Date.now()}`,
        examId: examIdVal,
        bankId: bankIdVal,
        content,
        options,
        correctOptionIndex,
        points: Number(points)
      };
      onAddQuestion(newQuestion);
    }
    setShowForm(false);
  };

  // Filter questions dynamically based on selected filter mode (exam vs bank)
  const filteredQuestionsList = questions.filter(q => {
    if (filterMode === 'bank') {
      return q.bankId === selectedBankId;
    } else {
      return q.examId === selectedExamId;
    }
  });

  const searchedQuestions = filteredQuestionsList.filter(q => 
    q.content.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const activeExam = exams.find(e => e.id === selectedExamId);
  const activeBank = banks.find(b => b.id === selectedBankId);

  return (
    <div className="space-y-6">
      
      {/* Tab Switcher & Header */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 bg-slate-50 p-3 rounded-xl border border-slate-200">
        <div className="flex items-center gap-2">
          <button
            onClick={() => {
              setQuestionsViewTab('cauhoi');
              setShowForm(false);
            }}
            className={`px-4 py-2 rounded-lg text-xs font-bold transition flex items-center gap-2 ${
              questionsViewTab === 'cauhoi'
                ? 'bg-[#0d3b66] text-white shadow'
                : 'text-slate-600 hover:bg-slate-200/50'
            }`}
          >
            <BookOpen className="w-4 h-4" />
            Thiết lập Câu hỏi ({questions.length})
          </button>
          
          <button
            onClick={() => {
              setQuestionsViewTab('nganhang');
              setShowForm(false);
            }}
            className={`px-4 py-2 rounded-lg text-xs font-bold transition flex items-center gap-2 ${
              questionsViewTab === 'nganhang'
                ? 'bg-[#0d3b66] text-white shadow'
                : 'text-slate-600 hover:bg-slate-200/50'
            }`}
          >
            <FolderOpen className="w-4 h-4" />
            Nhóm Ngân hàng đề ({banks.length})
          </button>
        </div>
        
        <p className="text-[11px] font-medium text-slate-500 italic max-w-sm text-right">
          {questionsViewTab === 'cauhoi' 
            ? 'Xem, sửa, thêm câu hỏi hoặc nhập từ Excel CSV cho Kỳ thi hoặc Ngân hàng đề.'
            : 'Định nghĩa các danh mục Ngân hàng đề, từ đó hệ thống có thể rút ngẫu nhiên số lượng câu hỏi.'}
        </p>
      </div>

      {/* Title Header */}
      <div className="flex flex-col xl:flex-row justify-between items-start xl:items-center gap-4">
        <div>
          <h2 className="font-display font-extrabold text-xl text-slate-800 flex items-center gap-2.5">
            <span>{questionsViewTab === 'cauhoi' ? 'Cơ sở dữ liệu câu hỏi trắc nghiệm' : 'Danh mục các Ngân hàng câu hỏi'}</span>
          </h2>
          <p className="text-xs text-slate-500 mt-1">
            {questionsViewTab === 'cauhoi' 
              ? 'Soạn thảo, xáo trộn câu hỏi và thiết lập đáp án đúng đồng bộ thời gian thực lên hệ thống đám mây.' 
              : 'Các danh mục ngân hàng đề được bảo quản và đồng bộ hóa tự động trực tiếp qua Firebase Cloud.'}
          </p>
        </div>
        
         <div className="flex flex-wrap items-center gap-2">
          {/* Hidden file input */}
          <input 
            type="file" 
            ref={fileInputRef} 
            onChange={handleImportCSV} 
            accept=".csv,.xlsx,.xls" 
            className="hidden" 
          />

          {questionsViewTab === 'cauhoi' ? (
            <>
              <button
                onClick={downloadTemplate}
                className="bg-slate-650 hover:bg-slate-705 text-white font-semibold py-2 px-3.5 rounded-xl text-xs flex items-center gap-1.5 shadow-sm transition-all text-slate-700 bg-slate-100 hover:bg-slate-200 cursor-pointer"
                title="Tải tập tin Excel mẫu (.xlsx)"
              >
                <Download className="w-4 h-4" />
                Tải file mẫu Excel
              </button>

              <button
                onClick={() => fileInputRef.current?.click()}
                disabled={filterMode === 'bank' ? !selectedBankId : !selectedExamId}
                className="bg-emerald-600 hover:bg-emerald-750 disabled:bg-slate-300 disabled:cursor-not-allowed text-white font-semibold py-2 px-3.5 rounded-xl text-xs flex items-center gap-1.5 shadow transition-all active:scale-98 cursor-pointer"
                title="Nhập câu hỏi từ file Excel (.csv, .xlsx)"
              >
                <Upload className="w-4 h-4" />
                Nhập từ Excel
              </button>

              <button
                onClick={exportQuestionsToExcel}
                disabled={filterMode === 'bank' ? (!selectedBankId || searchedQuestions.length === 0) : (!selectedExamId || searchedQuestions.length === 0)}
                className="bg-amber-600 hover:bg-amber-705 disabled:bg-slate-300 disabled:cursor-not-allowed text-white font-semibold py-2 px-3.5 rounded-xl text-xs flex items-center gap-1.5 shadow transition-all active:scale-98 cursor-pointer"
                title="Xuất câu hỏi hiện tại ra file Excel .xlsx"
              >
                <FileSpreadsheet className="w-4 h-4" />
                Xuất Excel câu hỏi
              </button>

              <button
                onClick={handleOpenAdd}
                disabled={filterMode === 'bank' ? !selectedBankId : !selectedExamId}
                className="bg-blue-600 hover:bg-blue-700 disabled:bg-slate-300 disabled:cursor-not-allowed text-white font-semibold py-2 px-4 rounded-xl text-xs flex items-center gap-2 shadow transition cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                Thêm câu hỏi mới
              </button>
            </>
          ) : (
            <button
              onClick={() => {
                setEditBankMode(false);
                setBankName('');
                setBankDescription('');
                setShowBankModal(true);
              }}
              className="bg-blue-600 hover:bg-blue-750 text-white font-semibold py-2 px-4 rounded-xl text-xs flex items-center gap-2 shadow transition cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              Tạo mới Ngân hàng câu hỏi
            </button>
          )}
        </div>
      </div>

      {questionsViewTab === 'cauhoi' ? (
        <div className="grid grid-cols-1 md:grid-cols-12 gap-5">
          
          {/* Left column: Exam / Bank Selection filter */}
          <div className="md:col-span-4 bg-white p-4 rounded-xl border border-slate-100 shadow-sm space-y-4">
            
            {/* Lọc theo Nguồn */}
            <div className="space-y-2">
              <label className="block text-[11px] font-bold text-slate-400 uppercase tracking-widest">
                Phương thức lọc câu hỏi
              </label>
              
              <div className="flex bg-slate-100 p-1 rounded-lg">
                <button
                  type="button"
                  onClick={() => {
                    setFilterMode('bank');
                    setShowForm(false);
                  }}
                  className={`flex-1 py-1 text-[11px] font-bold rounded-md transition ${
                    filterMode === 'bank'
                      ? 'bg-white text-blue-700 shadow-xs'
                      : 'text-slate-500 hover:text-slate-800'
                  }`}
                >
                  Theo Ngân hàng
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setFilterMode('exam');
                    setShowForm(false);
                  }}
                  className={`flex-1 py-1 text-[11px] font-bold rounded-md transition ${
                    filterMode === 'exam'
                      ? 'bg-white text-blue-700 shadow-xs'
                      : 'text-slate-500 hover:text-slate-800'
                  }`}
                >
                  Theo Kỳ thi
                </button>
              </div>
            </div>

            {/* Selector tương ứng */}
            {filterMode === 'bank' ? (
              <div className="space-y-1">
                <label className="block text-[10px] font-semibold text-slate-500 uppercase tracking-wider">
                  Chọn Ngân hàng đề
                </label>
                <select
                  value={selectedBankId}
                  onChange={(e) => {
                    setSelectedBankId(e.target.value);
                    setShowForm(false);
                  }}
                  className="w-full p-2 border border-slate-200 bg-white rounded-lg text-xs font-semibold text-slate-700 focus:ring-2 focus:ring-blue-500/20"
                >
                  {banks.map(b => (
                    <option key={b.id} value={b.id}>{b.name}</option>
                  ))}
                </select>
                
                {activeBank && (
                  <div className="bg-slate-50 p-4 rounded-lg border border-slate-200/50 space-y-2 text-xs mt-3">
                    <h4 className="font-bold text-slate-700">Thông tin Ngân hàng đề:</h4>
                    <p className="text-slate-600 font-medium leading-relaxed">{activeBank.description || 'Không có mô tả.'}</p>
                    <div className="pt-2 border-t border-slate-200/60 text-[10px] text-slate-500 flex justify-between">
                      <span>Mã: <code className="font-mono font-bold text-slate-700">{activeBank.id}</code></span>
                      <span>Số câu: <strong className="font-mono text-blue-600">{filteredQuestionsList.length} câu</strong></span>
                    </div>
                  </div>
                )}
              </div>
            ) : (
              <div className="space-y-1">
                <label className="block text-[10px] font-semibold text-slate-500 uppercase tracking-wider">
                  Chọn Kỳ thi mục tiêu
                </label>
                <select
                  value={selectedExamId}
                  onChange={(e) => {
                    setSelectedExamId(e.target.value);
                    setShowForm(false);
                  }}
                  className="w-full p-2 border border-slate-200 bg-white rounded-lg text-xs font-semibold text-slate-700 focus:ring-2 focus:ring-blue-500/20"
                >
                  {exams.map(e => (
                    <option key={e.id} value={e.id}>({e.id}) {e.title}</option>
                  ))}
                </select>

                {activeExam && (
                  <div className="bg-slate-50 p-4 rounded-lg border border-slate-200/50 space-y-2 text-xs mt-3">
                    <h4 className="font-bold text-slate-700">Thông tin cuộc thi được chọn:</h4>
                    <div className="space-y-1 text-slate-600 font-medium font-medium">
                      <p>Khung thời gian: <span className="font-mono font-bold text-slate-700">{activeExam.duration} phút</span></p>
                      <p>Số câu cố định: <span className="font-mono font-bold text-slate-700">{filteredQuestionsList.length} câu</span></p>
                      <p>Trạng thái đề: <span className="text-blue-600 font-bold">{activeExam.status}</span></p>
                      <p>Tổng thang điểm: <span className="font-bold text-emerald-600">{activeExam.totalPoints} điểm</span></p>
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Right column: Questions list & Form */}
          <div className="md:col-span-8 space-y-4">
            
            {showForm ? (
              <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-md space-y-4 animate-fade-in">
                <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                  <h3 className="font-display font-bold text-sm text-slate-800">
                    {editMode ? 'Chỉnh sửa câu hỏi trắc nghiệm' : 'Thêm mới câu hỏi trắc nghiệm'}
                  </h3>
                  <button 
                    onClick={() => setShowForm(false)}
                    className="text-slate-400 hover:text-slate-600 font-bold text-xs cursor-pointer"
                  >
                    ✕ Hủy bỏ
                  </button>
                </div>

                <form onSubmit={handleSubmit} className="space-y-4 text-xs text-slate-700">
                  
                  {/* Phân loại lưu trữ: Exam vs Bank */}
                  <div className="p-3 bg-slate-50 rounded-lg border border-slate-200 space-y-2">
                    <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider">
                      Phân loại lưu trữ câu hỏi (*)
                    </label>
                    <div className="grid grid-cols-2 gap-3">
                      <label className="flex items-center gap-2 p-1.5 bg-white rounded border border-slate-250 cursor-pointer">
                        <input
                          type="radio"
                          name="questionSourceType"
                          checked={questionSourceType === 'bank'}
                          onChange={() => setQuestionSourceType('bank')}
                          className="accent-blue-600"
                        />
                        <span className="font-bold text-slate-700">Cho Ngân hàng đề</span>
                      </label>
                      <label className="flex items-center gap-2 p-1.5 bg-white rounded border border-slate-250 cursor-pointer">
                        <input
                          type="radio"
                          name="questionSourceType"
                          checked={questionSourceType === 'exam'}
                          onChange={() => setQuestionSourceType('exam')}
                          className="accent-blue-600"
                        />
                        <span className="font-bold text-slate-700">Cho Cuộc thi trực tiếp</span>
                      </label>
                    </div>

                    {questionSourceType === 'bank' ? (
                      <div className="pt-2">
                        <label className="block text-[9px] font-bold text-slate-500 uppercase">Đối tượng ngân hàng</label>
                        <select
                          value={targetBankId}
                          onChange={(e) => setTargetBankId(e.target.value)}
                          className="w-full mt-1 p-1 bg-white border border-slate-350 rounded text-xs"
                        >
                          {banks.map(b => (
                            <option key={b.id} value={b.id}>{b.name}</option>
                          ))}
                        </select>
                      </div>
                    ) : (
                      <div className="pt-2">
                        <label className="block text-[9px] font-bold text-slate-500 uppercase">Đối tượng cuộc thi</label>
                        <select
                          value={targetExamId}
                          onChange={(e) => setTargetExamId(e.target.value)}
                          className="w-full mt-1 p-1 bg-white border border-slate-350 rounded text-xs"
                        >
                          {exams.map(e => (
                            <option key={e.id} value={e.id}>({e.id}) {e.title}</option>
                          ))}
                        </select>
                      </div>
                    )}
                  </div>

                  <div>
                    <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1.5">
                      Nội dung câu hỏi *
                    </label>
                    <textarea
                      required
                      rows={3}
                      value={content}
                      onChange={(e) => setContent(e.target.value)}
                      placeholder="Mời nhập nội dung câu hỏi..."
                      className="w-full px-3 py-2 border border-slate-200 rounded-lg text-xs focus:outline-none focus:ring-2 focus:ring-blue-500/20"
                    />
                  </div>

                  <div className="space-y-2.5">
                    <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider">
                      Các phương án tương ứng và đáp án Đúng (*)
                    </label>

                    {options.map((opt, id) => (
                      <div key={id} className="flex items-center gap-3">
                        <label className="flex items-center gap-1.5 cursor-pointer flex-shrink-0">
                          <input
                            type="radio"
                            name="correct_option"
                            checked={correctOptionIndex === id}
                            onChange={() => setCorrectOptionIndex(id)}
                            className="h-4 w-4 text-blue-600 focus:ring-blue-500"
                          />
                          <span className="font-bold text-slate-600 bg-slate-100 px-2 py-0.5 rounded text-[11px] font-mono">
                            {String.fromCharCode(65 + id)}
                          </span>
                        </label>
                        <input
                          type="text"
                          required
                          value={opt}
                          onChange={(e) => handleOptionChange(id, e.target.value)}
                          placeholder={`Nội dung đáp án phương án ${String.fromCharCode(65 + id)}`}
                          className="flex-1 px-3 py-1 border border-slate-200 rounded-lg text-xs focus:ring-2 focus:ring-blue-500/20 focus:outline-none"
                        />
                        {correctOptionIndex === id && (
                          <span className="text-emerald-600 font-bold flex items-center gap-1 bg-emerald-50 px-2 py-1 rounded border border-emerald-200">
                            <Check className="w-3.5 h-3.5" /> Đúng
                          </span>
                        )}
                      </div>
                    ))}
                  </div>

                  <div className="grid grid-cols-2 gap-4 pt-2 border-t border-slate-100">
                    <div>
                      <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1">
                        Trọng số điểm của câu
                      </label>
                      <input
                        type="number"
                        step="0.1"
                        min="0"
                        value={points}
                        onChange={(e) => setPoints(Number(e.target.value))}
                        className="w-full px-3 py-1.5 border border-slate-200 rounded-lg text-xs font-mono font-bold"
                      />
                      <span className="text-[9px] text-slate-400 mt-1 block">
                        Áp dụng điểm số cố định này khi rút thi. Giá trị mặc định: {points}đ
                      </span>
                    </div>

                    <div className="flex items-end justify-end">
                      <button
                        type="submit"
                        className="bg-emerald-600 hover:bg-emerald-700 text-white font-semibold py-2 px-5 rounded-lg flex items-center gap-1.5 shadow transition cursor-pointer"
                      >
                        <Save className="w-4 h-4" />
                        Lưu lại câu hỏi
                      </button>
                    </div>
                  </div>
                </form>
              </div>
            ) : null}

            {/* Questions List Board */}
            <div className="bg-white rounded-xl border border-slate-100 shadow-sm overflow-hidden animate-fade-in">
              <div className="p-4 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-slate-50/40">
                <div className="space-y-0.5">
                  <h3 className="font-display font-semibold text-xs uppercase tracking-wider text-slate-500">
                    {filterMode === 'bank' 
                      ? `Bộ câu hỏi Ngân hàng: "${banks.find(b => b.id === selectedBankId)?.name || 'Trống'}"`
                      : `Bộ câu hỏi Kỳ thi: "${exams.find(e => e.id === selectedExamId)?.title || 'Trống'}"`}
                  </h3>
                  <p className="text-[10px] text-slate-400 font-medium">
                    Tổng tìm thấy: <strong className="text-blue-600 font-bold">{searchedQuestions.length} câu hỏi</strong> phù hợp với bộ lọc
                  </p>
                </div>
                
                <div className="relative max-w-xs w-full">
                  <span className="absolute inset-y-0 left-0 flex items-center pl-2.5 text-slate-400">
                    <Search className="h-3.5 w-3.5" />
                  </span>
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Tìm từ khóa câu hỏi..."
                    className="w-full pl-8 pr-2.5 py-1 border border-slate-200 rounded-lg text-xs bg-white focus:outline-none"
                  />
                </div>
              </div>

              <div className="divide-y divide-slate-150 p-4 space-y-4">
                {searchedQuestions.length === 0 ? (
                  <div className="py-12 text-center text-slate-400 text-xs space-y-2">
                    <HelpCircle className="w-8 h-8 mx-auto text-slate-300 stroke-1.5" />
                    <p>Không tìm thấy câu hỏi nào thỏa mãn bộ lọc hiện thời.</p>
                    <button
                      onClick={handleOpenAdd}
                      className="text-xs text-blue-600 hover:text-blue-800 font-bold underline"
                    >
                      Bấm vào đây để bổ sung câu hỏi mới ngay
                    </button>
                  </div>
                ) : (
                  searchedQuestions.map((q, qIndex) => {
                    // Find parent meta info
                    const bankParent = banks.find(b => b.id === q.bankId);
                    const examParent = exams.find(e => e.id === q.examId);
                    
                    return (
                      <div key={q.id} className="pt-4 first:pt-0 space-y-2 group">
                        <div className="flex items-start justify-between gap-3">
                          <div className="flex items-start gap-2 max-w-[85%]">
                            <span className="bg-blue-50 text-blue-700 font-bold border border-blue-100 px-2 py-0.5 rounded text-[10px] font-mono mt-0.5">
                              #{qIndex + 1}
                            </span>
                            <div className="space-y-1">
                              <p className="font-semibold text-slate-800 text-xs leading-relaxed">
                                {q.content}
                              </p>
                              
                              {/* Metadata Badge */}
                              <div className="flex flex-wrap items-center gap-2">
                                {bankParent ? (
                                  <span className="inline-flex items-center gap-1 text-[9px] text-blue-700 bg-blue-50/60 border border-blue-100 px-1.5 py-0.2 rounded font-medium">
                                    <FolderOpen className="w-2.5 h-2.5" />
                                    <span>Thuộc Ngân hàng: </span>
                                    <strong className="text-blue-800 font-bold">{bankParent.name}</strong>
                                  </span>
                                ) : examParent ? (
                                  <span className="inline-flex items-center gap-1 text-[9px] text-slate-600 bg-slate-50 border border-slate-150 px-1.5 py-0.2 rounded font-medium">
                                    <BookOpen className="w-2.5 h-2.5" />
                                    <span>Dùng cứng Kỳ thi: </span>
                                    <strong className="text-slate-700 font-bold">{examParent.title}</strong>
                                  </span>
                                ) : (
                                  <span className="text-[9px] text-red-600 bg-red-50/50 px-1 py-0.2 rounded">Tự do (Không chỉ định nhóm)</span>
                                )}
                                
                                <span className="text-slate-300">|</span>
                                <span className="text-[9px] font-mono text-slate-400 font-bold bg-slate-50 p-0.5 px-1 rounded border border-slate-100">Điểm: {q.points ?? 2}đ</span>
                              </div>
                            </div>
                          </div>

                          <div className="flex items-center gap-1 flex-shrink-0 opacity-80 group-hover:opacity-100">
                            <button
                              onClick={() => handleOpenEdit(q)}
                              className="p-1 text-blue-600 hover:bg-blue-50 rounded transition"
                              title="Chỉnh sửa câu hỏi"
                            >
                              <Edit2 className="w-3.5 h-3.5" />
                            </button>
                            <button
                              onClick={() => {
                                if (q.bankId) {
                                  const usageExams = exams.filter(ex => ex.questionSource === 'bank' && ex.bankId === q.bankId);
                                  const bankQuestionsCount = questions.filter(que => que.bankId === q.bankId).length;
                                  const brokenExam = usageExams.find(ex => (ex.randomQuestionCount || 10) >= bankQuestionsCount);
                                  if (brokenExam) {
                                    alert(`Không thể xóa câu hỏi này! Cuộc thi "${brokenExam.title}" đang sử dụng ngân hàng đề này và yêu cầu tối thiểu ${brokenExam.randomQuestionCount} câu hỏi ngẫu nhiên (hiện tại ngân hàng đề chỉ có đúng ${bankQuestionsCount} câu). Việc xóa câu hỏi sẽ làm thiếu hụt số lượng câu hỏi cần thiết cho cuộc thi.`);
                                    return;
                                  }
                                }
                                if (confirm("Bạn có chắc chắn muốn xóa câu hỏi này? Thao tác không thể hoàn tác.")) {
                                  onDeleteQuestion(q.id);
                                }
                              }}
                              className="p-1 text-red-600 hover:bg-red-50 rounded transition"
                              title="Xóa câu hỏi"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>

                        {/* Choices visual list */}
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pl-9">
                          {q.options.map((opt, idx) => {
                            const isCorrect = idx === q.correctOptionIndex;
                            return (
                              <div 
                                key={idx} 
                                className={`p-2 rounded-lg border text-[11px] leading-relaxed transition-all ${
                                  isCorrect 
                                    ? 'bg-emerald-50/70 border-emerald-300 text-emerald-800 font-semibold shadow-xs' 
                                    : 'bg-slate-50/50 border-slate-100 text-slate-600'
                                }`}
                              >
                                <span className="font-bold mr-1.5 font-mono text-slate-400">{String.fromCharCode(65 + idx)}.</span>
                                {opt}
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            </div>

          </div>

        </div>
      ) : (
        /* Questions Bank List Management Area */
        <div className="space-y-4 animate-fade-in">
          <div className="p-4 bg-sky-50 text-sky-800 rounded-xl border border-sky-100 text-xs flex items-start gap-3">
            <HelpCircle className="w-5 h-5 text-sky-600 flex-shrink-0 mt-0.5" />
            <div className="space-y-1 leading-relaxed">
              <p className="font-bold">Giới thiệu về cơ chế chọn đề ngẫu nhiên:</p>
              <p>Ngân hàng câu hỏi hoạt động độc lập với từng cuộc thi của Hội Sinh viên. Ban tổ chức có thể chủ động nhập và quản lý nhiều câu hỏi, phân chia theo chủ đề, nội dung hoặc vòng thi vào từng ngân hàng đề. Khi thiết lập cuộc thi, người quản lý chỉ cần chọn nguồn câu hỏi và số lượng câu cần sử dụng. Hệ thống sẽ tự động chọn ngẫu nhiên và xáo trộn thứ tự câu hỏi cho mỗi lượt làm bài của từng sinh viên, đảm bảo tính công bằng, minh bạch và khách quan.</p>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {banks.map((bank) => {
              const bankQuestionsCount = questions.filter(q => q.bankId === bank.id).length;
              const usageExams = exams.filter(ex => ex.questionSource === 'bank' && ex.bankId === bank.id);

              return (
                <div key={bank.id} className="bg-white rounded-xl border border-slate-200/60 p-5 shadow-sm space-y-4 hover:shadow transition">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <div className="p-2.5 bg-blue-50 rounded-xl text-blue-600 border border-blue-100">
                        <FolderOpen className="w-5 h-5" />
                      </div>
                      <div>
                        <h4 className="font-display font-black text-slate-800 text-sm leading-snug">
                          {bank.name}
                        </h4>
                        <span className="text-[10px] text-slate-400 font-mono">ID: {bank.id}</span>
                      </div>
                    </div>

                    <div className="flex items-center gap-1.5">
                      <button
                        onClick={() => {
                          setEditBankMode(true);
                          setEditingBankId(bank.id);
                          setBankName(bank.name);
                          setBankDescription(bank.description || '');
                          setShowBankModal(true);
                        }}
                        className="p-1 px-2 text-blue-600 stroke-2 hover:bg-blue-50 rounded text-[11px] font-semibold transition"
                      >
                        Sửa
                      </button>
                      
                      {confirmingDeleteBankId === bank.id ? (
                        <div className="flex items-center gap-1 bg-red-50 border border-red-200 p-1 rounded animate-fade-in">
                          <span className="text-[9px] font-extrabold text-red-800 uppercase px-1.5 animate-pulse">Xóa?</span>
                          <button
                            onClick={() => {
                              if (usageExams.length > 0) {
                                alert(`Không thể xóa ngân hàng câu hỏi này! Ngân hàng đang được liên kết và sử dụng trực tiếp bởi cuộc thi: ${usageExams.map(ex => `"${ex.title}"`).join(', ')}. Hãy gỡ liên kết hoặc xóa cuộc thi đó trước để tránh rớt liên kết cuộc thi.`);
                                setConfirmingDeleteBankId(null);
                                return;
                              }
                              onDeleteBank(bank.id);
                              setConfirmingDeleteBankId(null);
                            }}
                            className="px-1.5 py-0.5 bg-red-600 text-white rounded text-[9px] font-black uppercase hover:bg-red-700 active:scale-95 transition"
                          >
                            Có
                          </button>
                          <button
                            onClick={() => setConfirmingDeleteBankId(null)}
                            className="px-1.5 py-0.5 bg-slate-200 text-slate-700 rounded text-[9px] font-black uppercase hover:bg-slate-300 active:scale-95 transition"
                          >
                            Không
                          </button>
                        </div>
                      ) : (
                        <button
                          onClick={() => {
                            setConfirmingDeleteBankId(bank.id);
                          }}
                          className="p-1 px-2 text-red-600 stroke-2 hover:bg-red-50 rounded text-[11px] font-semibold transition"
                        >
                          Xóa
                        </button>
                      )}
                    </div>
                  </div>

                  <p className="text-xs text-slate-500 leading-normal line-clamp-2">
                    {bank.description || 'Không có mô tả chi tiết cho ngân hàng này.'}
                  </p>

                  <div className="pt-3 border-t border-slate-100/60 flex flex-wrap items-center justify-between gap-2 text-xs">
                    <span className="text-slate-600 font-medium">
                      Sức chứa: <strong className="text-blue-600 font-mono font-bold">{bankQuestionsCount} câu hỏi</strong>
                    </span>

                    <button
                      onClick={() => {
                        setSelectedBankId(bank.id);
                        setFilterMode('bank');
                        setQuestionsViewTab('cauhoi');
                      }}
                      className="text-xs font-bold text-blue-700 hover:underline flex items-center gap-1"
                    >
                      Chi tiết câu hỏi ➜
                    </button>
                  </div>

                  {usageExams.length > 0 && (
                    <div className="p-2.5 bg-amber-50/55 rounded-lg border border-amber-100 text-[10px] space-y-1">
                      <p className="font-bold text-amber-800">Kỳ thi đang sử dụng ngân hàng này:</p>
                      <ul className="list-disc pl-4 space-y-0.5 text-amber-700 font-medium">
                        {usageExams.map(ex => (
                          <li key={ex.id}>({ex.id}) {ex.title} - Rút {ex.randomQuestionCount} câu</li>
                        ))}
                      </ul>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* custom popup dialog for Question Bank editing/creating */}
      {showBankModal && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 z-50 animate-fade-in">
          <div className="bg-white rounded-xl shadow-xl w-full max-w-md border border-slate-100 overflow-hidden text-xs">
            <div className="bg-[#0d3b66] p-4 text-white flex items-center justify-between">
              <h3 className="font-display font-semibold text-xs uppercase tracking-wide">
                {editBankMode ? 'Cập nhật Ngân hàng câu hỏi' : 'Tạo mới Ngân hàng câu hỏi'}
              </h3>
              <button 
                onClick={() => setShowBankModal(false)}
                className="text-white/60 hover:text-white font-bold"
              >
                ✕
              </button>
            </div>

            <form 
              onSubmit={(e) => {
                e.preventDefault();
                if (!bankName.trim()) {
                  alert("Vui lòng nhập tên Ngân hàng câu hỏi!");
                  return;
                }
                if (editBankMode) {
                  const updatedBanksList = banks.map(b => 
                    b.id === editingBankId 
                      ? { ...b, name: bankName.trim(), description: bankDescription.trim() } 
                      : b
                  );
                  onUpdateBanks(updatedBanksList);
                } else {
                  const generatedId = `BANK_${Date.now()}`;
                  onUpdateBanks([
                    ...banks,
                    {
                      id: generatedId,
                      name: bankName.trim(),
                      description: bankDescription.trim(),
                      createdAt: new Date().toISOString()
                    }
                  ]);
                }
                setShowBankModal(false);
              }} 
              className="p-5 space-y-4 text-slate-700"
            >
              <div>
                <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1">
                  Tên Ngân hàng câu hỏi *
                </label>
                <input
                  type="text"
                  required
                  value={bankName}
                  onChange={(e) => setBankName(e.target.value)}
                  placeholder="Ví dụ: Ngân hàng câu hỏi Triết học Mác-Lênin"
                  className="w-full px-3 py-2 border border-slate-200 rounded-lg text-xs font-semibold focus:outline-none focus:ring-1 focus:ring-blue-500"
                />
              </div>

              <div>
                <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1">
                  Mô tả chi tiết / Ghi chú
                </label>
                <textarea
                  rows={3}
                  value={bankDescription}
                  onChange={(e) => setBankDescription(e.target.value)}
                  placeholder="Ví dụ: Dùng làm đề trắc nghiệm xáo trộn các kỳ thi giữa kỳ"
                  className="w-full px-3 py-2 border border-slate-200 rounded-lg text-xs focus:outline-none focus:ring-1 focus:ring-blue-500"
                />
              </div>

              <div className="pt-3 border-t border-slate-100 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowBankModal(false)}
                  className="px-3 py-1.5 border border-slate-200 text-slate-600 rounded-lg hover:bg-slate-50 transition"
                >
                  Hủy bỏ
                </button>
                <button
                  type="submit"
                  className="px-4 py-1.5 bg-blue-600 hover:bg-blue-700 text-white font-semibold rounded-lg shadow-sm transition"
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
