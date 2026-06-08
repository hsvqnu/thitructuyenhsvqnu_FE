import React, { useState } from 'react';
import { Student } from '../types';
import { MAJORS, FACULTY_ASSOCIATIONS, BRANCHES_BY_FACULTY } from '../data';
import * as XLSX from 'xlsx';
import { Plus, Search, Filter, Edit, Trash2, ShieldAlert, CheckCircle, Smartphone, Mail, Calendar, MoreVertical, Key } from 'lucide-react';
import { formatDateToDDMMYY, getAvailableCohorts, CLASS_GROUPS, getLocalCurrentDateTimeShortString } from '../utils';

interface AdminStudentsProps {
  students: Student[];
  onAddStudent: (st: Student) => void;
  onUpdateStudent: (updated: Student) => void;
  onDeleteStudent: (username: string) => void;
}

export default function AdminStudents({ 
  students, 
  onAddStudent, 
  onUpdateStudent, 
  onDeleteStudent
}: AdminStudentsProps) {
  const [search, setSearch] = useState('');
  const [selectedMajor, setSelectedMajor] = useState('Tất cả');
  const [selectedActive, setSelectedActive] = useState('Tất cả');
  const [activeDropdown, setActiveDropdown] = useState<string | null>(null);

  // Form State
  const [showModal, setShowModal] = useState(false);
  const [editMode, setEditMode] = useState(false);
  
  const [username, setUsername] = useState('');
  const [fullName, setFullName] = useState('');
  const [major, setMajor] = useState(MAJORS[0]);
  const [dob, setDob] = useState('01/01/2002');
  const [gender, setGender] = useState('Nam');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('123'); // Default simple password
  const [facultyAssociation, setFacultyAssociation] = useState('');
  const [classBranch, setClassBranch] = useState('');
  const [cohort, setCohort] = useState('');
  const [classGroup, setClassGroup] = useState('');
  const [isActive, setIsActive] = useState(true);

  const excelInputRef = React.useRef<HTMLInputElement>(null);

  const handleImportExcel = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (evt) => {
      try {
        const bstr = evt.target?.result;
        const workbook = XLSX.read(bstr, { type: 'binary' });
        const sheetName = workbook.SheetNames[0];
        const worksheet = workbook.Sheets[sheetName];
        
        // Raw array reading
        const rawData = XLSX.utils.sheet_to_json<any[]>(worksheet, { header: 1 });
        if (rawData.length <= 1) {
          alert("Không tìm thấy dữ liệu hoặc tệp tin trống!");
          return;
        }

        // Clean white-space and filter out empty arrays
        const cleanData = rawData.map(row => {
          if (!row) return [];
          return row.map((cell: any) => cell !== undefined && cell !== null ? String(cell).trim() : "");
        }).filter(row => row.some(cell => cell !== ""));

        if (cleanData.length <= 1) {
          alert("Không tìm thấy dữ liệu sinh viên trong tệp tin.");
          return;
        }

        const headers = cleanData[0].map((h: string) => h.toLowerCase());
        const rows = cleanData.slice(1);

        // Find matches indices
        const getIndex = (matches: string[]) => {
          return headers.findIndex(h => matches.some(m => h.includes(m)));
        };

        const usernameIdx = getIndex(["mã sinh viên", "mssv", "username", "tên đăng nhập", "mã số"]);
        const fullNameIdx = getIndex(["họ và tên", "họ tên", "full name", "thí sinh", "tên"]);
        const dobIdx = getIndex(["ngày sinh", "birth", "dob"]);
        const genderIdx = getIndex(["giới tính", "gender"]);
        const phoneIdx = getIndex(["số điện thoại", "sdt", "phone", "điện thoại"]);
        const emailIdx = getIndex(["gmail", "email", "thư điện tử"]);
        const facultyIdx = getIndex(["liên chi hội", "khoa", "faculty"]);
        const branchIdx = getIndex(["chi hội", "lớp/chi hội", "lớp chi hội", "ngành học", "ngành"]);
        const cohortIdx = getIndex(["khóa học", "khóa", "cohort"]);
        const classGroupIdx = getIndex(["lớp học", "lớp", "class"]);
        const passwordIdx = getIndex(["mật khẩu", "password", "mật khâu"]);
        const activeIdx = getIndex(["trạng thái", "hoạt động", "active"]);

        if (usernameIdx === -1 || fullNameIdx === -1) {
          alert("Hệ thống không tìm thấy cột 'Mã sinh viên' và 'Họ và tên'. Vui lòng kiểm tra lại cấu trúc Excel mẫu.");
          return;
        }

        let addedCount = 0;
        let updatedCount = 0;

        rows.forEach(row => {
          if (row.length === 0) return;
          const rawUsername = row[usernameIdx] ? String(row[usernameIdx]).trim() : "";
          const rawFullName = row[fullNameIdx] ? String(row[fullNameIdx]).trim() : "";
          
          if (!rawUsername || !rawFullName) return; // Skip empty accounts row

          // Map Default password
          const rawPassword = passwordIdx !== -1 && row[passwordIdx] ? String(row[passwordIdx]).trim() : "123";

          // Map DOB
          let birthYYYYMMDD = "2002-01-01";
          if (dobIdx !== -1 && row[dobIdx]) {
            const rawDob = String(row[dobIdx]).trim();
            const slashRegex = /^(\d{1,2})\/(\d{1,2})\/(\d{4})$/;
            const dashRegex = /^(\d{4})-(\d{1,2})-(\d{1,2})/;
            
            if (slashRegex.test(rawDob)) {
              const pts = rawDob.split('/');
              birthYYYYMMDD = `${pts[2]}-${pts[1].padStart(2, '0')}-${pts[0].padStart(2, '0')}`;
            } else if (dashRegex.test(rawDob)) {
              birthYYYYMMDD = rawDob.substring(0, 10);
            } else {
              const numericVal = Number(rawDob);
              if (!isNaN(numericVal) && numericVal > 10000) {
                const jsDate = new Date((numericVal - 25569) * 86400 * 1000);
                const y = jsDate.getFullYear();
                const m = String(jsDate.getMonth() + 1).padStart(2, '0');
                const d = String(jsDate.getDate()).padStart(2, '0');
                birthYYYYMMDD = `${y}-${m}-${d}`;
              }
            }
          }

          // Map Gender
          let rawGender = "Nam";
          if (genderIdx !== -1 && row[genderIdx]) {
            const g = String(row[genderIdx]).trim().toLowerCase();
            if (g.startsWith("nữ") || g === "nu" || g === "female") {
              rawGender = "Nữ";
            }
          }

          // Map Phone
          const rawPhone = phoneIdx !== -1 && row[phoneIdx] ? String(row[phoneIdx]).trim() : "0123456789";

          // Map Email
          const rawEmail = emailIdx !== -1 && row[emailIdx] ? String(row[emailIdx]).trim() : `${rawUsername}@qnu.edu.vn`;

          // Map Faculty/Department Association
          let rawFaculty = facultyIdx !== -1 && row[facultyIdx] ? String(row[facultyIdx]).trim() : "";
          if (rawFaculty) {
            // Find closest match inside predefined list to avoid typo-errors
            const closest = FACULTY_ASSOCIATIONS.find(fac => 
              fac.toLowerCase().includes(rawFaculty.toLowerCase()) || 
              rawFaculty.toLowerCase().includes(fac.toLowerCase())
            );
            if (closest) {
              rawFaculty = closest;
            }
          } else {
            rawFaculty = FACULTY_ASSOCIATIONS[0] || "";
          }

          // Parse Class/Branch & Cohort
          let rawBranch = branchIdx !== -1 && row[branchIdx] ? String(row[branchIdx]).trim() : "";
          let rawCohort = cohortIdx !== -1 && row[cohortIdx] ? String(row[cohortIdx]).trim() : "";

          if (rawBranch && !rawCohort) {
            const kMatch = rawBranch.match(/k\d+/i);
            if (kMatch) {
              rawCohort = kMatch[0].toUpperCase();
              rawBranch = rawBranch.replace(kMatch[0], '').trim();
            }
          }
          if (!rawCohort) {
            rawCohort = "K46";
          }

          const rawClassGroup = classGroupIdx !== -1 && row[classGroupIdx] ? String(row[classGroupIdx]).trim() : "A";

          // Map Status
          let rawIsActive = true;
          if (activeIdx !== -1 && row[activeIdx]) {
            const act = String(row[activeIdx]).trim().toLowerCase();
            if (act === "bị khóa" || act === "hoạt động bế" || act === "0" || act === "false" || act === "khóa") {
              rawIsActive = false;
            }
          }

          const existingStudent = students.find(s => s.username === rawUsername);

          // Find candidate major corresponding to class check
          const studentPayload: Student = {
            username: rawUsername,
            fullName: rawFullName,
            major: MAJORS[0],
            dob: birthYYYYMMDD,
            gender: rawGender,
            phone: rawPhone,
            email: rawEmail,
            password: rawPassword,
            facultyAssociation: rawFaculty,
            classBranch: rawBranch,
            cohort: rawCohort,
            classGroup: rawClassGroup,
            isActive: rawIsActive,
            createdAt: existingStudent?.createdAt ?? new Date().toISOString().substring(0, 10)
          };

          if (existingStudent) {
            onUpdateStudent(studentPayload);
            updatedCount++;
          } else {
            onAddStudent(studentPayload);
            addedCount++;
          }
        });

        alert(`Nhập tài khoản từ file Excel thành công!\n- Thêm mới: ${addedCount} sinh viên\n- Cập nhật thông tin: ${updatedCount} sinh viên`);
        if (excelInputRef.current) {
          excelInputRef.current.value = "";
        }
      } catch (err) {
        console.error("Lỗi đọc Excel sinh viên: ", err);
        alert("Lỗi nhập dữ liệu từ Excel! Hãy chắc chắn tệp tin Excel của bạn đúng định dạng.");
      }
    };
    reader.readAsBinaryString(file);
  };

  const handleOpenAdd = () => {
    setEditMode(false);
    setUsername('');
    setFullName('');
    setMajor(MAJORS[0]);
    setDob('01/01/2002');
    setGender('Nam');
    setPhone('');
    setEmail('');
    setPassword('123');
    setFacultyAssociation('');
    setClassBranch('');
    setCohort('');
    setClassGroup('');
    setIsActive(true);
    setShowModal(true);
  };

  const handleOpenEdit = (student: Student) => {
    setEditMode(true);
    setUsername(student.username);
    setFullName(student.fullName);
    setMajor(student.major);
    setDob(formatDateToDDMMYY(student.dob));
    setGender(student.gender);
    setPhone(student.phone);
    setEmail(student.email);
    setPassword(student.password ?? '123');
    setFacultyAssociation(student.facultyAssociation ?? '');
    setClassBranch(student.classBranch ?? '');
    setCohort(student.cohort ?? '');
    setClassGroup(student.classGroup ?? '');
    setIsActive(student.isActive);
    setShowModal(true);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!username || !fullName || !phone || !email || !facultyAssociation || !classBranch || !cohort) {
      alert("Vui lòng điền đầy đủ các thông tin bắt buộc (*).");
      return;
    }

    const dobRegex = /^(\d{2})\/(\d{2})\/(\d{4})$/;
    if (!dobRegex.test(dob.trim())) {
      alert("Ngày sinh không hợp lệ! Vui lòng nhập đúng định dạng ngày sinh dd/mm/yyyy (Ví dụ: 15/10/2002).");
      return;
    }

    // Parse dob from dd/mm/yyyy to standard YYYY-MM-DD
    const dobParts = dob.trim().split('/');
    const dobYYYYMMDD = `${dobParts[2]}-${dobParts[1]}-${dobParts[0]}`;

    const existing = students.find(s => s.username === username);

    if (editMode) {
      const updatedStudent: Student = {
        username,
        fullName,
        major,
        dob: dobYYYYMMDD,
        gender,
        phone,
        email,
        password,
        facultyAssociation,
        classBranch,
        cohort,
        classGroup,
        isActive,
        createdAt: existing?.createdAt ?? getLocalCurrentDateTimeShortString()
      };
      onUpdateStudent(updatedStudent);
    } else {
      if (students.some(s => s.username === username)) {
         alert("Mã sinh viên này đã tồn tại trong hệ thống!");
        return;
      }
      const newStudent: Student = {
        username,
        fullName,
        major,
        dob: dobYYYYMMDD,
        gender,
        phone,
        email,
        password,
        facultyAssociation,
        classBranch,
        cohort,
        classGroup,
        isActive,
        createdAt: getLocalCurrentDateTimeShortString()
      };
      onAddStudent(newStudent);
    }
    setShowModal(false);
  };

  // Filter students
  const filteredStudents = students.filter(st => {
    const matchesSearch = 
      st.username.toLowerCase().includes(search.toLowerCase()) || 
      st.fullName.toLowerCase().includes(search.toLowerCase()) ||
      st.email.toLowerCase().includes(search.toLowerCase());
    
    const matchesMajor = selectedMajor === 'Tất cả' || st.facultyAssociation === selectedMajor;
    const matchesActive = 
      selectedActive === 'Tất cả' || 
      (selectedActive === 'Kích hoạt' && st.isActive) ||
      (selectedActive === 'Bị khóa' && !st.isActive);

    return matchesSearch && matchesMajor && matchesActive;
  });

  const exportToExcel = () => {
    const headers = [
      "Mã sinh viên",
      "Họ và tên",
      "Ngày sinh",
      "Giới tính",
      "Số điện thoại",
      "Gmail",
      "Liên Chi hội",
      "Chi hội",
      "Khóa học",
      "Lớp",
      "Chuyên ngành",
      "Mật khẩu",
      "Trạng thái hoạt động"
    ];

    const rows = filteredStudents.map(st => [
      st.username, 
      st.fullName,
      formatDateToDDMMYY(st.dob),
      st.gender,
      st.phone, 
      st.email,
      st.facultyAssociation || "",
      st.classBranch || "",
      st.cohort || "",
      st.classGroup || "",
      st.major,
      st.password || "Abc@123",
      st.isActive ? "Đang hoạt động" : "Bị khóa"
    ]);

    const worksheet = XLSX.utils.aoa_to_sheet([headers, ...rows]);
    // Configure cell types to string for codes to ensure leading zeroes are kept
    rows.forEach((row, rIdx) => {
      const usernameAddress = XLSX.utils.encode_cell({ r: rIdx + 1, c: 0 }); // col A
      const phoneAddress = XLSX.utils.encode_cell({ r: rIdx + 1, c: 4 }); // col E
      
      if (worksheet[usernameAddress]) {
        worksheet[usernameAddress].t = 's';
      }
      if (worksheet[phoneAddress]) {
        worksheet[phoneAddress].t = 's';
      }
    });

    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, "Candidates");
    XLSX.writeFile(workbook, `QNU_DanhSach_ThiSinh_${new Date().toISOString().slice(0, 10)}.xlsx`);
  };

  const exportAccountsToExcel = () => {
    const headers = [
      "STT",
      "Họ và tên",
      "Chi hội",
      "Liên Chi hội",
      "Tên đăng nhập",
      "Mật khẩu",
      "Trạng thái"
    ];

    const rows = filteredStudents.map((st, idx) => {
      const clsCohort = [
        st.classBranch || "",
        st.cohort || ""
      ].filter(Boolean).join(" ");

      return [
        String(idx + 1),
        st.fullName,
        clsCohort,
        st.facultyAssociation || "",
        st.username, 
        st.password || "Abc@123",
        st.isActive ? "Hoạt động" : "Bị khóa"
      ];
    });

    const worksheet = XLSX.utils.aoa_to_sheet([headers, ...rows]);
    // Configure cell types to string for username to keep leading zeroes
    rows.forEach((row, rIdx) => {
      const usernameAddress = XLSX.utils.encode_cell({ r: rIdx + 1, c: 4 }); // col E
      if (worksheet[usernameAddress]) {
        worksheet[usernameAddress].t = 's';
      }
    });

    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, "Accounts");
    XLSX.writeFile(workbook, `QNU_DanhSach_TaiKhoan_${new Date().toISOString().slice(0, 10)}.xlsx`);
  };

  return (
    <div className="space-y-6">
      
      {/* Upper Panel */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h2 className="font-display font-extrabold text-xl text-slate-800 flex items-center gap-2.5">
            <span>Quản lý cơ sở dữ liệu sinh viên</span>
          </h2>
          <p className="text-xs text-slate-500 mt-1">
            Tra cứu, cập nhật thông tin và quản lý tài khoản của sinh viên QNU. Khi sinh viên hoàn tất tạo tài khoản hoặc nộp bài, dữ liệu lập tức hiển thị đồng bộ tại đây.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={exportToExcel}
            className="bg-emerald-650 hover:bg-emerald-700 text-white font-semibold py-2 px-3 rounded-xl text-xs flex items-center gap-1.5 shadow transition-all duration-150 active:scale-98"
          >
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2.5">
              <path strokeLinecap="round" strokeLinejoin="round" d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
            </svg>
            Excel Thí sinh
          </button>

           <button
            onClick={exportAccountsToExcel}
            className="bg-teal-650 hover:bg-teal-700 text-white font-semibold py-2 px-3 rounded-xl text-xs flex items-center gap-1.5 shadow transition-all duration-150 active:scale-98 cursor-pointer"
          >
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2.5">
              <path strokeLinecap="round" strokeLinejoin="round" d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
            </svg>
            Excel Tài khoản
          </button>

          <input
            type="file"
            ref={excelInputRef}
            onChange={handleImportExcel}
            accept=".xlsx, .xls, .csv"
            className="hidden"
          />

          <button
            onClick={() => excelInputRef.current?.click()}
            className="bg-amber-600 hover:bg-amber-700 text-white font-semibold py-2 px-3 rounded-xl text-xs flex items-center gap-1.5 shadow transition-all duration-150 active:scale-98 cursor-pointer"
            title="Nhập tài khoản sinh viên hàng loạt từ tệp tin Excel"
          >
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2.5">
              <path strokeLinecap="round" strokeLinejoin="round" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-8l-4-4m0 0L8 8m4-4v12" />
            </svg>
            Nhập Excel tài khoản
          </button>

          <button
            onClick={handleOpenAdd}
            className="bg-blue-600 hover:bg-blue-700 text-white font-semibold py-2 px-4 rounded-xl text-xs flex items-center gap-2 shadow transition"
          >
            <Plus className="w-4 h-4" />
            Thêm sinh viên mới
          </button>
        </div>
      </div>

      {/* Filter and search parameters */}
      <div className="bg-white p-4 rounded-xl border border-slate-100 shadow-sm grid grid-cols-1 md:grid-cols-12 gap-3 items-center">
        
        {/* Search */}
        <div className="md:col-span-5 relative">
          <span className="absolute inset-y-0 left-0 flex items-center pl-3 text-slate-400">
            <Search className="h-4 w-4" />
          </span>
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Tìm theo mã sinh viên, họ tên hoặc gmail..."
            className="w-full pl-9 pr-3 py-1.5 border border-slate-200 rounded-lg text-xs bg-slate-50/50 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 bg-white"
          />
        </div>

        {/* Filter by major to faculty association */}
        <div className="md:col-span-4 flex items-center gap-2">
          <span className="text-slate-400 text-xs hidden lg:inline flex-shrink-0">Liên Chi hội:</span>
          <select
            value={selectedMajor}
            onChange={(e) => setSelectedMajor(e.target.value)}
            className="w-full px-2 py-1.5 border border-slate-200 bg-white rounded-lg text-xs text-slate-600 focus:outline-none font-semibold"
          >
            <option value="Tất cả">Tất cả Liên Chi hội</option>
            {FACULTY_ASSOCIATIONS.map(f => (
              <option key={f} value={f}>{f}</option>
            ))}
          </select>
        </div>

        {/* Filter by status */}
        <div className="md:col-span-3 flex items-center gap-2">
          <span className="text-slate-400 text-xs hidden lg:inline flex-shrink-0">Trực quan:</span>
          <select
            value={selectedActive}
            onChange={(e) => setSelectedActive(e.target.value)}
            className="w-full px-2 py-1.5 border border-slate-200 bg-white rounded-lg text-xs text-slate-600 focus:outline-none font-semibold"
          >
            <option value="Tất cả">Tất cả trạng thái</option>
            <option value="Kích hoạt">Kích hoạt (Active)</option>
            <option value="Bị khóa">Đang bị khóa</option>
          </select>
        </div>

      </div>

      {/* Candidates List Table */}
      <div className="bg-white rounded-xl border border-slate-100 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-150 text-slate-500 font-bold uppercase tracking-wider">
                <th className="py-3 px-4 w-32">Mã sinh viên</th>
                <th className="py-3 px-4">Họ và tên</th>
                <th className="py-3 px-4">Chi hội</th>
                <th className="py-3 px-4">Thông tin liên lạc</th>
                <th className="py-3 px-4 text-center">Ngày sinh / GT</th>
                <th className="py-3 px-4 text-center">Trạng thái</th>
                <th className="py-3 px-4 text-right">Thao tác</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredStudents.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-8 text-center text-slate-400">
                    Không tìm thấy sinh viên nào tương thích bộ lọc.
                  </td>
                </tr>
              ) : (
                filteredStudents.map((st) => (
                  <tr key={st.username} className="hover:bg-slate-50/20 transition-colors">
                    <td className="py-3 px-4 font-mono font-bold text-blue-600">{st.username}</td>
                    <td className="py-3 px-4 font-semibold text-slate-800">{st.fullName}</td>
                    <td className="py-3 px-4 text-slate-600 text-left">
                      <div className="font-semibold text-slate-800 text-xs">
                        {st.classBranch || st.major} {st.cohort || ''}{st.classGroup || ''}
                      </div>
                      {st.facultyAssociation && (
                        <div className="text-[10px] text-blue-600 mt-1 font-medium max-w-[280px] truncate" title={st.facultyAssociation}>
                          {st.facultyAssociation}
                        </div>
                      )}
                    </td>
                    <td className="py-3 px-4 space-y-1">
                      <div className="flex items-center gap-1.5 text-[11px] text-slate-500 font-medium">
                        <Mail className="w-3.5 h-3.5 text-slate-400" /> {st.email}
                      </div>
                      <div className="flex items-center gap-1.5 text-[11px] text-slate-500 font-mono">
                        <Smartphone className="w-3.5 h-3.5 text-slate-400" /> {st.phone}
                      </div>
                    </td>
                    <td className="py-3 px-4 text-center space-y-1">
                      <div className="font-mono text-slate-600 font-medium">{formatDateToDDMMYY(st.dob)}</div>
                      <div className="text-[10px] bg-slate-100 text-slate-500 px-1.5 py-0.5 rounded inline-block font-bold">
                        {st.gender}
                      </div>
                    </td>
                    <td className="py-3 px-4 text-center">
                      <span className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-bold ${
                        st.isActive 
                          ? 'bg-emerald-50 text-emerald-700 border border-emerald-150' 
                          : 'bg-red-50 text-red-700 border border-red-150'
                      }`}>
                        <span className={`w-1.5 h-1.5 rounded-full ${st.isActive ? 'bg-emerald-500' : 'bg-red-500'}`}></span>
                        {st.isActive ? 'Hoạt động' : 'Tạm khóa'}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-right relative">
                      <div className="flex items-center justify-end">
                        <button
                          onClick={() => setActiveDropdown(activeDropdown === st.username ? null : st.username)}
                          className="p-1 text-slate-400 hover:text-slate-600 hover:bg-slate-100 rounded-lg transition"
                          title="Thao tác"
                        >
                          <MoreVertical className="w-4 h-4" />
                        </button>

                        {activeDropdown === st.username && (
                          <>
                            <div 
                              className="fixed inset-0 z-30" 
                              onClick={() => setActiveDropdown(null)} 
                            />
                            <div className="absolute right-4 mt-2 w-44 bg-white rounded-lg shadow-lg border border-slate-150 py-1 z-40 text-left animate-in fade-in slide-in-from-top-1 duration-150">
                              <button
                                  type="button"
                                  onClick={() => {
                                    setActiveDropdown(null);
                                    if (confirm(`Bạn có chắc muốn đặt lại mật khẩu cho sinh viên "${st.fullName}" (${st.username}) về mặc định "Abc@123"?`)) {
                                      onUpdateStudent({
                                        ...st,
                                        password: "Abc@123"
                                      });
                                      alert(`Đã đặt lại mật khẩu cho sinh viên "${st.fullName}" thành công về "Abc@123".`);
                                    }
                                  }}
                                  className="w-full flex items-center gap-2 px-3 py-2 text-[11px] text-amber-700 hover:bg-amber-50 font-bold transition text-left"
                              >
                                <Key className="w-3.5 h-3.5 text-amber-550" />
                                Reset mật khẩu
                              </button>
                              
                              <button
                                  type="button"
                                  onClick={() => {
                                    setActiveDropdown(null);
                                    handleOpenEdit(st);
                                  }}
                                  className="w-full flex items-center gap-2 px-3 py-2 text-[11px] text-slate-700 hover:bg-slate-50 font-bold transition text-left"
                              >
                                <Edit className="w-3.5 h-3.5 text-slate-400" />
                                Chỉnh sửa
                              </button>
                              
                              <div className="border-t border-slate-100 my-1" />
                              
                              <button
                                  type="button"
                                  onClick={() => {
                                    setActiveDropdown(null);
                                    if (confirm(`Bạn có chắc muốn xóa sinh viên "${st.fullName}" (${st.username}) khỏi danh sách thí sinh và hệ thống?`)) {
                                      onDeleteStudent(st.username);
                                    }
                                  }}
                                  className="w-full flex items-center gap-2 px-3 py-2 text-[11px] text-red-650 hover:bg-red-50 font-bold transition text-left"
                              >
                                <Trash2 className="w-3.5 h-3.5 text-red-500" />
                                Xóa tài khoản
                              </button>
                            </div>
                          </>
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

      {/* Add/Edit Student form Modal */}
      {showModal && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-xl shadow-xl w-full max-w-lg overflow-hidden border border-slate-100">
            <div className="bg-[#0d3b66] p-4 text-white flex justify-between items-center">
              <h3 className="font-display font-semibold text-xs uppercase tracking-wide">
                {editMode ? 'Chỉnh sửa tài khoản sinh viên' : 'Đăng ký người dùng sinh viên mới'}
              </h3>
              <button onClick={() => setShowModal(false)} className="text-white hover:text-white/60 font-bold">
                ✕
              </button>
            </div>

            <form onSubmit={handleSubmit} className="p-5 space-y-3.5 text-slate-700 text-xs">
              
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1">
                    Mã sinh viên *
                  </label>
                  <input
                    type="text"
                    required
                    disabled={editMode}
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    placeholder="Mã số sinh viên (ví dụ: 2051150041)"
                    className="w-full px-3 py-1.5 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 disabled:bg-slate-100 font-mono"
                  />
                </div>

                <div>
                  <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1">
                    Họ và tên sinh viên *
                  </label>
                  <input
                    type="text"
                    required
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="Nhập họ tên"
                    className="w-full px-3 py-1.5 border border-slate-200 rounded-lg focus:outline-none focus:ring-2"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1">
                    Chuyên ngành
                  </label>
                  <select
                    value={major}
                    onChange={(e) => setMajor(e.target.value)}
                    className="w-full px-2 py-1.5 border border-slate-200 bg-white rounded-lg focus:outline-none"
                  >
                    {MAJORS.map(m => (
                      <option key={m} value={m}>{m}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1">
                    Ngày sinh QNU (dd/mm/yyyy) *
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="Ví dụ: 15/10/2002"
                    value={dob}
                    onChange={(e) => setDob(e.target.value)}
                    className="w-full px-3 py-1.5 border border-slate-200 rounded-lg focus:ring-2 font-mono text-sm placeholder:text-slate-400"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3 border-t border-slate-100 pt-3">
                <div>
                  <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1">
                    Liên Chi hội *
                  </label>
                  <select
                    required
                    value={facultyAssociation}
                    onChange={(e) => {
                      const val = e.target.value;
                      setFacultyAssociation(val);
                      setClassBranch('');
                      setCohort('');
                      setClassGroup('');
                    }}
                    className="w-full px-2 py-1.5 border border-[#e2e8f0] bg-white rounded-lg focus:outline-none text-slate-700"
                  >
                    <option value="">Chọn Liên Chi hội</option>
                    {FACULTY_ASSOCIATIONS.map(opt => (
                      <option key={opt} value={opt}>{opt}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1">
                    Chi hội *
                  </label>
                  <select
                    required
                    value={classBranch}
                    onChange={(e) => {
                      setClassBranch(e.target.value);
                      setCohort('');
                      setClassGroup('');
                    }}
                    disabled={!facultyAssociation}
                    className="w-full px-2 py-1.5 border border-[#e2e8f0] bg-white rounded-lg focus:outline-none text-slate-700 disabled:bg-slate-50 disabled:text-slate-400 disabled:cursor-not-allowed"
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
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1">
                    Khóa học *
                  </label>
                  <select
                    required
                    value={cohort}
                    onChange={(e) => {
                      setCohort(e.target.value);
                      setClassGroup('');
                    }}
                    disabled={!classBranch}
                    className="w-full px-2 py-1.5 border border-[#e2e8f0] bg-white rounded-lg focus:outline-none text-slate-700 disabled:bg-slate-50 disabled:text-slate-400 disabled:cursor-not-allowed"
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
                  <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1">
                    Lớp
                  </label>
                  <select
                    value={classGroup}
                    onChange={(e) => setClassGroup(e.target.value)}
                    disabled={!cohort}
                    className="w-full px-2 py-1.5 border border-[#e2e8f0] bg-white rounded-lg focus:outline-none text-slate-700 disabled:bg-slate-50 disabled:text-slate-400 disabled:cursor-not-allowed"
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

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1">
                    Giới tính
                  </label>
                  <div className="flex gap-4 py-1.5">
                    {['Nam', 'Nữ', 'Khác'].map(opt => (
                      <label key={opt} className="flex items-center text-xs text-slate-650 cursor-pointer">
                        <input
                          type="radio"
                          name="form-gender"
                          checked={gender === opt}
                          onChange={() => setGender(opt)}
                          className="mr-1 h-3.5 w-3.5 text-blue-600 focus:ring-blue-500"
                        />
                        {opt}
                      </label>
                    ))}
                  </div>
                </div>

                <div>
                  <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1">
                    Để đặt mật khẩu *
                  </label>
                  <input
                    type="text"
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Mật khẩu tài khoản"
                    className="w-full px-3 py-1.5 border border-slate-200 rounded-lg font-mono focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1">
                    Số điện thoại *
                  </label>
                  <input
                    type="text"
                    required
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="Nhập SĐT di động"
                    className="w-full px-3 py-1.5 border border-slate-200 rounded-lg focus:outline-none focus:ring-2"
                  />
                </div>

                <div>
                  <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1">
                    Gmail chính thức *
                  </label>
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="Nhập email sinh viên"
                    className="w-full px-3 py-1.5 border border-slate-200 rounded-lg focus:outline-none focus:ring-2"
                  />
                </div>
              </div>

              <div className="pt-2">
                <label className="flex items-center gap-1.5 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={isActive}
                    onChange={(e) => setIsActive(e.target.checked)}
                    className="h-4 w-4 text-blue-600 focus:ring-blue-500 border-slate-300 rounded"
                  />
                  <span className="font-semibold text-slate-700">Trạng thái tài khoản cho phép dự thi (Active)</span>
                </label>
              </div>

              <div className="pt-4 border-t border-slate-150 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  className="px-3.5 py-1.5 border border-slate-200 text-slate-600 rounded-lg text-xs hover:bg-slate-50 transition font-medium"
                >
                  Đóng lại
                </button>
                <button
                  type="submit"
                  className="px-4 py-1.5 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-xs font-semibold shadow transition"
                >
                  Lưu sinh viên
                </button>
              </div>

            </form>
          </div>
        </div>
      )}

    </div>
  );
}
