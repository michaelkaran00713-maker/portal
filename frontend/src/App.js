import { useState, useEffect, createContext, useContext } from "react";
import "@/App.css";
import "@/index.css";
import { BrowserRouter, Routes, Route, Navigate, useNavigate, useLocation } from "react-router-dom";
import axios from "axios";

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL || "";
const API = `${BACKEND_URL}/api/trpc`;

// Configure axios defaults
axios.defaults.withCredentials = true;

// Auth Context
const AuthContext = createContext(null);

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth must be used within AuthProvider");
  }
  return context;
};

// Auth Provider Component
const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  const checkAuth = async () => {
    try {
      const response = await axios.get(`${API}/auth.me`);
      const userData = response.data?.result?.data?.json;
      setUser(userData);
    } catch (error) {
      console.error("Auth check failed:", error);
      setUser(null);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    checkAuth();
  }, []);

  const login = async (email, password) => {
    const response = await axios.post(`${API}/auth.login`, {
      json: { email, password }
    });
    const data = response.data?.result?.data?.json;
    if (data?.success) {
      await checkAuth();
      return data;
    }
    throw new Error("Login failed");
  };

  const register = async (name, email, password, role = "student") => {
    const response = await axios.post(`${API}/auth.register`, {
      json: { name, email, password, role }
    });
    const data = response.data?.result?.data?.json;
    if (data?.success) {
      await checkAuth();
      return data;
    }
    throw new Error("Registration failed");
  };

  const logout = async () => {
    await axios.post(`${API}/auth.logout`, {});
    setUser(null);
  };

  return (
    <AuthContext.Provider value={{ user, loading, login, register, logout, refresh: checkAuth }}>
      {children}
    </AuthContext.Provider>
  );
};

