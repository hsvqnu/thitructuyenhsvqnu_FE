import React, { useState } from 'react';
import { User, Lock, Eye, EyeOff, ShieldAlert, MonitorPlay } from 'lucide-react';
import { Student } from '../types';
import logoUrl from '../assets/images/regenerated_image_1779545747415.webp';

interface StudentLoginProps {
  onLoginSuccess: (role: 'admin' | 'student', studentData?: Student) => void;
  onNavigateToRegister: () => void;
  students: Student[];
}

export default function StudentLogin({ onLoginSuccess, onNavigateToRegister, students }: StudentLoginProps) {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [showForgotModal, setShowForgotModal] = useState(false);

  const handleLogin = (e: React.FormEvent) => {
    e.preventDefault();
    if (!username || !password) {
      setError('Vui lòng điền đầy đủ Mã sinh viên và Mật khẩu.');
      return;
    }

    // Check if admin login
    if (username.toLowerCase() === 'admin' && password === 'admin') {
      onLoginSuccess('admin');
      return;
    }

    // Student Login checks with real-time synced data
    const matched = students.find(s => s.username === username);
    if (!matched) {
      setError('Mã sinh viên không chính xác hoặc chưa được đăng ký.');
      return;
    }

    if (matched.password !== password) {
      setError('Mật khẩu đăng nhập không chính xác.');
      return;
    }

    if (!matched.isActive) {
      setError('Tài khoản sinh viên này đang bị khóa. Vui lòng liên hệ với Hội Sinh viên QNU.');
      return;
    }

    onLoginSuccess('student', matched);
  };

  // Quick log helper
  const handleQuickLogin = (role: 'admin' | 'student1' | 'student2') => {
    if (role === 'admin') {
      onLoginSuccess('admin');
    } else {
      const mssv = role === 'student1' ? '2051150001' : '2051150002';
      const student = students.find(s => s.username === mssv);
      if (student) {
        onLoginSuccess('student', student);
      }
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-tr from-[#E6F0FA] via-[#F1F6FB] to-[#E9F3FF] flex items-center justify-center p-4 md:p-8 font-sans relative overflow-hidden">
      
      {/* Soft elegant wavy ambient backdrop to mirror the design in the image */}
      <div className="absolute bottom-0 left-0 right-0 h-44 pointer-events-none overflow-hidden z-0">
        <svg viewBox="0 0 1440 320" className="absolute bottom-0 w-full h-auto min-w-[1024px] transform translate-y-8" fill="none" xmlns="http://www.w3.org/2000/svg">
          <path d="M0,192L48,197.3C96,203,192,213,288,202.7C384,192,480,160,576,165.3C672,171,768,213,864,229.3C960,245,1056,235,1152,208C1248,181,1344,139,1392,117.3L1440,96L1440,320L1392,320C1344,320,1248,320,1152,320C1056,320,960,320,864,320C768,320,672,320,576,320C480,320,384,320,288,320C192,320,96,320,48,320L0,320Z" fill="#D3E5FA" />
          <path d="M0,256L80,240C160,224,320,192,480,192C640,192,800,224,960,218.7C1120,213,1280,171,1360,149.3L1440,128L1440,320L1360,320C1280,320,1120,320,960,320C800,320,640,320,480,320C320,320,160,320,80,320L0,320Z" fill="#E1EEFF" opacity="0.6" />
        </svg>
      </div>

      <div className="absolute top-[-20%] left-[-10%] w-[60%] h-[60%] rounded-full bg-gradient-to-br from-[#CFE2FA] to-transparent opacity-35 blur-3xl pointer-events-none"></div>
      <div className="absolute bottom-[-15%] right-[-10%] w-[50%] h-[50%] rounded-full bg-gradient-to-br from-[#D9EAFE] to-transparent opacity-40 blur-3xl pointer-events-none"></div>



      <div className="w-full max-w-5xl z-10 grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-14 items-center min-h-[550px]">
        
        {/* Left Side: Brand Logo with dynamic illustrations (completely flat on background, identical to reference frame) */}
        <div className="lg:col-span-5 p-4 flex flex-col justify-center items-center text-center relative z-10 w-full">
          <div className="space-y-6 flex flex-col items-center w-full">
            {/* Round QNU Logo representation */}
            <div className="w-[115px] h-[115px] flex items-center justify-center select-none animate-fade-in">
              <img 
                src={logoUrl} 
                alt="Hội Sinh viên Việt Nam Logo" 
                className="w-[115px] h-[115px] object-contain drop-shadow-md"
                referrerPolicy="no-referrer"
              />
            </div>

            <div className="space-y-1 text-center w-full">
              <h1 className="font-sans font-extrabold text-[28px] md:text-[33px] whitespace-nowrap tracking-normal text-[#003B7C] uppercase leading-tight text-center">
                HỘI SINH VIÊN QNU
              </h1>
              <h2 className="font-sans font-extrabold text-[#0062FF] text-[15px] tracking-wider uppercase mt-1 text-center">
                HỆ THỐNG THI TRỰC TUYẾN
              </h2>
            </div>

            <div className="text-xs text-slate-550 leading-relaxed max-w-sm px-4 w-full">
              <p className="text-center">
                Nền tảng thi trực tuyến chính thức
                <br />
                của Hội Sinh viên Trường Đại học Quy Nhơn
              </p>
            </div>

            {/* Custom high-fidelity illustrative SVG mirroring the laptop, cap, stack of books, and succulent plant. */}
            <div className="w-full max-w-[290px] mt-2 flex items-end justify-center">
              <svg viewBox="0 0 400 300" className="w-full h-auto drop-shadow-sm">
                {/* Yellow Book */}
                <rect x="50" y="215" width="120" height="15" rx="2" fill="#FFE082" />
                {/* Blue Book */}
                <rect x="40" y="230" width="140" height="18" rx="2" fill="#1E3A8A" />
                {/* Red Book */}
                <rect x="45" y="248" width="130" height="18" rx="2" fill="#D32F2F" />
                {/* Book pages edge details */}
                <rect x="160" y="215" width="10" height="15" fill="#FFFFFF" opacity="0.8" />
                <rect x="170" y="230" width="10" height="18" fill="#FFFFFF" opacity="0.8" />
                <rect x="165" y="248" width="10" height="18" fill="#FFFFFF" opacity="0.8" />
                
                {/* Mortarboard graduation cap on books */}
                <g transform="translate(10, 5)">
                  <path d="M 50 180 L 105 160 L 160 180 L 105 200 Z" fill="#0A3B75" />
                  <rect x="85" y="190" width="40" height="12" fill="#0A3B75" />
                  <path d="M 105 180 Q 135 185 142 205" fill="none" stroke="#FFC107" strokeWidth="2" />
                  <circle cx="142" cy="205" r="3" fill="#FFC107" />
                </g>
                
                {/* Laptop computer */}
                <rect x="185" y="105" width="170" height="110" rx="6" fill="#1565C0" />
                <rect x="193" y="113" width="154" height="94" rx="3" fill="#FFFFFF" />
                
                {/* Checklist inside screen */}
                <g transform="translate(202, 122)">
                  <rect x="0" y="5" width="10" height="10" rx="1.5" fill="none" stroke="#2E7D32" strokeWidth="1.5" />
                  <path d="M 2.5 10 L 4.5 12 L 8 7.5" fill="none" stroke="#2E7D32" strokeWidth="1.5" />
                  <line x1="20" y1="10" x2="110" y2="10" stroke="#CFD8DC" strokeWidth="4.5" strokeLinecap="round" />
 
                  <rect x="0" y="25" width="10" height="10" rx="1.5" fill="none" stroke="#2E7D32" strokeWidth="1.5" />
                  <path d="M 2.5 30 L 4.5 32 L 8 27.5" fill="none" stroke="#2E7D32" strokeWidth="1.5" />
                  <line x1="20" y1="30" x2="95" y2="30" stroke="#CFD8DC" strokeWidth="4.5" strokeLinecap="round" />
 
                  <rect x="0" y="45" width="10" height="10" rx="1.5" fill="none" stroke="#2E7D32" strokeWidth="1.5" />
                  <path d="M 2.5 50 L 4.5 52 L 8 47.5" fill="none" stroke="#2E7D32" strokeWidth="1.5" />
                  <line x1="20" y1="50" x2="110" y2="50" stroke="#CFD8DC" strokeWidth="4.5" strokeLinecap="round" />
 
                  <rect x="0" y="65" width="10" height="10" rx="1.5" fill="none" stroke="#2E7D32" strokeWidth="1.5" />
                  <path d="M 2.5 70 L 4.5 72 L 8 67.5" fill="none" stroke="#2E7D32" strokeWidth="1.5" />
                  <line x1="20" y1="70" x2="80" y2="70" stroke="#CFD8DC" strokeWidth="4.5" strokeLinecap="round" />
                </g>
 
                {/* Laptop base */}
                <path d="M 165 215 L 375 215 L 385 223 L 155 223 Z" fill="#B0BEC5" />
                <rect x="250" y="221" width="40" height="2" fill="#455A64" />
 
                {/* Potted succulent plant */}
                <g transform="translate(20, -5)">
                  <ellipse cx="330" cy="245" rx="12" ry="6" fill="#F4511E" />
                  <rect x="320" y="233" width="20" height="12" fill="#F4511E" rx="1" />
                  {/* Leaves */}
                  <path d="M 330 233 Q 334 216 339 220 Q 330 227 330 233" fill="#4CAF50" />
                  <path d="M 330 233 Q 321 216 317 222 Q 325 227 330 233" fill="#4CAF50" />
                  <path d="M 330 233 Q 330 212 328 216 Q 329 224 330 233" fill="#81C784" />
                </g>
              </svg>
            </div>



          </div>
        </div>
 
        {/* Right Side: Elegant Floating Card Container */}
        <div className="lg:col-span-7 flex justify-center items-center w-full relative z-10 px-2 sm:px-4">
          <div className="w-full max-w-[495px] bg-white rounded-[28px] shadow-[0_16px_45px_rgba(30,83,151,0.06)] border border-[#E4EEF8] p-9 md:p-12 flex flex-col justify-center min-h-[500px]">
            <div className="text-center mb-8">
              <h2 className="font-sans font-extrabold text-3xl md:text-[34px] text-slate-800 tracking-tight" id="login-title">
                Đăng nhập
              </h2>
              <p className="text-slate-400 text-sm md:text-[15px] mt-2">
                Vui lòng đăng nhập để tiếp tục
              </p>
            </div>
 
            {error && (
              <div className="mb-5 p-4 bg-red-50 border-l-4 border-red-500 text-red-700 text-xs md:text-sm rounded-r-md flex items-start gap-2">
                <ShieldAlert className="w-4.5 h-4.5 flex-shrink-0 mt-0.5" />
                <span>{error}</span>
              </div>
            )}
 
            <form onSubmit={handleLogin} className="space-y-6">
              <div>
                <label className="block text-sm md:text-[15px] font-semibold text-slate-700 mb-2 label-input">
                  Mã sinh viên
                </label>
                <div className="relative">
                  <input
                    type="text"
                    value={username}
                    onChange={(e) => { setUsername(e.target.value); setError(''); }}
                    placeholder="Nhập mã sinh viên"
                    className="w-full px-4 py-3.5 bg-[#FCFDFE] border border-slate-200 rounded-xl text-sm md:text-base focus:outline-none focus:ring-1 focus:ring-[#0062FF] focus:border-[#0062FF] transition-colors placeholder:text-[#94A3B8]"
                  />
                </div>
              </div>
 
              <div>
                <div className="flex justify-between items-center mb-2">
                  <label className="block text-sm md:text-[15px] font-semibold text-slate-700 label-input">
                    Mật khẩu
                  </label>
                </div>
                <div className="relative">
                  <input
                    type={showPassword ? "text" : "password"}
                    value={password}
                    onChange={(e) => { setPassword(e.target.value); setError(''); }}
                    placeholder="Nhập mật khẩu"
                    className="w-full pl-4 pr-10 py-3.5 bg-[#FCFDFE] border border-slate-200 rounded-xl text-sm md:text-base focus:outline-none focus:ring-1 focus:ring-[#0062FF] focus:border-[#0062FF] transition-colors placeholder:text-[#94A3B8]"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute inset-y-0 right-0 pr-3.5 flex items-center text-slate-400 hover:text-slate-600"
                  >
                    {showPassword ? <EyeOff className="h-5 w-5" /> : <Eye className="h-5 w-5" />}
                  </button>
                </div>
                
                <div className="flex justify-end mt-2.5">
                  <button
                    type="button"
                    onClick={() => setShowForgotModal(true)}
                    className="text-xs md:text-sm text-[#0062FF] hover:underline font-semibold"
                  >
                    Quên mật khẩu?
                  </button>
                </div>
              </div>
 
              <div className="pt-2">
                <button
                  type="submit"
                  className="w-full bg-[#0062FF] hover:bg-[#0050E6] text-white font-semibold py-3.5 px-4 rounded-xl text-sm md:text-base shadow-sm transition-all active:scale-[0.99] duration-150 focus:outline-none"
                >
                  Đăng nhập
                </button>
              </div>
            </form>
 
            <div className="mt-8 text-center">
              <p className="text-slate-400 text-sm md:text-[15px]">
                Chưa có tài khoản?{' '}
                <button
                  type="button"
                  onClick={onNavigateToRegister}
                  className="text-[#0062FF] hover:underline font-semibold ml-0.5"
                >
                  Đăng ký ngay
                </button>
              </p>
            </div>
          </div>
        </div>
 
      </div>

      {showForgotModal && (
        <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4 z-50 animate-fade-in animate-duration-200">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-xl border border-slate-100 transform scale-100 transition-all">
            <div className="flex items-center gap-3 text-amber-500 mb-3.5">
              <div className="w-10 h-10 rounded-full bg-amber-50 flex items-center justify-center">
                <ShieldAlert className="w-5 h-5" />
              </div>
              <h3 className="text-base font-bold text-slate-800">Thông báo cấp lại mật khẩu</h3>
            </div>
            
            <p className="text-sm text-slate-600 leading-relaxed mb-6">
              Vui lòng liên hệ quản trị viên hệ thống hoặc Hội Sinh viên Trường Đại học Quy Nhơn để được hỗ trợ cấp lại mật khẩu.
            </p>
            
            <button
              onClick={() => setShowForgotModal(false)}
              className="w-full bg-[#0062FF] hover:bg-[#0050E6] text-white font-semibold py-2.5 rounded-xl text-sm transition-all focus:outline-none"
            >
              Đồng ý
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
