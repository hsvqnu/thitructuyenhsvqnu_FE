import React, { useState } from 'react';
import { FACULTY_ASSOCIATIONS, BRANCHES_BY_FACULTY } from '../data';
import { Student } from '../types';
import { BookOpen, User, Phone, Mail, Lock, Calendar, Eye, EyeOff } from 'lucide-react';
import { getAvailableCohorts, CLASS_GROUPS, getLocalCurrentDateTimeShortString } from '../utils';
import logoUrl from '../assets/images/regenerated_image_1779545747415.webp';

interface StudentRegisterProps {
  onRegisterSuccess: (newStudent: Student) => void;
  onNavigateToLogin: () => void;
  students: Student[];
}

export default function StudentRegister({ onRegisterSuccess, onNavigateToLogin, students }: StudentRegisterProps) {
  const [formData, setFormData] = useState({
    username: '',
    fullName: '',
    dob: '',
    gender: 'Nam',
    phone: '',
    email: '',
    facultyAssociation: '',
    classBranch: '',
    cohort: '',
    classGroup: '',
    password: '',
    confirmPassword: '',
    agreeToTerms: false
  });

  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    const { name, value, type } = e.target;
    if (type === 'checkbox') {
      const target = e.target as HTMLInputElement;
      setFormData(prev => ({ ...prev, [name]: target.checked }));
    } else {
      setFormData(prev => {
        const next = { ...prev, [name]: value };
        if (name === 'facultyAssociation') {
          next.classBranch = '';
          next.cohort = '';
          next.classGroup = '';
        } else if (name === 'classBranch') {
          next.cohort = '';
          next.classGroup = '';
        } else if (name === 'cohort') {
          next.classGroup = '';
        }
        return next;
      });
    }
    setError('');
  };

  const handleGenderChange = (gender: string) => {
    setFormData(prev => ({ ...prev, gender }));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const { 
      username, 
      fullName, 
      dob, 
      phone, 
      email, 
      gender,
      facultyAssociation, 
      classBranch, 
      cohort,
      classGroup,
      password, 
      confirmPassword, 
      agreeToTerms 
    } = formData;

    if (!username || !fullName || !dob || !phone || !email || !facultyAssociation || !classBranch || !cohort || !password) {
      setError('Vui lòng điền đầy đủ tất cả thông tin các trường bắt buộc (*).');
      return;
    }

    const dobRegex = /^(\d{2})\/(\d{2})\/(\d{4})$/;
    if (!dobRegex.test(dob.trim())) {
      setError('Ngày sinh không hợp lệ! Vui lòng nhập đúng định dạng ngày sinh dd/mm/yyyy (Ví dụ: 15/10/2002).');
      return;
    }

    // Parse dob from dd/mm/yyyy to standard YYYY-MM-DD
    const dobParts = dob.trim().split('/');
    const dobYYYYMMDD = `${dobParts[2]}-${dobParts[1]}-${dobParts[0]}`;

    // Validation: 10 numbers only
    if (!/^\d{10}$/.test(username)) {
      setError('Mã sinh viên không hợp lệ! Đăng ký yêu cầu Mã sinh viên gồm đúng 10 chữ số.');
      return;
    }

    if (password !== confirmPassword) {
      setError('Mật khẩu và xác nhận mật khẩu không trùng khớp.');
      return;
    }

    if (!agreeToTerms) {
      setError('Bạn cần đồng ý với Điều khoản sử dụng của hệ thống để tiếp tục.');
      return;
    }

    // Check uniqueness with real-time synced data from Firestore
    if (students.some(s => s.username === username)) {
      setError(`Mã sinh viên ${username} đã tồn tại trong hệ thống. Vui lòng đăng nhập hoặc sử dụng chức năng "Quên mật khẩu" để cấp lại tài khoản!`);
      return;
    }

    // Match major to their specific Chi hoi (which represents their actual major in the new list)
    const major = classBranch || 'Công nghệ thông tin';

    const newStudent: Student = {
      username,
      fullName,
      major,
      dob: dobYYYYMMDD,
      gender,
      phone,
      email,
      facultyAssociation,
      classBranch,
      cohort,
      classGroup,
      password,
      isActive: true,
      createdAt: getLocalCurrentDateTimeShortString()
    };

    setSuccess('Đăng ký tài khoản thành công!');
    setTimeout(() => {
      onRegisterSuccess(newStudent);
    }, 1500);
  };

  return (
    <div className="min-h-screen bg-gradient-to-tr from-[#E6F0FA] via-[#F1F6FB] to-[#E9F3FF] flex items-center justify-center p-4 md:p-8 font-sans relative overflow-hidden">
      
      {/* Soft elegant wavy ambient backdrop to mirror the design in the login page */}
      <div className="absolute bottom-0 left-0 right-0 h-44 pointer-events-none overflow-hidden z-0">
        <svg viewBox="0 0 1440 320" className="absolute bottom-0 w-full h-auto min-w-[1024px] transform translate-y-8" fill="none" xmlns="http://www.w3.org/2000/svg">
          <path d="M0,192L48,197.3C96,203,192,213,288,202.7C384,192,480,160,576,165.3C672,171,768,213,864,229.3C960,245,1056,235,1152,208C1248,181,1344,139,1392,117.3L1440,96L1440,320L1392,320C1344,320,1248,320,1152,320C1056,320,960,320,864,320C768,320,672,320,576,320C480,320,384,320,288,320C192,320,96,320,48,320L0,320Z" fill="#D3E5FA" />
          <path d="M0,256L80,240C160,224,320,192,480,192C640,192,800,224,960,218.7C1120,213,1280,171,1360,149.3L1440,128L1440,320L1360,320C1280,320,1120,320,960,320C800,320,640,320,480,320C320,320,160,320,80,320L0,320Z" fill="#E1EEFF" opacity="0.6" />
        </svg>
      </div>

      <div className="absolute top-[-20%] left-[-10%] w-[60%] h-[60%] rounded-full bg-gradient-to-br from-[#CFE2FA] to-transparent opacity-35 blur-3xl pointer-events-none"></div>
      <div className="absolute bottom-[-15%] right-[-10%] w-[50%] h-[50%] rounded-full bg-gradient-to-br from-[#D9EAFE] to-transparent opacity-40 blur-3xl pointer-events-none"></div>

      <div className="w-full max-w-6xl z-10 grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-14 items-center">
        
        {/* Left Side: Brand Logo & Clipboard Checklist (transparent flat background, matching login screen style) */}
        <div className="lg:col-span-4 p-4 flex flex-col justify-center items-center text-center relative z-10 w-full">
          <div className="space-y-6 flex flex-col items-center w-full animate-fade-in">
            {/* Round QNU Logo representation */}
            <div className="w-[115px] h-[115px] flex items-center justify-center select-none">
              <img 
                src={logoUrl} 
                alt="Hội Sinh viên Việt Nam Logo" 
                className="w-[115px] h-[115px] object-contain drop-shadow-md"
                referrerPolicy="no-referrer"
              />
            </div>

            <div className="space-y-1 text-center w-full">
              <h1 className="font-sans font-extrabold text-[28px] md:text-[31px] whitespace-nowrap tracking-normal text-[#003B7C] uppercase leading-tight text-center">
                HỘI SINH VIÊN QNU
              </h1>
              <p className="font-sans font-extrabold text-[#0062FF] text-[15px] tracking-wider uppercase text-center mt-1">
                HỆ THỐNG THI TRỰC TUYẾN
              </p>
            </div>

            <div className="text-xs text-slate-550 leading-relaxed max-w-xs px-2 text-center text-slate-500">
              <p className="text-center">
                Nền tảng thi trực tuyến chính thức
                <br />
                của Hội Sinh viên Trường Đại học Quy Nhơn
              </p>
            </div>

            {/* Custom Board and Checklist clipboard illustration */}
            <div className="w-full max-w-[220px] mt-2 flex items-end justify-center">
              <svg viewBox="0 0 300 280" className="w-full h-auto drop-shadow-sm animate-fade-in">
                <circle cx="150" cy="140" r="100" fill="#E3F2FD" opacity="0.6" />
                
                {/* Pad */}
                <rect x="90" y="50" width="120" height="160" rx="12" fill="#0A3B75" />
                {/* Paper sheet */}
                <rect x="100" y="70" width="100" height="130" rx="6" fill="#FFFFFF" />
                
                {/* Top Clip holder */}
                <rect x="130" y="38" width="40" height="20" rx="4" fill="#CFD8DC" />
                <rect x="145" y="44" width="10" height="10" rx="2" fill="#78909C" />
                
                {/* Check lists inside paper */}
                <g transform="translate(112, 85)">
                  {/* Checked 1 */}
                  <rect x="0" y="5" width="10" height="10" rx="2" fill="none" stroke="#2E7D32" strokeWidth="1.8" />
                  <path d="M 2 10 L 4.5 12 L 8 7.5" fill="none" stroke="#2E7D32" strokeWidth="1.8" />
                  <line x1="18" y1="10" x2="75" y2="10" stroke="#CFD8DC" strokeWidth="4" strokeLinecap="round" />

                  {/* Checked 2 */}
                  <rect x="0" y="25" width="10" height="10" rx="2" fill="none" stroke="#2E7D32" strokeWidth="1.8" />
                  <path d="M 2 30 L 4.5 32 L 8 27.5" fill="none" stroke="#2E7D32" strokeWidth="1.8" />
                  <line x1="18" y1="30" x2="65" y2="30" stroke="#CFD8DC" strokeWidth="4" strokeLinecap="round" />

                  {/* Checked 3 */}
                  <rect x="0" y="45" width="10" height="10" rx="2" fill="none" stroke="#2E7D32" strokeWidth="1.8" />
                  <path d="M 2 50 L 4.5 52 L 8 47.5" fill="none" stroke="#2E7D32" strokeWidth="1.8" />
                  <line x1="18" y1="50" x2="70" y2="50" stroke="#CFD8DC" strokeWidth="4" strokeLinecap="round" />

                  {/* Checked 4 */}
                  <rect x="0" y="65" width="10" height="10" rx="2" fill="none" stroke="#2E7D32" strokeWidth="1.8" />
                  <path d="M 2 70 L 4.5 72 L 8 67.5" fill="none" stroke="#2E7D32" strokeWidth="1.8" />
                  <line x1="18" y1="70" x2="60" y2="70" stroke="#CFD8DC" strokeWidth="4" strokeLinecap="round" />
                </g>

                {/* Floating Pencil/Pen */}
                <g transform="translate(195, 145) rotate(45)">
                  <rect x="0" y="0" width="14" height="70" rx="2" fill="#FFC107" />
                  <polygon points="0,0 7,-12 14,0" fill="#FF8A65" />
                  <polygon points="5,-8 7,-12 9,-8" fill="#37474F" />
                  <rect x="0" y="60" width="14" height="10" rx="1" fill="#E0E0E0" />
                  <rect x="0" y="65" width="14" height="5" rx="1" fill="#FF8A65" />
                </g>
              </svg>
            </div>



          </div>
          
        </div>

        {/* Right Side: Elegant Floating Card Container for Registration Form */}
        <div className="lg:col-span-8 flex justify-center items-center w-full relative z-10 px-2 sm:px-4">
          <div className="w-full max-w-3xl bg-white rounded-[28px] shadow-[0_16px_45px_rgba(30,83,151,0.06)] border border-[#E4EEF8] p-6 md:p-10 flex flex-col justify-center">
            <div className="w-full max-w-2xl mx-auto">
              <div className="text-center mb-6">
                <h2 className="font-display font-bold text-3xl text-slate-800" id="reg-title">
                  Đăng ký tài khoản
                </h2>
                <p className="text-slate-400 text-sm mt-1.5">
                  Vui lòng điền đầy đủ thông tin để đăng ký
                </p>
              </div>

            {error && (
              <div className="mb-4 p-3 bg-red-50 border-l-4 border-red-500 text-red-700 text-sm rounded-r-md">
                {error}
              </div>
            )}

            {success && (
              <div className="mb-4 p-3 bg-green-50 border-l-4 border-green-500 text-green-700 text-sm rounded-r-md">
                {success}
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
              
              {/* Row 1: Mã sinh viên & Họ và tên */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-semibold text-slate-700 mb-1.5 label-input">
                    Mã sinh viên *
                  </label>
                  <input
                    type="text"
                    name="username"
                    value={formData.username}
                    onChange={handleChange}
                    placeholder="Nhập 10 chữ số mã sinh viên"
                    maxLength={10}
                    className="w-full px-4 py-3 bg-[#FCFDFE] border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-1 focus:ring-[#0062FF] focus:border-[#0062FF] transition-colors placeholder:text-[#94A3B8]"
                  />
                </div>

                <div>
                  <label className="block text-sm font-semibold text-slate-700 mb-1.5 label-input">
                    Họ và tên *
                  </label>
                  <input
                    type="text"
                    name="fullName"
                    value={formData.fullName}
                    onChange={handleChange}
                    placeholder="Nhập họ và tên"
                    className="w-full px-4 py-3 bg-[#FCFDFE] border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-1 focus:ring-[#0062FF] focus:border-[#0062FF] transition-colors placeholder:text-[#94A3B8]"
                  />
                </div>
              </div>

              {/* Row 2: Ngày sinh & Số điện thoại */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-semibold text-slate-700 mb-1.5 label-input">
                    Ngày sinh (dd/mm/yyyy) *
                  </label>
                  <input
                    type="text"
                    name="dob"
                    placeholder="Ví dụ: 15/10/2002"
                    value={formData.dob}
                    onChange={handleChange}
                    className="w-full px-4 py-3 bg-[#FCFDFE] border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-1 focus:ring-[#0062FF] focus:border-[#0062FF] transition-colors text-slate-700 placeholder:text-slate-400"
                  />
                </div>

                <div>
                  <label className="block text-sm font-semibold text-slate-700 mb-1.5 label-input">
                    Số điện thoại *
                  </label>
                  <input
                    type="tel"
                    name="phone"
                    value={formData.phone}
                    onChange={handleChange}
                    placeholder="Nhập số điện thoại"
                    className="w-full px-4 py-3 bg-[#FCFDFE] border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-1 focus:ring-[#0062FF] focus:border-[#0062FF] transition-colors placeholder:text-[#94A3B8]"
                  />
                </div>
              </div>

              {/* Row 3: Gmail & Giới tính */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-semibold text-slate-700 mb-1.5 label-input">
                    Gmail *
                  </label>
                  <input
                    type="email"
                    name="email"
                    value={formData.email}
                    onChange={handleChange}
                    placeholder="Nhập địa chỉ gmail"
                    className="w-full px-4 py-3 bg-[#FCFDFE] border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-1 focus:ring-[#0062FF] focus:border-[#0062FF] transition-colors placeholder:text-[#94A3B8]"
                  />
                </div>

                <div>
                  <label className="block text-sm font-semibold text-slate-700 mb-1.5 label-input">
                    Giới tính
                  </label>
                  <div className="flex gap-6 py-2.5">
                    {['Nam', 'Nữ', 'Khác'].map(genderOpt => (
                      <label key={genderOpt} className="flex items-center text-sm text-slate-650 cursor-pointer select-none">
                        <input
                          type="radio"
                          name="gender"
                          checked={formData.gender === genderOpt}
                          onChange={() => handleGenderChange(genderOpt)}
                          className="h-4 w-4 text-[#0062FF] border-slate-200 focus:ring-[#0062FF] mr-2"
                        />
                        {genderOpt}
                      </label>
                    ))}
                  </div>
                </div>
              </div>

              {/* Row 4: Liên Chi hội & Chi hội */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-semibold text-slate-700 mb-1.5 label-input">
                    Liên Chi hội *
                  </label>
                  <select
                    name="facultyAssociation"
                    value={formData.facultyAssociation}
                    onChange={handleChange}
                    className="w-full px-4 py-3 bg-[#FCFDFE] border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-1 focus:ring-[#0062FF] focus:border-[#0062FF] transition-colors text-slate-700"
                  >
                    <option value="">Chọn Liên Chi hội</option>
                    {FACULTY_ASSOCIATIONS.map(opt => (
                      <option key={opt} value={opt}>{opt}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-semibold text-slate-700 mb-1.5 label-input">
                    Chi hội *
                  </label>
                  <select
                    name="classBranch"
                    value={formData.classBranch}
                    onChange={handleChange}
                    disabled={!formData.facultyAssociation}
                    className="w-full px-4 py-3 bg-[#FCFDFE] border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-1 focus:ring-[#0062FF] focus:border-[#0062FF] transition-colors text-slate-700 disabled:bg-slate-50 disabled:text-slate-400 disabled:cursor-not-allowed"
                  >
                    {!formData.facultyAssociation ? (
                      <option value="">Vui lòng chọn Liên Chi hội trước</option>
                    ) : (
                      <>
                        <option value="">Chọn Chi hội</option>
                        {(BRANCHES_BY_FACULTY[formData.facultyAssociation] || []).map(branch => (
                          <option key={branch} value={branch}>{branch}</option>
                        ))}
                      </>
                    )}
                  </select>
                </div>
              </div>

              {/* Row 4.5: Khóa học & Lớp */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-semibold text-slate-700 mb-1.5 label-input">
                    Khóa học *
                  </label>
                  <select
                    name="cohort"
                    value={formData.cohort}
                    onChange={handleChange}
                    disabled={!formData.classBranch}
                    className="w-full px-4 py-3 bg-[#FCFDFE] border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-1 focus:ring-[#0062FF] focus:border-[#0062FF] transition-colors text-slate-700 disabled:bg-slate-50 disabled:text-slate-400 disabled:cursor-not-allowed"
                  >
                    {!formData.classBranch ? (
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
                  <label className="block text-sm font-semibold text-slate-700 mb-1.5 label-input">
                    Lớp (Nếu có)
                  </label>
                  <select
                    name="classGroup"
                    value={formData.classGroup}
                    onChange={handleChange}
                    disabled={!formData.cohort}
                    className="w-full px-4 py-3 bg-[#FCFDFE] border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-1 focus:ring-[#0062FF] focus:border-[#0062FF] transition-colors text-slate-700 disabled:bg-slate-50 disabled:text-slate-400 disabled:cursor-not-allowed"
                  >
                    {!formData.cohort ? (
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

              {/* Row 5: Mật khẩu & Xác nhận mật khẩu */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-semibold text-slate-700 mb-1.5 label-input">
                    Mật khẩu *
                  </label>
                  <div className="relative">
                    <input
                      type={showPassword ? "text" : "password"}
                      name="password"
                      value={formData.password}
                      onChange={handleChange}
                      placeholder="Nhập mật khẩu"
                      className="w-full pl-4 pr-10 py-3 bg-[#FCFDFE] border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-1 focus:ring-[#0062FF] focus:border-[#0062FF] transition-colors placeholder:text-[#94A3B8]"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      className="absolute inset-y-0 right-0 pr-3.5 flex items-center text-slate-400 hover:text-slate-600"
                    >
                      {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </button>
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-semibold text-slate-700 mb-1.5 label-input">
                    Xác nhận mật khẩu *
                  </label>
                  <div className="relative">
                    <input
                      type={showConfirmPassword ? "text" : "password"}
                      name="confirmPassword"
                      value={formData.confirmPassword}
                      onChange={handleChange}
                      placeholder="Nhập lại mật khẩu"
                      className="w-full pl-4 pr-10 py-3 bg-[#FCFDFE] border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-1 focus:ring-[#0062FF] focus:border-[#0062FF] transition-colors placeholder:text-[#94A3B8]"
                    />
                    <button
                      type="button"
                      onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                      className="absolute inset-y-0 right-0 pr-3.5 flex items-center text-slate-400 hover:text-slate-600"
                    >
                      {showConfirmPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </button>
                  </div>
                </div>
              </div>

              {/* Term alignment and submit */}
              <div className="pt-2">
                <label className="flex items-start text-xs text-slate-500 select-none cursor-pointer">
                  <input
                    type="checkbox"
                    name="agreeToTerms"
                    checked={formData.agreeToTerms}
                    onChange={handleChange}
                    className="h-4 w-4 rounded text-[#0062FF] border-slate-200 focus:ring-[#0062FF] mt-0.5 mr-2 animate-none"
                  />
                  <span>
                    Tôi đã đọc và đồng ý với <span className="text-[#0062FF] hover:underline font-semibold cursor-pointer">Điều khoản sử dụng</span> và chính sách bảo mật thông tin kỳ thi trực tuyến QNU.
                  </span>
                </label>
              </div>

              <div className="pt-4">
                <button
                  type="submit"
                  className="w-full bg-[#0062FF] hover:bg-[#0050E6] text-white font-semibold py-3 px-4 rounded-xl text-sm shadow-sm transition-all active:scale-[0.99] duration-150 focus:outline-none"
                >
                  Đăng ký
                </button>
              </div>
            </form>

            <div className="mt-6 text-center">
              <p className="text-slate-400 text-sm">
                Đã có tài khoản?{' '}
                <button
                  onClick={onNavigateToLogin}
                  className="text-[#0062FF] hover:underline font-semibold"
                >
                  Đăng nhập ngay
                </button>
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
  );
}
