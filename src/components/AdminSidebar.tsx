import { 
  LayoutDashboard, 
  CalendarRange, 
  FileQuestion, 
  UsersRound, 
  FileCheck2, 
  BarChart3, 
  UserCog, 
  Settings, 
  LogOut,
  GraduationCap
} from 'lucide-react';
import logoUrl from '../assets/images/regenerated_image_1779545747415.webp';

interface SidebarProps {
  currentTab: string;
  onTabChange: (tabId: string) => void;
  onLogout: () => void;
  adminName?: string;
}

export default function AdminSidebar({ currentTab, onTabChange, onLogout, adminName = "Admin QNU" }: SidebarProps) {
  const menuItems = [
    { id: 'tongquan', label: 'Tổng quan', icon: LayoutDashboard },
    { id: 'kythi', label: 'Quản lý cuộc thi', icon: CalendarRange },
    { id: 'cauhoi', label: 'Quản lý câu hỏi', icon: FileQuestion },
    { id: 'thisinh', label: 'Quản lý tài khoản', icon: UsersRound },
    { id: 'nopbai', label: 'Bài thi đã nộp', icon: FileCheck2 },
    { id: 'thongke', label: 'Thống kê - Báo cáo', icon: BarChart3 },
    { id: 'taikhoan', label: 'Cài đặt tài khoản', icon: UserCog },
  ];

  return (
    <aside className="w-64 bg-[#1E3A8A] text-white flex flex-col flex-shrink-0 font-sans border-r border-white/10">
      {/* Brand Header */}
      <div className="p-4 border-b border-white/10 flex items-center gap-3">
        <div className="w-10 h-10 flex items-center justify-center flex-shrink-0 select-none">
          <img 
            src={logoUrl} 
            alt="Hội Sinh viên Việt Nam Logo" 
            className="w-10 h-10 object-contain"
            referrerPolicy="no-referrer"
          />
        </div>
        <div className="flex flex-col">
          <span className="font-display font-extrabold text-xs tracking-wider uppercase leading-tight text-white">
            Hội Sinh viên
          </span>
          <span className="text-[9px] uppercase font-bold text-white/70 tracking-wider">
            Trường Đại học Quy Nhơn
          </span>
        </div>
      </div>

      {/* Admin Quick Info - Hidden as requested */}

      {/* Navigation Links */}
      <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto">
        <div className="text-white/40 text-[9px] font-bold uppercase px-3 mb-2 tracking-widest">
          Hệ thống
        </div>
        {menuItems.map((item) => {
          const IconComponent = item.icon;
          const isActive = currentTab === item.id;
          return (
            <button
              key={item.id}
              onClick={() => onTabChange(item.id)}
              className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-xs font-medium transition-colors ${
                isActive 
                  ? 'bg-white/10 text-white font-semibold shadow-inner' 
                  : 'text-white/70 hover:bg-white/5 hover:text-white'
              }`}
            >
              <IconComponent className={`w-4 h-4 flex-shrink-0 ${isActive ? 'text-white' : 'text-white/50'}`} />
              <span>{item.label}</span>
            </button>
          );
        })}
      </nav>

      {/* Logout Action */}
      <div className="p-3 border-t border-white/10">
        <button
          onClick={onLogout}
          className="w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-xs font-semibold text-white/70 hover:bg-white/5 hover:text-white transition-colors"
        >
          <LogOut className="w-4 h-4 text-white/50" />
          <span>Đăng xuất</span>
        </button>
      </div>
    </aside>
  );
}
