export interface Student {
  username: string; // Mã sinh viên (used as primary key/login username)
  fullName: string; // Họ và tên
  major: string; // Ngành học
  gender: string; // Giới tính (Nam / Nữ / Khác)
  dob: string; // Ngày sinh (YYYY-MM-DD)
  phone: string; // Số điện thoại
  email: string; // Gmail
  password?: string; // Mật khẩu
  facultyAssociation?: string; // Liên Chi hội
  classBranch?: string; // Chi hội
  cohort?: string; // Khóa học (K45, K46, K47, K48...)
  classGroup?: string; // Lớp (A, B, C, D, E, H, F)
  isActive: boolean; // Trạng thái hoạt động
  createdAt: string;
}

export interface Question {
  id: string;
  examId: string;
  bankId?: string; // ID của ngân hàng câu hỏi nếu thuộc ngân hàng
  content: string; // Nội dung câu hỏi
  options: string[]; // Bốn lựa chọn (A, B, C, D)
  correctOptionIndex: number; // Chỉ số đáp án đúng (0-3)
  points: number; // Điểm số cho câu hỏi này (ví dụ: 1 hoặc 2)
}

export interface QuestionBank {
  id: string;
  name: string; // Tên ngân hàng câu hỏi
  description: string; // Mô tả ngân hàng câu hỏi
  createdAt: string; // Ngày khởi tạo
}

export interface Exam {
  id: string;
  title: string;
  startTime: string; // YYYY-MM-DD HH:mm
  endTime: string; // YYYY-MM-DD HH:mm
  duration: number; // Thời gian làm bài (phút)
  totalPoints: number; // Thang điểm (thường là 10 hoặc 100)
  status: 'Đang diễn ra' | 'Sắp diễn ra' | 'Đã kết thúc';
  studentCount: number; // Số lượng tham gia
  submittedCount: number; // Số lượng đã nộp bài
  maxAttempts?: number; // Số lần tham gia tối đa (0 hoặc undefined là không giới hạn)
  questionSource?: 'static' | 'bank'; // Nguồn câu hỏi: 'static' (cố định theo exam) hoặc 'bank' (lấy ngẫu nhiên từ ngân hàng)
  bankId?: string | null; // ID của ngân hàng câu hỏi nếu dùng nguồn 'bank'
  randomQuestionCount?: number | null; // Số câu hỏi lấy ngẫu nhiên từ ngân hàng
  perQuestionLimitSec?: number | null; // Giới hạn thời gian mỗi câu hỏi (giây), 0 hoặc undefined là không giới hạn
  academicYear?: string; // Năm học: e.g. "2025-2026", "2024-2025", "2023-2024"
  contestType?: string; // Loại cuộc thi: e.g. "Chính trị - Pháp luật", "Nghiệp vụ cán bộ Đoàn", "Chuyên môn - Công nghệ"
  passQuestionCount?: number | null; // Số câu hỏi đúng tối thiểu để Đạt
  isPublished?: boolean; // Công khai cuộc thi tới thí sinh
  randomizeQuestions?: boolean; // Trộn ngẫu nhiên câu hỏi đối với từng sinh viên
  randomizeAnswers?: boolean; // Trộn ngẫu nhiên các đáp án của từng câu hỏi đối với từng sinh viên
}

export interface Submission {
  id: string;
  examId: string;
  examTitle: string;
  studentId: string; // Mã sinh viên
  studentName: string;
  studentMajor: string;
  score: number;
  totalPoints: number;
  submittedAt: string; // YYYY-MM-DD HH:mm:ss
  durationUsed: number; // Thời gian làm bài (giây hoặc phút)
  answers: Record<string, number>; // questionId -> selectedIndex (theo phiên bản đã shuffle)
  questionTimes?: Record<string, number>; // Thời gian làm từng câu hỏi (giây)
  isPassed: boolean;
  examQuestions?: Question[]; // Snapshot câu hỏi (đã shuffle) tại thời điểm nộp bài, dùng để xem lại
}

export interface OnlineUser {
  username: string;
  fullName: string;
  major: string;
  status: 'Đang xem danh sách' | 'Đang làm bài' | 'Đã hoàn thành' | 'Mới đăng nhập';
  activeExamId?: string;
  activeExamTitle?: string;
  timeLeft?: number; // giây
  lastActive: string;
}
