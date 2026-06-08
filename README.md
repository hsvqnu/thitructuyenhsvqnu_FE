# 🎨 Frontend - Hệ thống Thi Trắc Nghiệm HSV QNU

React + TypeScript + Vite + TailwindCSS application.

## 📋 Yêu cầu

- Node.js >= 16.x
- npm >= 8.x
- Backend API đang chạy trên http://localhost:3001

## 🔧 Cài đặt

```bash
# Di chuyển vào thư mục frontend
cd 3-frontend

# Cài đặt dependencies
npm install
```

## ⚙️ Cấu hình

1. Tạo file `.env` từ `.env.example`:
```bash
copy .env.example .env
```

2. File `.env` (tùy chọn - có giá trị mặc định):
```env
VITE_API_URL=http://localhost:3001
```

## 🏃 Chạy ứng dụng

### Development mode
```bash
npm run dev
```

Frontend sẽ chạy trên: **http://localhost:5173**

### Build cho production
```bash
npm run build
```

Output trong thư mục `dist/`

### Preview production build
```bash
npm run preview
```

## 🌐 Truy cập ứng dụng

1. Đảm bảo backend đang chạy: `http://localhost:3001`
2. Mở trình duyệt: `http://localhost:5173`
3. Đăng nhập Admin hoặc đăng ký Sinh viên

## 🔑 Tài khoản demo

### Admin
- **Username**: `admin`
- **Password**: `admin123`

### Sinh viên
- Đăng ký tài khoản mới từ giao diện

## ✨ Tính năng

### 👨‍🎓 Dashboard Sinh viên
- ✅ Đăng ký tài khoản
- ✅ Đăng nhập
- ✅ Xem danh sách cuộc thi
- ✅ Tham gia thi trắc nghiệm
- ✅ Đếm ngược thời gian thi
- ✅ Xem kết quả và điểm số

### 👨‍💼 Dashboard Admin
- ✅ Tổng quan hệ thống
- ✅ Quản lý sinh viên (CRUD)
- ✅ Quản lý cuộc thi (CRUD)
- ✅ Quản lý câu hỏi (CRUD)
- ✅ Import/Export Excel
- ✅ Xem kết quả thi
- ✅ Theo dõi real-time user online

## 🗂️ Cấu trúc thư mục

```
3-frontend/
├── src/
│   ├── components/          # React components
│   │   ├── AdminSidebar.tsx
│   │   ├── AdminOverview.tsx
│   │   ├── AdminStudents.tsx
│   │   ├── AdminExams.tsx
│   │   ├── AdminQuestions.tsx
│   │   ├── AdminRealtime.tsx
│   │   ├── StudentLogin.tsx
│   │   ├── StudentRegister.tsx
│   │   └── StudentDashboard.tsx
│   ├── lib/                 # Utilities
│   │   └── pgService.ts     # API service
│   ├── assets/              # Static assets
│   ├── App.tsx              # Main App component
│   ├── main.tsx             # Entry point
│   ├── index.css            # Global styles
│   ├── types.ts             # TypeScript types
│   ├── data.ts              # Static data
│   └── utils.ts             # Helper functions
├── index.html               # HTML template
├── package.json             # Dependencies
├── vite.config.ts           # Vite config
├── tsconfig.json            # TypeScript config
├── .env                     # Environment variables
└── README.md                # Tài liệu này
```

## 🎨 UI/UX

- **Design**: Modern, clean interface
- **Framework**: TailwindCSS
- **Icons**: Lucide React
- **Animations**: Framer Motion
- **Responsive**: Mobile-first design

## 🔌 API Integration

API calls được quản lý trong `src/lib/pgService.ts`:

```typescript
// Fetch students
const students = await db.students.getAll();

// Create exam
await db.exams.upsert(examData);

// Submit exam
await db.submissions.upsert(submissionData);
```

**API Base URL**: Config trong `vite.config.ts` proxy hoặc `.env`

## 🐛 Troubleshooting

### Lỗi kết nối API
```
Failed to fetch / Network Error
```
**Giải pháp**: 
- Kiểm tra backend đang chạy: `http://localhost:3001/api/health`
- Check proxy config trong `vite.config.ts`

### Trang trắng sau build
**Giải pháp**: 
- Clear browser cache
- Rebuild: `npm run build`
- Check console errors (F12)

### CORS Error
**Giải pháp**: 
- Backend cần enable CORS
- Check proxy settings trong `vite.config.ts`

### Hot reload không hoạt động
**Giải pháp**: 
```bash
# Clear Vite cache
rm -rf node_modules/.vite
npm run dev
```

## 📦 Build & Deploy

### Vercel
```bash
# Install Vercel CLI
npm install -g vercel

# Deploy
vercel --prod
```

### Netlify
```bash
# Build
npm run build

# Deploy thư mục dist/
# Hoặc connect GitHub repo trong Netlify dashboard
```

### GitHub Pages
```bash
# Build
npm run build

# Deploy (cần gh-pages package)
npm install -g gh-pages
gh-pages -d dist
```

### Nginx (VPS)
```nginx
server {
    listen 80;
    server_name yourdomain.com;
    root /var/www/hsvqnu-frontend/dist;
    index index.html;

    location / {
        try_files $uri $uri/ /index.html;
    }

    location /api {
        proxy_pass http://localhost:3001;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_cache_bypass $http_upgrade;
    }
}
```

## 🔒 Security

- ✅ Input validation
- ✅ XSS protection (React default)
- ✅ Secure password handling
- ⚠️ Add HTTPS for production
- ⚠️ Implement JWT token refresh
- ⚠️ Add CSP headers

## 📊 Performance

### Optimization Tips
1. **Code Splitting**: React.lazy() cho routes
2. **Image Optimization**: Use WebP format
3. **Bundle Analysis**: 
   ```bash
   npm run build -- --stats
   ```
4. **Lazy Loading**: Components và images
5. **CDN**: Host static assets trên CDN

### Lighthouse Score Target
- Performance: > 90
- Accessibility: > 90
- Best Practices: > 90
- SEO: > 90

## 📚 Dependencies

### Production
- **react**: UI library
- **react-dom**: React DOM renderer
- **lucide-react**: Icon library
- **motion**: Animation library

### Development
- **vite**: Build tool & dev server
- **tailwindcss**: CSS framework
- **typescript**: Type safety
- **@vitejs/plugin-react**: React plugin

## 🎯 Roadmap

- [ ] Add loading states
- [ ] Add error boundaries
- [ ] Implement PWA
- [ ] Add dark mode
- [ ] Add internationalization (i18n)
- [ ] Add E2E tests (Playwright)
- [ ] Add unit tests (Vitest)
- [ ] Optimize bundle size
- [ ] Add analytics

## 💡 Tips

1. **Dev**: Dùng React DevTools extension
2. **Debug**: Console log trong browser (F12)
3. **Network**: Check Network tab để xem API calls
4. **State**: Dùng React DevTools để inspect state
5. **Performance**: Dùng Lighthouse để analyze

## 📱 Browser Support

- ✅ Chrome/Edge >= 90
- ✅ Firefox >= 88
- ✅ Safari >= 14
- ❌ IE11 (Không hỗ trợ)

## 📞 Support

Nếu gặp vấn đề:
1. Check browser console (F12)
2. Verify backend running
3. Clear cache & rebuild
4. Check Network tab trong DevTools

## 📖 Tài liệu tham khảo

- React: https://react.dev/
- Vite: https://vitejs.dev/
- TailwindCSS: https://tailwindcss.com/
- TypeScript: https://www.typescriptlang.org/