// Login Page Component
const LoginPage = () => {
  const [isLogin, setIsLogin] = useState(true);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [name, setName] = useState("");
  const [error, setError] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const { login, register } = useAuth();
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setIsLoading(true);

    try {
      if (isLogin) {
        await login(email, password);
      } else {
        await register(name, email, password);
      }
      navigate("/admin");
    } catch (err) {
      setError(err.response?.data?.detail || err.message || "Authentication failed");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900">
      <div className="w-full max-w-md p-8">
        <div className="bg-white/10 backdrop-blur-lg rounded-2xl shadow-2xl p-8 border border-white/20">
          <div className="text-center mb-8">
            <div className="w-16 h-16 bg-gradient-to-br from-blue-500 to-purple-600 rounded-xl mx-auto mb-4 flex items-center justify-center">
              <svg className="w-8 h-8 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 14l9-5-9-5-9 5 9 5z" />
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 14l9-5-9-5-9 5 9 5z" />
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 14v7" />
              </svg>
            </div>
            <h1 className="text-3xl font-bold text-white">Skoolint</h1>
            <p className="text-slate-400 mt-2">School ERP Platform</p>
          </div>

          <div className="flex mb-6 bg-white/5 rounded-lg p-1">
            <button
              onClick={() => setIsLogin(true)}
              className={`flex-1 py-2 px-4 rounded-md text-sm font-medium transition-all ${
                isLogin ? "bg-white text-slate-900" : "text-slate-400 hover:text-white"
              }`}
            >
              Sign In
            </button>
            <button
              onClick={() => setIsLogin(false)}
              className={`flex-1 py-2 px-4 rounded-md text-sm font-medium transition-all ${
                !isLogin ? "bg-white text-slate-900" : "text-slate-400 hover:text-white"
              }`}
            >
              Sign Up
            </button>
          </div>

          {error && (
            <div className="mb-4 p-3 bg-red-500/20 border border-red-500/50 rounded-lg text-red-300 text-sm">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            {!isLogin && (
              <div>
                <label className="block text-sm font-medium text-slate-300 mb-1">Full Name</label>
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full px-4 py-3 bg-white/5 border border-white/10 rounded-lg text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  placeholder="Enter your name"
                  required={!isLogin}
                />
              </div>
            )}
            <div>
              <label className="block text-sm font-medium text-slate-300 mb-1">Email</label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                data-testid="login-email-input"
                className="w-full px-4 py-3 bg-white/5 border border-white/10 rounded-lg text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                placeholder="admin@school.com"
                required
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-300 mb-1">Password</label>
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                data-testid="login-password-input"
                className="w-full px-4 py-3 bg-white/5 border border-white/10 rounded-lg text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                placeholder="Enter password"
                required
              />
            </div>
            <button
              type="submit"
              disabled={isLoading}
              data-testid="login-submit-btn"
              className="w-full py-3 px-4 bg-gradient-to-r from-blue-500 to-purple-600 text-white font-medium rounded-lg hover:from-blue-600 hover:to-purple-700 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 focus:ring-offset-slate-900 disabled:opacity-50 disabled:cursor-not-allowed transition-all"
            >
              {isLoading ? "Please wait..." : (isLogin ? "Sign In" : "Create Account")}
            </button>
          </form>

          <div className="mt-6 p-4 bg-blue-500/10 border border-blue-500/30 rounded-lg">
            <p className="text-sm text-blue-300 font-medium mb-1">Demo Credentials:</p>
            <p className="text-xs text-slate-400">Email: admin@school.com</p>
            <p className="text-xs text-slate-400">Password: admin</p>
          </div>
        </div>
      </div>
    </div>
  );
};

// Dashboard Layout Component
const DashboardLayout = ({ children }) => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const menuItems = [
    { label: "Dashboard", icon: "📊", path: "/admin" },
    { label: "Students", icon: "👨‍🎓", path: "/admin/students" },
    { label: "Classes", icon: "🏫", path: "/admin/classes" },
    { label: "Staff", icon: "👥", path: "/admin/staff" },
    { label: "Attendance", icon: "📋", path: "/admin/attendance" },
    { label: "Fees", icon: "💰", path: "/admin/fees" },
    { label: "Exams", icon: "📝", path: "/admin/exams" },
    { label: "Notices", icon: "📢", path: "/admin/notices" },
    { label: "Library", icon: "📚", path: "/admin/library" },
    { label: "Transport", icon: "🚌", path: "/admin/transport" },
    { label: "Calendar", icon: "📅", path: "/admin/calendar" },
    { label: "Settings", icon: "⚙️", path: "/admin/settings" },
  ];

  const handleLogout = async () => {
    await logout();
    navigate("/");
  };

  return (
    <div className="min-h-screen bg-slate-50 flex">
      {/* Sidebar */}
      <aside className="w-64 bg-slate-900 text-white flex flex-col">
        <div className="p-6 border-b border-slate-700">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-gradient-to-br from-blue-500 to-purple-600 rounded-lg flex items-center justify-center">
              <span className="text-xl">🎓</span>
            </div>
            <div>
              <h1 className="text-lg font-bold">Skoolint</h1>
              <p className="text-xs text-slate-400">School ERP</p>
            </div>
          </div>
        </div>
        
        <nav className="flex-1 p-4 space-y-1 overflow-y-auto">
          {menuItems.map((item) => (
            <button
              key={item.path}
              onClick={() => navigate(item.path)}
              data-testid={`nav-${item.label.toLowerCase()}`}
              className={`w-full flex items-center gap-3 px-4 py-3 rounded-lg text-left transition-all ${
                location.pathname === item.path
                  ? "bg-blue-600 text-white"
                  : "text-slate-300 hover:bg-slate-800 hover:text-white"
              }`}
            >
              <span>{item.icon}</span>
              <span className="text-sm font-medium">{item.label}</span>
            </button>
          ))}
        </nav>

        <div className="p-4 border-t border-slate-700">
          <div className="flex items-center gap-3 mb-3">
            <div className="w-10 h-10 bg-slate-700 rounded-full flex items-center justify-center">
              <span className="text-lg">👤</span>
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-medium truncate">{user?.name}</p>
              <p className="text-xs text-slate-400 uppercase">{user?.role}</p>
            </div>
          </div>
          <button
            onClick={handleLogout}
            data-testid="logout-btn"
            className="w-full py-2 px-4 bg-slate-800 hover:bg-slate-700 rounded-lg text-sm text-slate-300 transition-all"
          >
            Sign Out
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 overflow-auto">
        {children}
      </main>
    </div>
  );
};

// Stats Card Component
const StatsCard = ({ title, value, icon, color }) => (
  <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6">
    <div className="flex items-center justify-between">
      <div>
        <p className="text-sm text-slate-500 font-medium">{title}</p>
        <p className="text-3xl font-bold text-slate-900 mt-1">{value}</p>
      </div>
      <div className={`w-12 h-12 ${color} rounded-xl flex items-center justify-center text-2xl`}>
        {icon}
      </div>
    </div>
  </div>
);

// Admin Dashboard Component
const AdminDashboard = () => {
  const [stats, setStats] = useState({ totalStudents: 0, totalClasses: 0, totalTeachers: 0, feesThisMonth: 0 });
  const [students, setStudents] = useState([]);
  const [classes, setClasses] = useState([]);
  const [users, setUsers] = useState([]);
  const [notices, setNotices] = useState([]);
  const [activeTab, setActiveTab] = useState("overview");
  const [showAddStudent, setShowAddStudent] = useState(false);
  const [showAddClass, setShowAddClass] = useState(false);
  const [showAddUser, setShowAddUser] = useState(false);
  const [showAddNotice, setShowAddNotice] = useState(false);
  const location = useLocation();

  // Form states
  const [studentForm, setStudentForm] = useState({ name: "", email: "", password: "", classId: "", rollNumber: "", gender: "male" });
  const [classForm, setClassForm] = useState({ name: "", section: "A", classNumber: "", capacity: 40 });
  const [userForm, setUserForm] = useState({ name: "", email: "", password: "", role: "teacher" });
  const [noticeForm, setNoticeForm] = useState({ title: "", content: "", type: "school" });

  // Determine active tab from URL
  useEffect(() => {
    const path = location.pathname.split("/").pop();
    const tabMap = {
      admin: "overview",
      students: "students",
      classes: "classes",
      staff: "users",
      notices: "notices",
      attendance: "attendance",
      fees: "fees",
      exams: "exams",
      library: "library",
      transport: "transport",
      calendar: "calendar",
      settings: "settings",
    };
    setActiveTab(tabMap[path] || "overview");
  }, [location]);

  // Fetch data
  useEffect(() => {
    const fetchData = async () => {
      try {
        const [statsRes, studentsRes, classesRes, usersRes, noticesRes] = await Promise.all([
          axios.get(`${API}/dashboard.getStats`),
          axios.get(`${API}/students.getAll`),
          axios.get(`${API}/classes.getAll`),
          axios.get(`${API}/users.getAll`),
          axios.get(`${API}/notices.getAll`),
        ]);
        
        setStats(statsRes.data?.result?.data?.json || {});
        setStudents(studentsRes.data?.result?.data?.json || []);
        setClasses(classesRes.data?.result?.data?.json || []);
        setUsers(usersRes.data?.result?.data?.json || []);
        setNotices(noticesRes.data?.result?.data?.json || []);
      } catch (error) {
        console.error("Error fetching data:", error);
      }
    };
    fetchData();
  }, []);

  const handleAddStudent = async (e) => {
    e.preventDefault();
    try {
      await axios.post(`${API}/students.create`, { json: studentForm });
      setShowAddStudent(false);
      setStudentForm({ name: "", email: "", password: "", classId: "", rollNumber: "", gender: "male" });
      // Refresh students
      const res = await axios.get(`${API}/students.getAll`);
      setStudents(res.data?.result?.data?.json || []);
    } catch (error) {
      alert(error.response?.data?.detail || "Failed to add student");
    }
  };

  const handleAddClass = async (e) => {
    e.preventDefault();
    try {
      await axios.post(`${API}/classes.create`, { json: classForm });
      setShowAddClass(false);
      setClassForm({ name: "", section: "A", classNumber: "", capacity: 40 });
      // Refresh classes
      const res = await axios.get(`${API}/classes.getAll`);
      setClasses(res.data?.result?.data?.json || []);
    } catch (error) {
      alert(error.response?.data?.detail || "Failed to add class");
    }
  };

  const handleAddUser = async (e) => {
    e.preventDefault();
    try {
      await axios.post(`${API}/users.create`, { json: userForm });
      setShowAddUser(false);
      setUserForm({ name: "", email: "", password: "", role: "teacher" });
      // Refresh users
      const res = await axios.get(`${API}/users.getAll`);
      setUsers(res.data?.result?.data?.json || []);
    } catch (error) {
      alert(error.response?.data?.detail || "Failed to add user");
    }
  };

  const handleAddNotice = async (e) => {
    e.preventDefault();
    try {
      await axios.post(`${API}/notices.create`, { json: noticeForm });
      setShowAddNotice(false);
      setNoticeForm({ title: "", content: "", type: "school" });
      // Refresh notices
      const res = await axios.get(`${API}/notices.getAll`);
      setNotices(res.data?.result?.data?.json || []);
    } catch (error) {
      alert(error.response?.data?.detail || "Failed to add notice");
    }
  };

  const tabs = [
    { id: "overview", label: "Overview" },
    { id: "students", label: "Students" },
    { id: "classes", label: "Classes" },
    { id: "users", label: "Users" },
    { id: "attendance", label: "Attendance" },
    { id: "fees", label: "Fees" },
    { id: "exams", label: "Exams" },
    { id: "notices", label: "Notices" },
    { id: "library", label: "Library" },
    { id: "transport", label: "Transport" },
    { id: "calendar", label: "Calendar" },
    { id: "settings", label: "Settings" },
  ];

  return (
    <DashboardLayout>
      <div className="p-6">
        {/* Header */}
        <div className="flex items-center justify-between mb-6">
          <div>
            <h1 className="text-2xl font-bold text-slate-900">Dashboard</h1>
            <p className="text-slate-500">Welcome back! Here's your school overview.</p>
          </div>
          <button
            onClick={() => setShowAddUser(true)}
            className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-all"
          >
            Add User
          </button>
        </div>

        {/* Tabs */}
        <div className="bg-white rounded-lg border border-slate-200 mb-6 overflow-x-auto">
          <div className="flex p-1">
            {tabs.map((tab) => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                data-testid={`${tab.id}-tab`}
                className={`px-4 py-2 text-sm font-medium rounded-md whitespace-nowrap transition-all ${
                  activeTab === tab.id
                    ? "bg-blue-600 text-white"
                    : "text-slate-600 hover:bg-slate-100"
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        {/* Overview Tab */}
        {activeTab === "overview" && (
          <div className="space-y-6">
            {/* Stats Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
              <StatsCard title="Total Students" value={stats.totalStudents} icon="👨‍🎓" color="bg-blue-100" />
              <StatsCard title="Classes" value={stats.totalClasses} icon="🏫" color="bg-green-100" />
              <StatsCard title="Teachers" value={stats.totalTeachers} icon="👨‍🏫" color="bg-purple-100" />
              <StatsCard title="Fees Collected" value={`₹${stats.feesThisMonth}`} icon="💰" color="bg-yellow-100" />
            </div>

            {/* Quick Actions */}
            <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6">
              <h2 className="text-lg font-semibold text-slate-900 mb-4">Quick Actions</h2>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                <button onClick={() => setShowAddStudent(true)} className="p-4 bg-blue-50 hover:bg-blue-100 rounded-lg text-center transition-all">
                  <span className="text-2xl mb-2 block">➕</span>
                  <span className="text-sm font-medium text-slate-700">Add Student</span>
                </button>
                <button onClick={() => setShowAddClass(true)} className="p-4 bg-green-50 hover:bg-green-100 rounded-lg text-center transition-all">
                  <span className="text-2xl mb-2 block">🏫</span>
                  <span className="text-sm font-medium text-slate-700">Add Class</span>
                </button>
                <button onClick={() => setShowAddNotice(true)} className="p-4 bg-purple-50 hover:bg-purple-100 rounded-lg text-center transition-all">
                  <span className="text-2xl mb-2 block">📢</span>
                  <span className="text-sm font-medium text-slate-700">Post Notice</span>
                </button>
                <button onClick={() => setActiveTab("exams")} className="p-4 bg-yellow-50 hover:bg-yellow-100 rounded-lg text-center transition-all">
                  <span className="text-2xl mb-2 block">📝</span>
                  <span className="text-sm font-medium text-slate-700">Add Exam</span>
                </button>
              </div>
            </div>

            {/* Recent Notices */}
            <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6">
              <h2 className="text-lg font-semibold text-slate-900 mb-4">Recent Notices</h2>
              {notices.length === 0 ? (
                <p className="text-slate-500 text-center py-8">No notices yet</p>
              ) : (
                <div className="space-y-3">
                  {notices.slice(0, 5).map((notice) => (
                    <div key={notice.id} className="p-4 bg-slate-50 rounded-lg">
                      <h3 className="font-medium text-slate-900">{notice.title}</h3>
                      <p className="text-sm text-slate-500 mt-1">{notice.content}</p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {/* Students Tab */}
        {activeTab === "students" && (
          <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6">
            <div className="flex items-center justify-between mb-6">
              <div>
                <h2 className="text-lg font-semibold text-slate-900">Students</h2>
                <p className="text-slate-500">Manage student records</p>
              </div>
              <button onClick={() => setShowAddStudent(true)} className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700">
                Add Student
              </button>
            </div>
            {students.length === 0 ? (
              <div className="text-center py-12">
                <span className="text-4xl mb-4 block">👨‍🎓</span>
                <p className="text-slate-500">No students found</p>
                <button onClick={() => setShowAddStudent(true)} className="mt-4 text-blue-600 hover:underline">
                  Add your first student
                </button>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead>
                    <tr className="border-b border-slate-200">
                      <th className="text-left py-3 px-4 text-sm font-medium text-slate-500">ID</th>
                      <th className="text-left py-3 px-4 text-sm font-medium text-slate-500">Student ID</th>
                      <th className="text-left py-3 px-4 text-sm font-medium text-slate-500">Roll No</th>
                      <th className="text-left py-3 px-4 text-sm font-medium text-slate-500">Class</th>
                      <th className="text-left py-3 px-4 text-sm font-medium text-slate-500">Gender</th>
                    </tr>
                  </thead>
                  <tbody>
                    {students.map((student) => (
                      <tr key={student.id} className="border-b border-slate-100 hover:bg-slate-50">
                        <td className="py-3 px-4">{student.id}</td>
                        <td className="py-3 px-4">{student.studentId}</td>
                        <td className="py-3 px-4">{student.rollNumber || "-"}</td>
                        <td className="py-3 px-4">{student.classId}</td>
                        <td className="py-3 px-4 capitalize">{student.gender}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}

        {/* Classes Tab */}
        {activeTab === "classes" && (
          <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6">
            <div className="flex items-center justify-between mb-6">
              <div>
                <h2 className="text-lg font-semibold text-slate-900">Classes</h2>
                <p className="text-slate-500">Manage classes and sections</p>
              </div>
              <button onClick={() => setShowAddClass(true)} className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700">
                Add Class
              </button>
            </div>
            {classes.length === 0 ? (
              <div className="text-center py-12">
                <span className="text-4xl mb-4 block">🏫</span>
                <p className="text-slate-500">No classes found</p>
                <button onClick={() => setShowAddClass(true)} className="mt-4 text-blue-600 hover:underline">
                  Add your first class
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {classes.map((cls) => (
                  <div key={cls.id} className="p-4 border border-slate-200 rounded-lg hover:shadow-md transition-all">
                    <h3 className="font-semibold text-slate-900">{cls.name} - {cls.section}</h3>
                    <p className="text-sm text-slate-500">Class {cls.classNumber}</p>
                    <p className="text-sm text-slate-500">Capacity: {cls.capacity}</p>
                    <p className="text-sm text-slate-500">{cls.academicYear}</p>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Users/Staff Tab */}
        {activeTab === "users" && (
          <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6">
            <div className="flex items-center justify-between mb-6">
              <div>
                <h2 className="text-lg font-semibold text-slate-900">Staff & Users</h2>
                <p className="text-slate-500">Manage staff and user accounts</p>
              </div>
              <button onClick={() => setShowAddUser(true)} className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700">
                Add User
              </button>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="border-b border-slate-200">
                    <th className="text-left py-3 px-4 text-sm font-medium text-slate-500">Name</th>
                    <th className="text-left py-3 px-4 text-sm font-medium text-slate-500">Email</th>
                    <th className="text-left py-3 px-4 text-sm font-medium text-slate-500">Role</th>
                    <th className="text-left py-3 px-4 text-sm font-medium text-slate-500">Status</th>
                  </tr>
                </thead>
                <tbody>
                  {users.map((user) => (
                    <tr key={user.id} className="border-b border-slate-100 hover:bg-slate-50">
                      <td className="py-3 px-4 font-medium">{user.name}</td>
                      <td className="py-3 px-4 text-slate-500">{user.email}</td>
                      <td className="py-3 px-4">
                        <span className={`px-2 py-1 text-xs rounded-full ${
                          user.role === "admin" ? "bg-purple-100 text-purple-700" :
                          user.role === "teacher" ? "bg-blue-100 text-blue-700" :
                          "bg-green-100 text-green-700"
                        }`}>
                          {user.role}
                        </span>
                      </td>
                      <td className="py-3 px-4">
                        <span className={`px-2 py-1 text-xs rounded-full ${
                          user.isActive ? "bg-green-100 text-green-700" : "bg-red-100 text-red-700"
                        }`}>
                          {user.isActive ? "Active" : "Inactive"}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* Notices Tab */}
        {activeTab === "notices" && (
          <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6">
            <div className="flex items-center justify-between mb-6">
              <div>
                <h2 className="text-lg font-semibold text-slate-900">Notices</h2>
                <p className="text-slate-500">School announcements and notices</p>
              </div>
              <button onClick={() => setShowAddNotice(true)} className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700">
                Post Notice
              </button>
            </div>
            {notices.length === 0 ? (
              <div className="text-center py-12">
                <span className="text-4xl mb-4 block">📢</span>
                <p className="text-slate-500">No notices yet</p>
                <button onClick={() => setShowAddNotice(true)} className="mt-4 text-blue-600 hover:underline">
                  Post your first notice
                </button>
              </div>
            ) : (
              <div className="space-y-4">
                {notices.map((notice) => (
                  <div key={notice.id} className="p-4 border border-slate-200 rounded-lg">
                    <div className="flex items-start justify-between">
                      <div>
                        <h3 className="font-semibold text-slate-900">{notice.title}</h3>
                        <p className="text-slate-500 mt-1">{notice.content}</p>
                      </div>
                      <span className={`px-2 py-1 text-xs rounded-full ${
                        notice.type === "urgent" ? "bg-red-100 text-red-700" : "bg-blue-100 text-blue-700"
                      }`}>
                        {notice.type}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Placeholder Tabs */}
        {["attendance", "fees", "exams", "library", "transport", "calendar", "settings"].includes(activeTab) && (
          <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-12 text-center">
            <span className="text-5xl mb-4 block">🚧</span>
            <h2 className="text-xl font-semibold text-slate-900 capitalize">{activeTab} Module</h2>
            <p className="text-slate-500 mt-2">This module is coming soon</p>
          </div>
        )}

        {/* Add Student Modal */}
        {showAddStudent && (
          <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
            <div className="bg-white rounded-xl p-6 w-full max-w-md max-h-[90vh] overflow-y-auto">
              <h2 className="text-xl font-semibold mb-4">Add New Student</h2>
              <form onSubmit={handleAddStudent} className="space-y-4">
                <input type="text" placeholder="Full Name" value={studentForm.name} onChange={(e) => setStudentForm({...studentForm, name: e.target.value})} className="w-full px-4 py-2 border rounded-lg" required />
                <input type="email" placeholder="Email" value={studentForm.email} onChange={(e) => setStudentForm({...studentForm, email: e.target.value})} className="w-full px-4 py-2 border rounded-lg" required />
                <input type="password" placeholder="Password" value={studentForm.password} onChange={(e) => setStudentForm({...studentForm, password: e.target.value})} className="w-full px-4 py-2 border rounded-lg" required />
                <select value={studentForm.classId} onChange={(e) => setStudentForm({...studentForm, classId: e.target.value})} className="w-full px-4 py-2 border rounded-lg" required>
                  <option value="">Select Class</option>
                  {classes.map((cls) => (
                    <option key={cls.id} value={cls.id}>{cls.name} - {cls.section}</option>
                  ))}
                </select>
                <input type="text" placeholder="Roll Number" value={studentForm.rollNumber} onChange={(e) => setStudentForm({...studentForm, rollNumber: e.target.value})} className="w-full px-4 py-2 border rounded-lg" />
                <select value={studentForm.gender} onChange={(e) => setStudentForm({...studentForm, gender: e.target.value})} className="w-full px-4 py-2 border rounded-lg">
                  <option value="male">Male</option>
                  <option value="female">Female</option>
                  <option value="other">Other</option>
                </select>
                <div className="flex gap-3">
                  <button type="button" onClick={() => setShowAddStudent(false)} className="flex-1 py-2 border rounded-lg hover:bg-slate-50">Cancel</button>
                  <button type="submit" className="flex-1 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700">Add Student</button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* Add Class Modal */}
        {showAddClass && (
          <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
            <div className="bg-white rounded-xl p-6 w-full max-w-md">
              <h2 className="text-xl font-semibold mb-4">Add New Class</h2>
              <form onSubmit={handleAddClass} className="space-y-4">
                <input type="text" placeholder="Class Name (e.g., Grade 10)" value={classForm.name} onChange={(e) => setClassForm({...classForm, name: e.target.value})} className="w-full px-4 py-2 border rounded-lg" required />
                <input type="text" placeholder="Class Number (e.g., 10)" value={classForm.classNumber} onChange={(e) => setClassForm({...classForm, classNumber: e.target.value})} className="w-full px-4 py-2 border rounded-lg" required />
                <select value={classForm.section} onChange={(e) => setClassForm({...classForm, section: e.target.value})} className="w-full px-4 py-2 border rounded-lg">
                  <option value="A">Section A</option>
                  <option value="B">Section B</option>
                  <option value="C">Section C</option>
                  <option value="D">Section D</option>
                </select>
                <input type="number" placeholder="Capacity" value={classForm.capacity} onChange={(e) => setClassForm({...classForm, capacity: parseInt(e.target.value)})} className="w-full px-4 py-2 border rounded-lg" />
                <div className="flex gap-3">
                  <button type="button" onClick={() => setShowAddClass(false)} className="flex-1 py-2 border rounded-lg hover:bg-slate-50">Cancel</button>
                  <button type="submit" className="flex-1 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700">Add Class</button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* Add User Modal */}
        {showAddUser && (
          <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
            <div className="bg-white rounded-xl p-6 w-full max-w-md">
              <h2 className="text-xl font-semibold mb-4">Add New User</h2>
              <form onSubmit={handleAddUser} className="space-y-4">
                <input type="text" placeholder="Full Name" value={userForm.name} onChange={(e) => setUserForm({...userForm, name: e.target.value})} className="w-full px-4 py-2 border rounded-lg" required />
                <input type="email" placeholder="Email" value={userForm.email} onChange={(e) => setUserForm({...userForm, email: e.target.value})} className="w-full px-4 py-2 border rounded-lg" required />
                <input type="password" placeholder="Password" value={userForm.password} onChange={(e) => setUserForm({...userForm, password: e.target.value})} className="w-full px-4 py-2 border rounded-lg" required />
                <select value={userForm.role} onChange={(e) => setUserForm({...userForm, role: e.target.value})} className="w-full px-4 py-2 border rounded-lg">
                  <option value="teacher">Teacher</option>
                  <option value="staff">Staff</option>
                  <option value="admin">Admin</option>
                </select>
                <div className="flex gap-3">
                  <button type="button" onClick={() => setShowAddUser(false)} className="flex-1 py-2 border rounded-lg hover:bg-slate-50">Cancel</button>
                  <button type="submit" className="flex-1 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700">Add User</button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* Add Notice Modal */}
        {showAddNotice && (
          <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
            <div className="bg-white rounded-xl p-6 w-full max-w-md">
              <h2 className="text-xl font-semibold mb-4">Post New Notice</h2>
              <form onSubmit={handleAddNotice} className="space-y-4">
                <input type="text" placeholder="Notice Title" value={noticeForm.title} onChange={(e) => setNoticeForm({...noticeForm, title: e.target.value})} className="w-full px-4 py-2 border rounded-lg" required />
                <textarea placeholder="Notice Content" value={noticeForm.content} onChange={(e) => setNoticeForm({...noticeForm, content: e.target.value})} className="w-full px-4 py-2 border rounded-lg h-32" required />
                <select value={noticeForm.type} onChange={(e) => setNoticeForm({...noticeForm, type: e.target.value})} className="w-full px-4 py-2 border rounded-lg">
                  <option value="school">School</option>
                  <option value="class">Class</option>
                  <option value="urgent">Urgent</option>
                </select>
                <div className="flex gap-3">
                  <button type="button" onClick={() => setShowAddNotice(false)} className="flex-1 py-2 border rounded-lg hover:bg-slate-50">Cancel</button>
                  <button type="submit" className="flex-1 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700">Post Notice</button>
                </div>
              </form>
            </div>
          </div>
        )}
      </div>
    </DashboardLayout>
  );
};

// Protected Route Component
const ProtectedRoute = ({ children }) => {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50">
        <div className="text-center">
          <div className="w-16 h-16 border-4 border-blue-600 border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
          <p className="text-slate-500">Loading...</p>
        </div>
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/" replace />;
  }

  return children;
};

// Main App Component
function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<LoginPage />} />
          <Route
            path="/admin/*"
            element={
              <ProtectedRoute>
                <AdminDashboard />
              </ProtectedRoute>
            }
          />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}

export default App;
