# Skoolint - School ERP Platform

## Overview
Skoolint is a comprehensive School ERP (Enterprise Resource Planning) platform designed to streamline school administrative operations. The platform provides a unified interface for managing students, classes, staff, attendance, fees, exams, and more.

## Features

### 🔐 Authentication
- JWT-based authentication system
- Password hashing with SHA-256
- Session management with secure cookies
- Role-based access control (Admin, Teacher, Student, Parent, Staff)
- Google Sign-In integration (Firebase Auth)

### 📊 Dashboard Modules

| Module | Status | Description |
|--------|--------|-------------|
| Dashboard | ✅ Complete | Overview with stats cards, quick actions |
| Students | ✅ Complete | Student records management, CRUD operations |
| Classes | ✅ Complete | Class and section management |
| Staff/Users | ✅ Complete | User management with role assignment |
| Notices | ✅ Complete | School announcements and notices |
| Subjects | ✅ Complete | Subject/course management |
| Attendance | 🔄 Placeholder | Track daily attendance |
| Fees | 🔄 Placeholder | Fee collection and management |
| Exams | 🔄 Placeholder | Exam scheduling and results |
| Library | 🔄 Placeholder | Book inventory and circulation |
| Transport | 🔄 Placeholder | School bus routes and tracking |
| Calendar | 🔄 Placeholder | Academic calendar and events |
| Settings | 🔄 Placeholder | System configuration |

### 👥 User Roles
- **Admin**: Full system access, can manage all modules
- **Teacher**: Access to attendance, exams, classes
- **Student**: View own records, attendance, results
- **Parent**: View child's information
- **Staff**: Limited administrative access

## Architecture

### Tech Stack
| Layer | Technology |
|-------|------------|
| Frontend | React 19.2, TypeScript, Vite 7 |
| UI Components | shadcn/ui, Radix UI, Tailwind CSS v4 |
| Routing | wouter v3.7.1 |
| State Management | TanStack Query (React Query) |
| API Layer | tRPC v11 |
| Backend | Express.js, Node.js |
| Database | In-memory store (MVP), MySQL/Drizzle ORM ready |
| Authentication | JWT (jose library), Firebase Auth |

### Project Structure
```
/app
├── client/                 # React frontend
│   ├── src/
│   │   ├── _core/         # Core hooks (useAuth)
│   │   ├── components/    # UI components
│   │   ├── pages/         # Page components
│   │   ├── contexts/      # React contexts
│   │   ├── hooks/         # Custom hooks
│   │   └── lib/           # Utilities (trpc, firebase)
│   └── index.html
├── server/                # Express backend
│   ├── _core/            # Core utilities
│   ├── auth.ts           # JWT authentication
│   ├── db.ts             # Database operations
│   ├── routers.ts        # tRPC routers
│   └── storage.ts        # File storage
├── shared/               # Shared types and constants
├── drizzle/              # Database schema
└── patches/              # Package patches
```

### API Architecture
- **tRPC** for type-safe API calls
- Procedures: publicProcedure, protectedProcedure, adminProcedure, teacherProcedure, staffProcedure
- SuperJSON for data serialization
- Batch HTTP link for efficient requests

## Workflow

### User Flow
1. User visits the application
2. If not authenticated, shown login/register page
3. After login, redirected to role-based dashboard:
   - Admin → `/admin`
   - Teacher/Staff → `/teacher`
   - Student/Parent → `/student`
4. Navigate using sidebar menu or tabs

### Data Flow
1. Frontend makes tRPC calls
2. Backend validates authentication via JWT cookie
3. Role-based middleware checks permissions
4. Database operations performed
5. Response returned with SuperJSON serialization

## Changes Made

### Issue Fixed: Blank Page After Login (2026-02-01)

**Problem**: After successful login and redirect to `/admin`, the page appeared completely blank.

**Root Cause**: 
- wouter v3 route pattern `:splat*` wasn't matching base paths like `/admin`
- Only matched paths like `/admin/something`

**Solution**:
1. Added explicit routes for base paths in App.tsx:
   ```tsx
   <Route path="/admin">
     <AdminDashboard />
   </Route>
   <Route path="/admin/:rest*">
     <AdminDashboard />
   </Route>
   ```
2. Added debugging console.log statements for route troubleshooting
3. Updated route parameter name from `:splat*` to `:rest*`

### Enhancement: Complete Tab Navigation (2026-02-01)

**Problem**: Sidebar items like Fees, Attendance, Exams, Library, Transport, Calendar, Settings didn't have corresponding tab content.

**Solution**:
1. Updated `PATH_TO_TAB` mapping to include all sidebar routes
2. Added TabsTrigger for all modules
3. Added TabsContent with placeholder cards for unimplemented modules

## Issue Areas

### Known Limitations
1. **In-Memory Database**: Data persists only during server runtime
2. **Placeholder Modules**: Attendance, Fees, Exams, Library, Transport, Calendar, Settings are placeholder UI only
3. **No Real-time Updates**: Uses polling, not WebSockets
4. **Single School**: No multi-tenant support

### Areas Needing Attention
- OAuth configuration warning on startup
- Firebase configuration required for Google Sign-In
- Database migration needed for production

## Environment Variables

### Backend (.env)
```
COOKIE_SECRET=your-secret-key
FIREBASE_PROJECT_ID=your-firebase-project
```

### Frontend
- Uses relative API paths (`/api/trpc`)

## Running the Application

### Development
```bash
pnpm install
pnpm run dev
```
Server runs on `http://localhost:3000`

### Production Build
```bash
pnpm run build
pnpm run start
```

## Default Credentials

| Role | Email | Password |
|------|-------|----------|
| Admin | admin@school.com | admin |

## Future Roadmap

1. **Phase 1**: Complete placeholder modules with full functionality
2. **Phase 2**: Add MySQL/PostgreSQL database persistence
3. **Phase 3**: Real-time features with WebSockets
4. **Phase 4**: Mobile responsive optimization
5. **Phase 5**: Multi-school/tenant support
6. **Phase 6**: Advanced reporting and analytics

---

*Last Updated: 2026-02-01*
*Version: 1.0.0*
