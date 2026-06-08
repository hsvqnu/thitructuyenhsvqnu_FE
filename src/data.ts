import { Student, Exam, Question, Submission, OnlineUser, QuestionBank } from './types';

export const INITIAL_BANKS: QuestionBank[] = [];

export const MAJORS = [
  "Công nghệ thông tin",
  "Kỹ thuật phần mềm",
  "Sư phạm Toán học",
  "Quản trị kinh doanh",
  "Kế toán",
  "Ngôn ngữ Anh",
  "Quản lý nhà nước",
  "Kỹ thuật điện"
];

export const FACULTY_ASSOCIATIONS = [
  "LCH Khoa Công nghệ thông tin",
  "LCH Giáo dục Thể chất",
  "LCH Khoa Giáo dục Tiểu học và Mầm non",
  "LCH Khoa học Tự nhiên",
  "LCH Khoa Khoa học Xã hội và Nhân văn",
  "LCH Khoa Kinh tế và Kế toán",
  "LCH Khoa Kỹ thuật và Công nghệ",
  "LCH Khoa Lý luận Chính trị - Luật và Quản lý Nhà nước",
  "LCH Khoa Ngoại ngữ",
  "LCH Khoa Sư phạm",
  "LCH Khoa Tài chính - Ngân hàng và Quản trị Kinh doanh",
  "LCH Khoa Toán và Thống kê"
];

export const BRANCHES_BY_FACULTY: Record<string, string[]> = {
  "LCH Khoa Công nghệ thông tin": [
    "Công nghệ thông tin",
    "Kỹ thuật phần mềm",
    "Trí tuệ nhân tạo"
  ],
  "LCH Giáo dục Thể chất": [
    "Giáo dục Thể chất"
  ],
  "LCH Khoa Giáo dục Tiểu học và Mầm non": [
    "Giáo dục Mầm non",
    "Giáo dục Tiểu học"
  ],
  "LCH Khoa học Tự nhiên": [
    "Công nghệ Kỹ thuật Hoá học",
    "Công nghệ thực phẩm",
    "Hoá học",
    "Nông học",
    "Quản lý đất đai",
    "Quản lý Tài nguyên và Môi trường",
    "Vật lý Kỹ thuật"
  ],
  "LCH Khoa Khoa học Xã hội và Nhân văn": [
    "Công tác Xã hội",
    "Hàn Quốc học",
    "Nhật Bản học",
    "Quản lý giáo dục",
    "Tâm lý học giáo dục",
    "Trung Quốc học",
    "Văn học",
    "Việt Nam học"
  ],
  "LCH Khoa Kinh tế và Kế toán": [
    "Kế toán (ACCA)",
    "Kế toán (Chất lượng cao)",
    "Kế toán",
    "Kiểm toán",
    "Kinh tế"
  ],
  "LCH Khoa Kỹ thuật và Công nghệ": [
    "Công nghệ Kỹ thuật Ô tô",
    "Kỹ thuật điện",
    "Kỹ thuật điện tử - Viễn thông",
    "Kỹ thuật tự động hóa",
    "Kỹ thuật xây dựng",
    "Cơ khí động lực"
  ],
  "LCH Khoa Lý luận Chính trị - Luật và Quản lý Nhà nước": [
    "Luật",
    "Quản lý nhà nước"
  ],
  "LCH Khoa Ngoại ngữ": [
    "Ngôn ngữ Anh",
    "Ngôn ngữ Trung Quốc"
  ],
  "LCH Khoa Sư phạm": [
    "Giáo dục Chính trị",
    "Sư phạm Địa lý",
    "Sư phạm Hoá học",
    "Sư phạm Khoa học Tự nhiên",
    "Sư phạm Lịch sử - Địa lý",
    "Sư phạm Lịch sử",
    "Sư phạm Ngữ Văn",
    "Sư phạm Sinh học",
    "Sư phạm Tiếng Anh",
    "Sư phạm Tin học",
    "Sư phạm Toán học",
    "Sư phạm Vật lý"
  ],
  "LCH Khoa Tài chính - Ngân hàng và Quản trị Kinh doanh": [
    "Logistics và Quản lý chuỗi cung ứng",
    "Ngân hàng và Kinh doanh Tiền tệ",
    "Quản trị Dịch vụ Du lịch và Lữ hành",
    "Quản trị Doanh nghiệp",
    "Quản trị Khách sạn",
    "Quản trị Kinh doanh",
    "Quản trị Marketing",
    "Tài chính - Ngân hàng",
    "Tài chính Doanh nghiệp",
    "Thương mại quốc tế"
  ],
  "LCH Khoa Toán và Thống kê": [
    "Khoa học dữ liệu",
    "Toán ứng dụng"
  ]
};

export const INITIAL_STUDENTS: Student[] = [];

export const INITIAL_EXAMS: Exam[] = [];

export const INITIAL_QUESTIONS: Question[] = [];

export const INITIAL_SUBMISSIONS: Submission[] = [];

export const INITIAL_ONLINE_USERS: OnlineUser[] = [];

export const ACADEMIC_YEARS = [
  "2025-2026",
  "2024-2025",
  "2023-2024"
];

export const CONTEST_TYPES = [
  "Hội nhập",
  "Chính trị - Pháp luật",
  "Nghiệp vụ cán bộ Đoàn",
  "Chuyên môn - Công nghệ"
];

