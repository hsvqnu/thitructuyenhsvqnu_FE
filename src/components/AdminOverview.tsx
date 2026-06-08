import { useState, useEffect } from 'react';
import { Exam, Submission, Student, OnlineUser } from '../types';
import { formatDateTimeToDDMMYY } from '../utils';
import { 
  ClipboardList, 
  Users, 
  CheckSquare, 
  Milestone, 
  ArrowUpRight, 
  Activity, 
  History,
  TrendingUp,
  Award,
  Link2,
  Copy,
  Check,
  QrCode
} from 'lucide-react';

interface AdminOverviewProps {
  exams: Exam[];
  submissions: Submission[];
  students: Student[];
  onlineUsers: OnlineUser[];
  onNavigateToTab: (tabId: string) => void;
}

export default function AdminOverview({ 
  exams, 
  submissions, 
  students, 
  onlineUsers, 
  onNavigateToTab
}: AdminOverviewProps) {
  const [copied, setCopied] = useState(false);
  const [linkType, setLinkType] = useState<'production' | 'development' | 'auto'>('production');

  const linkOptions = {
    production: 'https://ais-pre-m43uqhmsj53ywgw75qsdq4-302699348282.asia-southeast1.run.app',
    development: 'https://ais-dev-m43uqhmsj53ywgw75qsdq4-302699348282.asia-southeast1.run.app',
    auto: typeof window !== 'undefined' ? window.location.origin : 'https://ais-pre-m43uqhmsj53ywgw75qsdq4-302699348282.asia-southeast1.run.app'
  };

  const activeUrl = linkOptions[linkType];

  const handleCopyLink = () => {
    navigator.clipboard.writeText(activeUrl);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };
  // Compute active stats dynamically
  const validSubmissions = submissions.filter(sub => students.some(s => s.username === sub.studentId));
  const activeExams = exams.filter(e => e.status === 'Đang diễn ra').length;
  const totalCompleted = validSubmissions.length;
  const averageScore = validSubmissions.length > 0
    ? (validSubmissions.reduce((acc, curr) => acc + curr.score, 0) / validSubmissions.length).toFixed(1)
    : "0.0";

  const averageTotalPoints = validSubmissions.length > 0
    ? (validSubmissions.reduce((acc, curr) => acc + (curr.totalPoints ?? 10), 0) / validSubmissions.length).toFixed(1)
    : "10.0";

  // Dynamic past 7 days submissions count for the chart
  const getPastSevenDays = () => {
    const points = [];
    for (let i = 6; i >= 0; i--) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      const day = String(d.getDate()).padStart(2, '0');
      const month = String(d.getMonth() + 1).padStart(2, '0');
      const label = `${day}/${month}`;
      
      const yyyy = d.getFullYear();
      const mm = String(d.getMonth() + 1).padStart(2, '0');
      const dd = String(d.getDate()).padStart(2, '0');
      const dateStr = `${yyyy}-${mm}-${dd}`;
      
      const count = validSubmissions.filter(sub => {
        if (!sub.submittedAt) return false;
        return sub.submittedAt.startsWith(dateStr);
      }).length;
      
      points.push({ label, val: count });
    }
    return points;
  };
  
  const chartPoints = getPastSevenDays();
  const maxVal = Math.max(5, ...chartPoints.map(p => p.val));
  const padding = 40;
  const chartHeight = 200;
  const chartWidth = 500;
  const yAxisTicks = Array.from({ length: 5 }, (_, i) => Math.round((maxVal / 4) * i));

  // Dynamic date-based month-over-month calculations
  const now = new Date();
  const currentMonth = now.getMonth();
  const currentYear = now.getFullYear();

  const prevMonth = currentMonth === 0 ? 11 : currentMonth - 1;
  const prevMonthYear = currentMonth === 0 ? currentYear - 1 : currentYear;

  // 1. Students Growth
  const currentStudents = students.filter(s => {
    if (!s.createdAt) return false;
    const d = new Date(s.createdAt.replace(' ', 'T'));
    return d.getMonth() === currentMonth && d.getFullYear() === currentYear;
  }).length;

  const previousStudents = students.filter(s => {
    if (!s.createdAt) return false;
    const d = new Date(s.createdAt.replace(' ', 'T'));
    return d.getMonth() === prevMonth && d.getFullYear() === prevMonthYear;
  }).length;

  const diffStudents = currentStudents - previousStudents;
  const studentsSublabel = diffStudents >= 0 
    ? `+${diffStudents} so với tháng trước` 
    : `${diffStudents} so với tháng trước`;

  // 2. Submissions Growth
  const currentSubs = validSubmissions.filter(s => {
    if (!s.submittedAt) return false;
    const d = new Date(s.submittedAt.replace(' ', 'T'));
    return d.getMonth() === currentMonth && d.getFullYear() === currentYear;
  }).length;

  const previousSubs = validSubmissions.filter(s => {
    if (!s.submittedAt) return false;
    const d = new Date(s.submittedAt.replace(' ', 'T'));
    return d.getMonth() === prevMonth && d.getFullYear() === prevMonthYear;
  }).length;

  const diffSubs = currentSubs - previousSubs;
  const subsSublabel = diffSubs >= 0 
    ? `+${diffSubs} so với tháng trước` 
    : `${diffSubs} so với tháng trước`;

  // 3. Completion Rate and Growth
  const uniqueStudentsWhoSubmitted = new Set(validSubmissions.map(s => s.studentId)).size;
  const completionRate = students.length > 0 
    ? Math.min(100, Math.round((uniqueStudentsWhoSubmitted / students.length) * 100)) 
    : 0;

  const currentUniqueStudents = new Set(
    validSubmissions
      .filter(s => {
        const d = new Date(s.submittedAt.replace(' ', 'T'));
        return d.getMonth() === currentMonth && d.getFullYear() === currentYear;
      })
      .map(s => s.studentId)
  ).size;

  const prevUniqueStudents = new Set(
    validSubmissions
      .filter(s => {
        const d = new Date(s.submittedAt.replace(' ', 'T'));
        return d.getMonth() === prevMonth && d.getFullYear() === prevMonthYear;
      })
      .map(s => s.studentId)
  ).size;

  const currentActiveStudents = students.filter(s => {
    const d = new Date(s.createdAt.replace(' ', 'T'));
    return d.getMonth() === currentMonth && d.getFullYear() === currentYear;
  }).length;

  const prevActiveStudents = students.filter(s => {
    const d = new Date(s.createdAt.replace(' ', 'T'));
    return d.getMonth() === prevMonth && d.getFullYear() === prevMonthYear;
  }).length;

  const currentRate = currentActiveStudents > 0 ? Math.round((currentUniqueStudents / currentActiveStudents) * 100) : 0;
  const prevRate = prevActiveStudents > 0 ? Math.round((prevUniqueStudents / prevActiveStudents) * 100) : 0;
  const diffRate = currentRate - prevRate;
  const rateSublabel = diffRate >= 0 
    ? `+${diffRate}% so với tháng trước` 
    : `${diffRate}% so với tháng trước`;

  return (
    <div className="space-y-6">

      {/* Dashboard Metric Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        
        {/* Card 1: Cuộc thi */}
        <div className="bg-white p-5 rounded-xl border border-slate-200/80 shadow-sm flex items-center space-x-4">
          <div className="w-12 h-12 bg-blue-600 text-white rounded-full flex items-center justify-center shadow-md flex-shrink-0">
            <ClipboardList className="w-6 h-6" />
          </div>
          <div className="space-y-0.5">
            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest block">Cuộc thi</span>
            <span className="text-2xl font-black text-slate-800 tracking-tight block">
              {exams.length} <span className="text-xs font-normal text-slate-500 font-sans ml-0.5">cuộc thi</span>
            </span>
            <span className="text-[11px] font-bold text-[#198754] block">
              Đang diễn ra: {activeExams}
            </span>
          </div>
        </div>

        {/* Card 2: Thí sinh */}
        <div className="bg-white p-5 rounded-xl border border-slate-200/80 shadow-sm flex items-center space-x-4">
          <div className="w-12 h-12 bg-[#198754] text-white rounded-full flex items-center justify-center shadow-md flex-shrink-0">
            <Users className="w-6 h-6" />
          </div>
          <div className="space-y-0.5">
            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest block">Thí sinh</span>
            <span className="text-2xl font-black text-slate-800 tracking-tight block">
              {students.length.toLocaleString()} <span className="text-xs font-normal text-slate-500 font-sans ml-0.5">thí sinh</span>
            </span>
            <span className="text-[11px] font-bold text-[#198754] block">
              {studentsSublabel}
            </span>
          </div>
        </div>

        {/* Card 3: Bài thi đã nộp */}
        <div className="bg-white p-5 rounded-xl border border-slate-200/80 shadow-sm flex items-center space-x-4">
          <div className="w-12 h-12 bg-[#fd7e14] text-white rounded-full flex items-center justify-center shadow-md flex-shrink-0">
            <CheckSquare className="w-6 h-6" />
          </div>
          <div className="space-y-0.5">
            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest block">Bài thi đã nộp</span>
            <span className="text-2xl font-black text-slate-800 tracking-tight block">
              {validSubmissions.length.toLocaleString()} <span className="text-xs font-normal text-slate-500 font-sans ml-0.5">bài thi</span>
            </span>
            <span className="text-[11px] font-bold text-[#198754] block">
              {subsSublabel}
            </span>
          </div>
        </div>

        {/* Card 4: Tỷ lệ hoàn thành */}
        <div className="bg-white p-5 rounded-xl border border-slate-200/80 shadow-sm flex items-center space-x-4">
          <div className="w-12 h-12 bg-[#6f42c1] text-white rounded-full flex items-center justify-center shadow-md flex-shrink-0">
            <TrendingUp className="w-6 h-6" />
          </div>
          <div className="space-y-0.5">
            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest block">Tỷ lệ hoàn thành</span>
            <span className="text-2xl font-black text-slate-800 tracking-tight block">
              {completionRate}% <span className="text-xs font-normal text-slate-500 font-sans ml-0.5">Trung bình</span>
            </span>
            <span className="text-[11px] font-bold text-[#198754] block">
              {rateSublabel}
            </span>
          </div>
        </div>

      </div>

      {/* Block 1: Cuộc thi gần nhất (Full width design) */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden flex flex-col">
        <div className="p-4 border-b border-slate-200 flex items-center justify-between">
          <h3 className="font-display font-bold text-sm text-slate-800 flex items-center gap-2">
            <History className="w-4 h-4 text-[#1E3A8A]" />
            Cuộc thi gần nhất
          </h3>
          <button 
            onClick={() => onNavigateToTab('kythi')}
            className="text-xs text-[#1E3A8A] hover:underline font-bold"
          >
            Xem tất cả
          </button>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-100 text-slate-500 font-bold uppercase tracking-wider">
                <th className="py-3 px-4 text-center w-12">STT</th>
                <th className="py-3 px-4">Tên cuộc thi</th>
                <th className="py-3 px-4">Thời gian bắt đầu</th>
                <th className="py-3 px-4">Thời gian kết thúc</th>
                <th className="py-3 px-4">Trạng thái</th>
                <th className="py-3 px-4 text-center">Số thí sinh</th>
                <th className="py-3 px-4 text-center">Bài thi đã nộp</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {exams.slice(0, 5).map((exam, i) => (
                <tr key={exam.id} className="hover:bg-slate-50/50 transition-colors">
                  <td className="py-3 px-4 text-slate-400 font-semibold font-mono">{i + 1}</td>
                  <td className="py-3 px-4 font-semibold text-slate-800 font-sans max-w-[220px] truncate" title={exam.title}>
                    {exam.title}
                  </td>
                  <td className="py-3 px-4 text-slate-500 font-mono">{formatDateTimeToDDMMYY(exam.startTime)}</td>
                  <td className="py-3 px-4 text-slate-500 font-mono">{formatDateTimeToDDMMYY(exam.endTime)}</td>
                  <td className="py-3 px-4">
                    <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold ${
                      exam.status === 'Đang diễn ra' 
                        ? 'bg-emerald-50 text-emerald-700 border border-emerald-200' 
                        : 'bg-blue-50 text-blue-700 border border-blue-200'
                    }`}>
                      {exam.status}
                    </span>
                  </td>
                  <td className="py-3 px-4 text-center font-semibold text-slate-700 font-mono">{exam.studentCount}</td>
                  <td className="py-3 px-4 text-center font-semibold text-slate-700 font-mono">{exam.submittedCount}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Block 2: Thống kê bài thi (Horizontal dual-layout box) */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-5" style={{ fontFamily: 'Arial' }}>
        <div className="flex items-center justify-between mb-4 pb-2 border-b border-slate-200">
          <h3 className="font-display font-bold text-sm text-slate-800 flex items-center gap-2">
            <TrendingUp className="w-4 h-4 text-[#1E3A8A]" />
            Thống kê bài thi
          </h3>
          <select className="border border-slate-200 rounded-lg px-2.5 py-1 text-xs text-slate-600 bg-white focus:outline-none focus:ring-1 focus:ring-blue-500 cursor-pointer font-medium">
            <option>7 ngày qua</option>
            <option>30 ngày qua</option>
          </select>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
          <div className="lg:col-span-8 space-y-3">
            <div className="flex items-center gap-4 text-xs font-semibold text-slate-600">
              <span className="flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 bg-[#1E3A8A] rounded-full"></span>
                Bài thi đã nộp
              </span>
            </div>

            {/* Custom Responsive SVG Chart mimicking original fully */}
            <div className="relative w-full h-[180px] bg-sky-50/20 rounded-lg p-2 flex items-end">
              <svg viewBox={`0 0 ${chartWidth} ${chartHeight}`} className="w-full h-full overflow-visible">
                {/* Y-Axis Grid Lines */}
                {yAxisTicks.map((yVal, id) => {
                  const yPos = chartHeight - (yVal / maxVal) * (chartHeight - padding) - padding / 2;
                  return (
                    <g key={id} className="opacity-40">
                      <line x1={0} y1={yPos} x2={chartWidth} y2={yPos} stroke="#cbd5e1" strokeDasharray="4 4" strokeWidth="1" />
                      <text x={-5} y={yPos + 4} textAnchor="end" className="text-[14px] fill-slate-400 font-mono font-bold">{yVal}</text>
                    </g>
                  );
                })}

                {/* X-Axis labels & columns */}
                {chartPoints.map((pt, id) => {
                  const xPos = (id / (chartPoints.length - 1)) * (chartWidth - padding * 2) + padding;
                  const yPos = chartHeight - (pt.val / maxVal) * (chartHeight - padding) - padding / 2;
                  return (
                    <g key={id}>
                      <text x={xPos} y={chartHeight - 5} textAnchor="middle" className="text-[14px] fill-slate-500 font-semibold font-mono">{pt.label}</text>
                      {/* Circle indicator */}
                      <circle cx={xPos} cy={yPos} r="5" className="fill-[#1E3A8A] stroke-white stroke-2 shadow" />
                    </g>
                  );
                })}

                {/* Main line joining dots (Smooth Cubic Bezier curve) */}
                <path
                  d={(() => {
                    const coords = chartPoints.map((pt, id) => {
                      const x = (id / (chartPoints.length - 1)) * (chartWidth - padding * 2) + padding;
                      const y = chartHeight - (pt.val / maxVal) * (chartHeight - padding) - padding / 2;
                      return { x, y };
                    });
                    if (coords.length === 0) return '';
                    let dStr = `M ${coords[0].x} ${coords[0].y}`;
                    for (let i = 0; i < coords.length - 1; i++) {
                      const p0 = coords[i];
                      const p1 = coords[i + 1];
                      // Control points for smooth tension
                      const cpX1 = p0.x + (p1.x - p0.x) / 3.5;
                      const cpY1 = p0.y;
                      const cpX2 = p0.x + 2.5 * (p1.x - p0.x) / 3.5;
                      const cpY2 = p1.y;
                      dStr += ` C ${cpX1} ${cpY1}, ${cpX2} ${cpY2}, ${p1.x} ${p1.y}`;
                    }
                    return dStr;
                  })()}
                  fill="none"
                  stroke="#1E3A8A"
                  strokeWidth="3.5"
                  strokeLinecap="round"
                />

                {/* Gradient area under line */}
                <path
                  d={(() => {
                    const coords = chartPoints.map((pt, id) => {
                      const x = (id / (chartPoints.length - 1)) * (chartWidth - padding * 2) + padding;
                      const y = chartHeight - (pt.val / maxVal) * (chartHeight - padding) - padding / 2;
                      return { x, y };
                    });
                    if (coords.length === 0) return '';
                    let dStr = `M ${coords[0].x} ${coords[0].y}`;
                    for (let i = 0; i < coords.length - 1; i++) {
                      const p0 = coords[i];
                      const p1 = coords[i + 1];
                      const cpX1 = p0.x + (p1.x - p0.x) / 3.5;
                      const cpY1 = p0.y;
                      const cpX2 = p0.x + 2.5 * (p1.x - p0.x) / 3.5;
                      const cpY2 = p1.y;
                      dStr += ` C ${cpX1} ${cpY1}, ${cpX2} ${cpY2}, ${p1.x} ${p1.y}`;
                    }
                    // Close the path to fill the gradient correctly
                    dStr += ` L ${coords[coords.length - 1].x} ${chartHeight - padding / 2} L ${coords[0].x} ${chartHeight - padding / 2} Z`;
                    return dStr;
                  })()}
                  fill="url(#chartGradOverview)"
                  className="opacity-20"
                />

                {/* Define gradient definitions */}
                <defs>
                  <linearGradient id="chartGradOverview" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#1E3A8A" />
                    <stop offset="100%" stopColor="#1D4ED8" stopOpacity="0" />
                  </linearGradient>
                </defs>
              </svg>
            </div>
          </div>

          <div className="lg:col-span-4 self-stretch flex flex-col justify-center">
            <div className="p-4 bg-slate-50 rounded-xl border border-slate-200 flex items-start gap-3 h-full justify-center flex-col">
              <div className="flex items-center gap-2 mb-2">
                <Award className="w-5 h-5 text-yellow-500 flex-shrink-0" />
                <span className="font-extrabold text-slate-700 uppercase block tracking-wider text-[10px]">Hiệu suất rèn luyện</span>
              </div>
              <div className="text-[11px] leading-relaxed text-slate-600">
                Điểm số trung bình sinh viên đạt được trong các nỗ lực gần đây là <span className="font-bold text-slate-800">{averageScore}/{averageTotalPoints}</span>. Phần lớn sinh viên vượt qua kỳ thi từ lần nỗ lực đầu tiên.
              </div>
            </div>
          </div>
        </div>
      </div>

    </div>
  );
}
