import { useState } from "react";
import { useAuth } from "@/_core/hooks/useAuth";
import { DashboardLayout } from "@/components/DashboardLayout";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { 
  Dialog, 
  DialogContent, 
  DialogDescription, 
  DialogHeader, 
  DialogTitle, 
  DialogTrigger,
  DialogFooter,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { 
  Users, BookOpen, DollarSign, Bell, BarChart3, 
  GraduationCap, UserPlus, Building2, ClipboardCheck,
  Calendar, Library, Bus, FileText, Settings, Plus,
  Search, Edit, Trash2, Eye, Loader2, UserCog
} from "lucide-react";
import { useLocation } from "wouter";
import { trpc } from "@/lib/trpc";
import { toast } from "sonner";

const PATH_TO_TAB: Record<string, string> = {
  overview: "overview",
  students: "students",
  classes: "classes",
  staff: "users",
  users: "users",
  notices: "notices",
  subjects: "subjects",
  attendance: "attendance",
  fees: "fees",
  exams: "exams",
  library: "library",
  transport: "transport",
  calendar: "calendar",
  settings: "settings",
};

export default function AdminDashboard() {
  const { user, logout } = useAuth();
  const [location, setLocation] = useLocation();
  const pathSection = location.replace(/^\/admin\/?/, "") || "overview";
  const activeTab = PATH_TO_TAB[pathSection] ?? "overview";
  const [searchTerm, setSearchTerm] = useState("");

  // Dialog states
  const [showAddStudent, setShowAddStudent] = useState(false);
  const [showAddClass, setShowAddClass] = useState(false);
  const [showAddUser, setShowAddUser] = useState(false);
  const [showAddNotice, setShowAddNotice] = useState(false);
  const [showAddSubject, setShowAddSubject] = useState(false);

  // Form states
  const [studentForm, setStudentForm] = useState({
    name: "", email: "", password: "", classId: "", rollNumber: "",
    dateOfBirth: "", gender: "male", fatherName: "", motherName: "",
    guardianPhone: "", address: "", admissionDate: new Date().toISOString().split('T')[0],
  });
  const [classForm, setClassForm] = useState({
    name: "", section: "", classNumber: "", capacity: "40",
    academicYear: "2024-2025",
  });
  const [userForm, setUserForm] = useState({
    name: "", email: "", password: "", role: "teacher", phone: "",
  });
  const [noticeForm, setNoticeForm] = useState({
    title: "", content: "", type: "school", classId: "",
  });
  const [subjectForm, setSubjectForm] = useState({
    name: "", code: "", description: "",
  });

  const menuItems = [
    { label: "Dashboard", icon: BarChart3, href: "/admin" },
    { label: "Students", icon: Users, href: "/admin/students" },
    { label: "Classes", icon: Building2, href: "/admin/classes" },
    { label: "Staff", icon: UserCog, href: "/admin/staff" },
    { label: "Attendance", icon: ClipboardCheck, href: "/admin/attendance" },
    { label: "Fees", icon: DollarSign, href: "/admin/fees" },
    { label: "Exams", icon: FileText, href: "/admin/exams" },
    { label: "Notices", icon: Bell, href: "/admin/notices" },
    { label: "Library", icon: Library, href: "/admin/library" },
    { label: "Transport", icon: Bus, href: "/admin/transport" },
    { label: "Calendar", icon: Calendar, href: "/admin/calendar" },
    { label: "Settings", icon: Settings, href: "/admin/settings" },
  ];

  // Queries
  const { data: stats, refetch: refetchStats } = trpc.dashboard.getStats.useQuery();
  const { data: students, refetch: refetchStudents } = trpc.students.getAll.useQuery();
  const { data: classes, refetch: refetchClasses } = trpc.classes.getAll.useQuery();
  const { data: users, refetch: refetchUsers } = trpc.users.getAll.useQuery();
  const { data: notices, refetch: refetchNotices } = trpc.notices.getAll.useQuery();
  const { data: subjects, refetch: refetchSubjects } = trpc.subjects.getAll.useQuery();

  // Mutations
  const createStudent = trpc.students.create.useMutation({
    onSuccess: () => {
      toast.success("Student added successfully");
      setShowAddStudent(false);
      refetchStudents();
      refetchStats();
      setStudentForm({
        name: "", email: "", password: "", classId: "", rollNumber: "",
        dateOfBirth: "", gender: "male", fatherName: "", motherName: "",
        guardianPhone: "", address: "", admissionDate: new Date().toISOString().split('T')[0],
      });
    },
    onError: (err) => toast.error(err.message),
  });

  const createClass = trpc.classes.create.useMutation({
    onSuccess: () => {
      toast.success("Class created successfully");
      setShowAddClass(false);
      refetchClasses();
      refetchStats();
      setClassForm({ name: "", section: "", classNumber: "", capacity: "40", academicYear: "2024-2025" });
    },
    onError: (err) => toast.error(err.message),
  });

  const createUser = trpc.users.create.useMutation({
    onSuccess: () => {
      toast.success("User created successfully");
      setShowAddUser(false);
      refetchUsers();
      setUserForm({ name: "", email: "", password: "", role: "teacher", phone: "" });
    },
    onError: (err) => toast.error(err.message),
  });

  const createNotice = trpc.notices.create.useMutation({
    onSuccess: () => {
      toast.success("Notice published successfully");
      setShowAddNotice(false);
      refetchNotices();
      setNoticeForm({ title: "", content: "", type: "school", classId: "" });
    },
    onError: (err) => toast.error(err.message),
  });

  const createSubject = trpc.subjects.create.useMutation({
    onSuccess: () => {
      toast.success("Subject created successfully");
      setShowAddSubject(false);
      refetchSubjects();
      setSubjectForm({ name: "", code: "", description: "" });
    },
    onError: (err) => toast.error(err.message),
  });

  const deleteStudent = trpc.students.delete.useMutation({
    onSuccess: () => {
      toast.success("Student deleted");
      refetchStudents();
      refetchStats();
    },
    onError: (err) => toast.error(err.message),
  });

  const deleteClass = trpc.classes.delete.useMutation({
    onSuccess: () => {
      toast.success("Class deleted");
      refetchClasses();
      refetchStats();
    },
    onError: (err) => toast.error(err.message),
  });

  const deleteNotice = trpc.notices.delete.useMutation({
    onSuccess: () => {
      toast.success("Notice deleted");
      refetchNotices();
    },
    onError: (err) => toast.error(err.message),
  });

  const handleAddStudent = () => {
    if (!studentForm.name || !studentForm.email || !studentForm.password || !studentForm.classId) {
      toast.error("Please fill all required fields");
      return;
    }
    createStudent.mutate({
      ...studentForm,
      classId: parseInt(studentForm.classId),
      gender: studentForm.gender as any,
    });
  };

  const handleAddClass = () => {
    if (!classForm.name || !classForm.section || !classForm.classNumber) {
      toast.error("Please fill all required fields");
      return;
    }
    createClass.mutate({
      ...classForm,
      capacity: parseInt(classForm.capacity),
    });
  };

  const handleAddUser = () => {
    if (!userForm.name || !userForm.email || !userForm.password) {
      toast.error("Please fill all required fields");
      return;
    }
    createUser.mutate({
      ...userForm,
      role: userForm.role as any,
    });
  };

  const handleAddNotice = () => {
    if (!noticeForm.title || !noticeForm.content) {
      toast.error("Please fill all required fields");
      return;
    }
    createNotice.mutate({
      ...noticeForm,
      type: noticeForm.type as any,
      classId: noticeForm.classId ? parseInt(noticeForm.classId) : undefined,
    });
  };

  const handleAddSubject = () => {
    if (!subjectForm.name || !subjectForm.code) {
      toast.error("Please fill all required fields");
      return;
    }
    createSubject.mutate(subjectForm);
  };

  const filteredStudents = students?.filter((s: any) => 
    s.studentId?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    searchTerm === ""
  );

  return (
    <DashboardLayout
      user={user}
      onLogout={logout}
      menuItems={menuItems}
      title="Skoolint - Admin"
    >
      <div className="space-y-6" data-testid="admin-dashboard">
        <div className="flex justify-between items-start">
          <div>
            <h1 className="text-3xl font-bold tracking-tight" style={{ fontFamily: 'Manrope, sans-serif' }}>
              Welcome, {user?.name || "Admin"}
            </h1>
            <p className="text-muted-foreground mt-2">Manage your school operations efficiently</p>
          </div>
          <div className="flex gap-2">
            <Button 
              onClick={() => setShowAddUser(true)}
              className="bg-[#1B3B5F] hover:bg-[#1B3B5F]/90"
              data-testid="add-user-btn"
            >
              <UserPlus className="mr-2 h-4 w-4" />
              Add User
            </Button>
          </div>
        </div>

        {/* Stats Cards */}
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
          <Card className="card-hover">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Total Students</CardTitle>
              <Users className="h-4 w-4 text-emerald-600" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{stats?.totalStudents || 0}</div>
              <p className="text-xs text-muted-foreground">Active students</p>
            </CardContent>
          </Card>

          <Card className="card-hover">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Classes</CardTitle>
              <Building2 className="h-4 w-4 text-blue-600" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{stats?.totalClasses || 0}</div>
              <p className="text-xs text-muted-foreground">Total classes</p>
            </CardContent>
          </Card>

          <Card className="card-hover">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Teachers</CardTitle>
              <GraduationCap className="h-4 w-4 text-purple-600" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{stats?.totalTeachers || 0}</div>
              <p className="text-xs text-muted-foreground">Active teachers</p>
            </CardContent>
          </Card>

          <Card className="card-hover">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Fees Collected</CardTitle>
              <DollarSign className="h-4 w-4 text-amber-600" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">₹{stats?.feesThisMonth?.toLocaleString() || 0}</div>
              <p className="text-xs text-muted-foreground">This month</p>
            </CardContent>
          </Card>
        </div>

        {/* Main Content Tabs – synced with URL so sidebar and tabs stay in sync */}
        <Tabs
          value={activeTab}
          onValueChange={(v) => setLocation(v === "overview" ? "/admin" : `/admin/${v}`)}
          className="space-y-4"
        >
          <TabsList className="bg-white border flex flex-wrap h-auto">
            <TabsTrigger value="overview" data-testid="overview-tab">Overview</TabsTrigger>
            <TabsTrigger value="students" data-testid="students-tab">Students</TabsTrigger>
            <TabsTrigger value="classes" data-testid="classes-tab">Classes</TabsTrigger>
            <TabsTrigger value="users" data-testid="users-tab">Users</TabsTrigger>
            <TabsTrigger value="attendance" data-testid="attendance-tab">Attendance</TabsTrigger>
            <TabsTrigger value="fees" data-testid="fees-tab">Fees</TabsTrigger>
            <TabsTrigger value="exams" data-testid="exams-tab">Exams</TabsTrigger>
            <TabsTrigger value="notices" data-testid="notices-tab">Notices</TabsTrigger>
            <TabsTrigger value="subjects" data-testid="subjects-tab">Subjects</TabsTrigger>
            <TabsTrigger value="library" data-testid="library-tab">Library</TabsTrigger>
            <TabsTrigger value="transport" data-testid="transport-tab">Transport</TabsTrigger>
            <TabsTrigger value="calendar" data-testid="calendar-tab">Calendar</TabsTrigger>
            <TabsTrigger value="settings" data-testid="settings-tab">Settings</TabsTrigger>
          </TabsList>

          {/* Overview Tab */}
          <TabsContent value="overview">
            <div className="grid gap-4 md:grid-cols-2">
              <Card>
                <CardHeader>
                  <CardTitle>Quick Actions</CardTitle>
                  <CardDescription>Common administrative tasks</CardDescription>
                </CardHeader>
                <CardContent className="grid grid-cols-2 gap-2">
                  <Button variant="outline" onClick={() => setShowAddStudent(true)} data-testid="quick-add-student">
                    <UserPlus className="mr-2 h-4 w-4" />
                    Add Student
                  </Button>
                  <Button variant="outline" onClick={() => setShowAddClass(true)} data-testid="quick-add-class">
                    <Building2 className="mr-2 h-4 w-4" />
                    Add Class
                  </Button>
                  <Button variant="outline" onClick={() => setShowAddNotice(true)} data-testid="quick-add-notice">
                    <Bell className="mr-2 h-4 w-4" />
                    Post Notice
                  </Button>
                  <Button variant="outline" onClick={() => setShowAddSubject(true)} data-testid="quick-add-subject">
                    <BookOpen className="mr-2 h-4 w-4" />
                    Add Subject
                  </Button>
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle>Recent Notices</CardTitle>
                  <CardDescription>Latest announcements</CardDescription>
                </CardHeader>
                <CardContent>
                  {notices && notices.length > 0 ? (
                    <div className="space-y-3">
                      {notices.slice(0, 3).map((notice: any) => (
                        <div key={notice.id} className="border-b pb-2 last:border-0">
                          <div className="flex items-center justify-between">
                            <p className="font-medium text-sm">{notice.title}</p>
                            <Badge variant="outline" className="text-xs">
                              {notice.type}
                            </Badge>
                          </div>
                          <p className="text-xs text-muted-foreground">
                            {new Date(notice.createdAt).toLocaleDateString()}
                          </p>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p className="text-sm text-muted-foreground">No notices yet</p>
                  )}
                </CardContent>
              </Card>
            </div>
          </TabsContent>

          {/* Students Tab */}
          <TabsContent value="students">
            <Card>
              <CardHeader>
                <div className="flex justify-between items-center">
                  <div>
                    <CardTitle>Students</CardTitle>
                    <CardDescription>Manage student records</CardDescription>
                  </div>
                  <div className="flex gap-2">
                    <div className="relative">
                      <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                      <Input 
                        placeholder="Search students..." 
                        className="pl-9 w-64"
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                        data-testid="search-students"
                      />
                    </div>
                    <Button onClick={() => setShowAddStudent(true)} data-testid="add-student-btn">
                      <Plus className="mr-2 h-4 w-4" />
                      Add Student
                    </Button>
                  </div>
                </div>
              </CardHeader>
              <CardContent>
                {filteredStudents && filteredStudents.length > 0 ? (
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Student ID</TableHead>
                        <TableHead>Roll No</TableHead>
                        <TableHead>Class</TableHead>
                        <TableHead>Admission Date</TableHead>
                        <TableHead>Status</TableHead>
                        <TableHead className="text-right">Actions</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {filteredStudents.map((student: any) => (
                        <TableRow key={student.id} className="table-row-hover">
                          <TableCell className="font-medium">{student.studentId}</TableCell>
                          <TableCell>{student.rollNumber || '-'}</TableCell>
                          <TableCell>
                            {classes?.find((c: any) => c.id === student.classId)?.name || '-'}
                          </TableCell>
                          <TableCell>{student.admissionDate}</TableCell>
                          <TableCell>
                            <Badge className={student.isActive ? 'bg-emerald-500' : 'bg-red-500'}>
                              {student.isActive ? 'Active' : 'Inactive'}
                            </Badge>
                          </TableCell>
                          <TableCell className="text-right">
                            <div className="flex justify-end gap-1">
                              <Button variant="ghost" size="icon">
                                <Eye className="h-4 w-4" />
                              </Button>
                              <Button variant="ghost" size="icon">
                                <Edit className="h-4 w-4" />
                              </Button>
                              <Button 
                                variant="ghost" 
                                size="icon" 
                                className="text-red-600"
                                onClick={() => deleteStudent.mutate({ id: student.id })}
                              >
                                <Trash2 className="h-4 w-4" />
                              </Button>
                            </div>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                ) : (
                  <div className="text-center py-8 text-muted-foreground">
                    <Users className="h-12 w-12 mx-auto mb-4 opacity-30" />
                    <p>No students found</p>
                    <Button className="mt-4" onClick={() => setShowAddStudent(true)}>
                      Add Your First Student
                    </Button>
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          {/* Classes Tab */}
          <TabsContent value="classes">
            <Card>
              <CardHeader>
                <div className="flex justify-between items-center">
                  <div>
                    <CardTitle>Classes</CardTitle>
                    <CardDescription>Manage classes and sections</CardDescription>
                  </div>
                  <Button onClick={() => setShowAddClass(true)} data-testid="add-class-btn">
                    <Plus className="mr-2 h-4 w-4" />
                    Add Class
                  </Button>
                </div>
              </CardHeader>
              <CardContent>
                {classes && classes.length > 0 ? (
                  <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                    {classes.map((cls: any) => (
                      <Card key={cls.id} className="card-hover">
                        <CardHeader className="pb-2">
                          <div className="flex justify-between items-start">
                            <div>
                              <CardTitle className="text-lg">{cls.name}</CardTitle>
                              <CardDescription>Section: {cls.section}</CardDescription>
                            </div>
                            <Badge variant="outline">{cls.academicYear}</Badge>
                          </div>
                        </CardHeader>
                        <CardContent>
                          <div className="flex justify-between text-sm text-muted-foreground mb-3">
                            <span>Class: {cls.classNumber}</span>
                            <span>Capacity: {cls.capacity}</span>
                          </div>
                          <div className="flex justify-end gap-1">
                            <Button variant="ghost" size="sm">
                              <Eye className="h-4 w-4 mr-1" />
                              View
                            </Button>
                            <Button 
                              variant="ghost" 
                              size="sm" 
                              className="text-red-600"
                              onClick={() => deleteClass.mutate({ id: cls.id })}
                            >
                              <Trash2 className="h-4 w-4 mr-1" />
                              Delete
                            </Button>
                          </div>
                        </CardContent>
                      </Card>
                    ))}
                  </div>
                ) : (
                  <div className="text-center py-8 text-muted-foreground">
                    <Building2 className="h-12 w-12 mx-auto mb-4 opacity-30" />
                    <p>No classes found</p>
                    <Button className="mt-4" onClick={() => setShowAddClass(true)}>
                      Create Your First Class
                    </Button>
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          {/* Users Tab */}
          <TabsContent value="users">
            <Card>
              <CardHeader>
                <div className="flex justify-between items-center">
                  <div>
                    <CardTitle>Users</CardTitle>
                    <CardDescription>Manage system users and roles</CardDescription>
                  </div>
                  <Button onClick={() => setShowAddUser(true)} data-testid="add-user-btn-tab">
                    <Plus className="mr-2 h-4 w-4" />
                    Add User
                  </Button>
                </div>
              </CardHeader>
              <CardContent>
                {users && users.length > 0 ? (
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Name</TableHead>
                        <TableHead>Email</TableHead>
                        <TableHead>Role</TableHead>
                        <TableHead>Status</TableHead>
                        <TableHead>Last Login</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {users.map((u: any) => (
                        <TableRow key={u.id} className="table-row-hover">
                          <TableCell className="font-medium">{u.name}</TableCell>
                          <TableCell>{u.email}</TableCell>
                          <TableCell>
                            <Badge className={
                              u.role === 'admin' ? 'bg-red-500' :
                              u.role === 'teacher' ? 'bg-blue-500' :
                              u.role === 'student' ? 'bg-emerald-500' :
                              'bg-purple-500'
                            }>
                              {u.role}
                            </Badge>
                          </TableCell>
                          <TableCell>
                            <Badge variant={u.isActive ? 'default' : 'destructive'}>
                              {u.isActive ? 'Active' : 'Inactive'}
                            </Badge>
                          </TableCell>
                          <TableCell>
                            {new Date(u.lastSignedIn).toLocaleDateString()}
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                ) : (
                  <p className="text-center py-8 text-muted-foreground">No users found</p>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          {/* Notices Tab */}
          <TabsContent value="notices">
            <Card>
              <CardHeader>
                <div className="flex justify-between items-center">
                  <div>
                    <CardTitle>Notices</CardTitle>
                    <CardDescription>School announcements and updates</CardDescription>
                  </div>
                  <Button onClick={() => setShowAddNotice(true)} data-testid="add-notice-btn">
                    <Plus className="mr-2 h-4 w-4" />
                    Post Notice
                  </Button>
                </div>
              </CardHeader>
              <CardContent>
                {notices && notices.length > 0 ? (
                  <div className="space-y-4">
                    {notices.map((notice: any) => (
                      <div key={notice.id} className="border rounded-lg p-4 hover:bg-slate-50 transition-colors">
                        <div className="flex justify-between items-start mb-2">
                          <div>
                            <h4 className="font-semibold">{notice.title}</h4>
                            <Badge variant="outline" className="mt-1">{notice.type}</Badge>
                          </div>
                          <div className="flex gap-1">
                            <Button variant="ghost" size="icon">
                              <Edit className="h-4 w-4" />
                            </Button>
                            <Button 
                              variant="ghost" 
                              size="icon" 
                              className="text-red-600"
                              onClick={() => deleteNotice.mutate({ id: notice.id })}
                            >
                              <Trash2 className="h-4 w-4" />
                            </Button>
                          </div>
                        </div>
                        <p className="text-sm text-muted-foreground line-clamp-2">{notice.content}</p>
                        <p className="text-xs text-muted-foreground mt-2">
                          Posted: {new Date(notice.createdAt).toLocaleDateString()}
                        </p>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="text-center py-8 text-muted-foreground">
                    <Bell className="h-12 w-12 mx-auto mb-4 opacity-30" />
                    <p>No notices found</p>
                    <Button className="mt-4" onClick={() => setShowAddNotice(true)}>
                      Post Your First Notice
                    </Button>
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          {/* Subjects Tab */}
          <TabsContent value="subjects">
            <Card>
              <CardHeader>
                <div className="flex justify-between items-center">
                  <div>
                    <CardTitle>Subjects</CardTitle>
                    <CardDescription>Manage school subjects</CardDescription>
                  </div>
                  <Button onClick={() => setShowAddSubject(true)} data-testid="add-subject-btn">
                    <Plus className="mr-2 h-4 w-4" />
                    Add Subject
                  </Button>
                </div>
              </CardHeader>
              <CardContent>
                {subjects && subjects.length > 0 ? (
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Code</TableHead>
                        <TableHead>Name</TableHead>
                        <TableHead>Description</TableHead>
                        <TableHead>Status</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {subjects.map((subject: any) => (
                        <TableRow key={subject.id} className="table-row-hover">
                          <TableCell className="font-mono">{subject.code}</TableCell>
                          <TableCell className="font-medium">{subject.name}</TableCell>
                          <TableCell className="text-muted-foreground">
                            {subject.description || '-'}
                          </TableCell>
                          <TableCell>
                            <Badge className={subject.isActive ? 'bg-emerald-500' : 'bg-red-500'}>
                              {subject.isActive ? 'Active' : 'Inactive'}
                            </Badge>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                ) : (
                  <div className="text-center py-8 text-muted-foreground">
                    <BookOpen className="h-12 w-12 mx-auto mb-4 opacity-30" />
                    <p>No subjects found</p>
                    <Button className="mt-4" onClick={() => setShowAddSubject(true)}>
                      Add Your First Subject
                    </Button>
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          {/* Attendance Tab */}
          <TabsContent value="attendance">
            <Card>
              <CardHeader className="flex flex-row items-center justify-between">
                <div>
                  <CardTitle>Attendance Management</CardTitle>
                  <CardDescription>Track and manage student attendance</CardDescription>
                </div>
              </CardHeader>
              <CardContent>
                <div className="text-center py-8 text-muted-foreground">
                  <ClipboardCheck className="h-12 w-12 mx-auto mb-4 opacity-30" />
                  <p>Attendance module coming soon</p>
                  <p className="text-sm mt-2">Track daily attendance, generate reports</p>
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          {/* Fees Tab */}
          <TabsContent value="fees">
            <Card>
              <CardHeader className="flex flex-row items-center justify-between">
                <div>
                  <CardTitle>Fee Management</CardTitle>
                  <CardDescription>Manage student fees and payments</CardDescription>
                </div>
              </CardHeader>
              <CardContent>
                <div className="text-center py-8 text-muted-foreground">
                  <DollarSign className="h-12 w-12 mx-auto mb-4 opacity-30" />
                  <p>Fee management module coming soon</p>
                  <p className="text-sm mt-2">Track payments, generate receipts, manage fee structures</p>
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          {/* Exams Tab */}
          <TabsContent value="exams">
            <Card>
              <CardHeader className="flex flex-row items-center justify-between">
                <div>
                  <CardTitle>Examination Management</CardTitle>
                  <CardDescription>Schedule exams and manage results</CardDescription>
                </div>
              </CardHeader>
              <CardContent>
                <div className="text-center py-8 text-muted-foreground">
                  <FileText className="h-12 w-12 mx-auto mb-4 opacity-30" />
                  <p>Exam management module coming soon</p>
                  <p className="text-sm mt-2">Create exam schedules, enter marks, generate report cards</p>
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          {/* Library Tab */}
          <TabsContent value="library">
            <Card>
              <CardHeader className="flex flex-row items-center justify-between">
                <div>
                  <CardTitle>Library Management</CardTitle>
                  <CardDescription>Manage books and library resources</CardDescription>
                </div>
              </CardHeader>
              <CardContent>
                <div className="text-center py-8 text-muted-foreground">
                  <Library className="h-12 w-12 mx-auto mb-4 opacity-30" />
                  <p>Library module coming soon</p>
                  <p className="text-sm mt-2">Manage book inventory, issue/return tracking</p>
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          {/* Transport Tab */}
          <TabsContent value="transport">
            <Card>
              <CardHeader className="flex flex-row items-center justify-between">
                <div>
                  <CardTitle>Transport Management</CardTitle>
                  <CardDescription>Manage school buses and routes</CardDescription>
                </div>
              </CardHeader>
              <CardContent>
                <div className="text-center py-8 text-muted-foreground">
                  <Bus className="h-12 w-12 mx-auto mb-4 opacity-30" />
                  <p>Transport module coming soon</p>
                  <p className="text-sm mt-2">Manage routes, assign students, track vehicles</p>
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          {/* Calendar Tab */}
          <TabsContent value="calendar">
            <Card>
              <CardHeader className="flex flex-row items-center justify-between">
                <div>
                  <CardTitle>Academic Calendar</CardTitle>
                  <CardDescription>View and manage school events</CardDescription>
                </div>
              </CardHeader>
              <CardContent>
                <div className="text-center py-8 text-muted-foreground">
                  <Calendar className="h-12 w-12 mx-auto mb-4 opacity-30" />
                  <p>Calendar module coming soon</p>
                  <p className="text-sm mt-2">Plan events, holidays, and academic schedule</p>
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          {/* Settings Tab */}
          <TabsContent value="settings">
            <Card>
              <CardHeader className="flex flex-row items-center justify-between">
                <div>
                  <CardTitle>System Settings</CardTitle>
                  <CardDescription>Configure application settings</CardDescription>
                </div>
              </CardHeader>
              <CardContent>
                <div className="text-center py-8 text-muted-foreground">
                  <Settings className="h-12 w-12 mx-auto mb-4 opacity-30" />
                  <p>Settings module coming soon</p>
                  <p className="text-sm mt-2">School profile, academic year, system preferences</p>
                </div>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>

        {/* Add Student Dialog */}
        <Dialog open={showAddStudent} onOpenChange={setShowAddStudent}>
          <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>Add New Student</DialogTitle>
              <DialogDescription>Enter student details to create a new admission</DialogDescription>
            </DialogHeader>
            <div className="grid gap-4 py-4">
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="student-name">Full Name *</Label>
                  <Input 
                    id="student-name"
                    value={studentForm.name}
                    onChange={(e) => setStudentForm({...studentForm, name: e.target.value})}
                    data-testid="student-name-input"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="student-email">Email *</Label>
                  <Input 
                    id="student-email"
                    type="email"
                    value={studentForm.email}
                    onChange={(e) => setStudentForm({...studentForm, email: e.target.value})}
                    data-testid="student-email-input"
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="student-password">Password *</Label>
                  <Input 
                    id="student-password"
                    type="password"
                    value={studentForm.password}
                    onChange={(e) => setStudentForm({...studentForm, password: e.target.value})}
                    data-testid="student-password-input"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="student-class">Class *</Label>
                  <Select value={studentForm.classId} onValueChange={(v) => setStudentForm({...studentForm, classId: v})}>
                    <SelectTrigger data-testid="student-class-select">
                      <SelectValue placeholder="Select class" />
                    </SelectTrigger>
                    <SelectContent>
                      {classes?.map((cls: any) => (
                        <SelectItem key={cls.id} value={cls.id.toString()}>{cls.name}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>
              <div className="grid grid-cols-3 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="student-roll">Roll Number</Label>
                  <Input 
                    id="student-roll"
                    value={studentForm.rollNumber}
                    onChange={(e) => setStudentForm({...studentForm, rollNumber: e.target.value})}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="student-dob">Date of Birth</Label>
                  <Input 
                    id="student-dob"
                    type="date"
                    value={studentForm.dateOfBirth}
                    onChange={(e) => setStudentForm({...studentForm, dateOfBirth: e.target.value})}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="student-gender">Gender</Label>
                  <Select value={studentForm.gender} onValueChange={(v) => setStudentForm({...studentForm, gender: v})}>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="male">Male</SelectItem>
                      <SelectItem value="female">Female</SelectItem>
                      <SelectItem value="other">Other</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="student-father">Father's Name</Label>
                  <Input 
                    id="student-father"
                    value={studentForm.fatherName}
                    onChange={(e) => setStudentForm({...studentForm, fatherName: e.target.value})}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="student-mother">Mother's Name</Label>
                  <Input 
                    id="student-mother"
                    value={studentForm.motherName}
                    onChange={(e) => setStudentForm({...studentForm, motherName: e.target.value})}
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="student-phone">Guardian Phone</Label>
                  <Input 
                    id="student-phone"
                    value={studentForm.guardianPhone}
                    onChange={(e) => setStudentForm({...studentForm, guardianPhone: e.target.value})}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="student-admission">Admission Date *</Label>
                  <Input 
                    id="student-admission"
                    type="date"
                    value={studentForm.admissionDate}
                    onChange={(e) => setStudentForm({...studentForm, admissionDate: e.target.value})}
                  />
                </div>
              </div>
              <div className="space-y-2">
                <Label htmlFor="student-address">Address</Label>
                <Input 
                  id="student-address"
                  value={studentForm.address}
                  onChange={(e) => setStudentForm({...studentForm, address: e.target.value})}
                />
              </div>
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setShowAddStudent(false)}>Cancel</Button>
              <Button 
                onClick={handleAddStudent}
                disabled={createStudent.isPending}
                data-testid="submit-student-btn"
              >
                {createStudent.isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                Add Student
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Add Class Dialog */}
        <Dialog open={showAddClass} onOpenChange={setShowAddClass}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Create New Class</DialogTitle>
              <DialogDescription>Set up a new class for the academic year</DialogDescription>
            </DialogHeader>
            <div className="grid gap-4 py-4">
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="class-name">Class Name *</Label>
                  <Input 
                    id="class-name"
                    placeholder="e.g., 10-A"
                    value={classForm.name}
                    onChange={(e) => setClassForm({...classForm, name: e.target.value})}
                    data-testid="class-name-input"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="class-section">Section *</Label>
                  <Input 
                    id="class-section"
                    placeholder="e.g., A, B, C"
                    value={classForm.section}
                    onChange={(e) => setClassForm({...classForm, section: e.target.value})}
                    data-testid="class-section-input"
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="class-number">Class Number *</Label>
                  <Input 
                    id="class-number"
                    placeholder="e.g., 10, 12"
                    value={classForm.classNumber}
                    onChange={(e) => setClassForm({...classForm, classNumber: e.target.value})}
                    data-testid="class-number-input"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="class-capacity">Capacity</Label>
                  <Input 
                    id="class-capacity"
                    type="number"
                    value={classForm.capacity}
                    onChange={(e) => setClassForm({...classForm, capacity: e.target.value})}
                  />
                </div>
              </div>
              <div className="space-y-2">
                <Label htmlFor="class-year">Academic Year</Label>
                <Select value={classForm.academicYear} onValueChange={(v) => setClassForm({...classForm, academicYear: v})}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="2024-2025">2024-2025</SelectItem>
                    <SelectItem value="2025-2026">2025-2026</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setShowAddClass(false)}>Cancel</Button>
              <Button 
                onClick={handleAddClass}
                disabled={createClass.isPending}
                data-testid="submit-class-btn"
              >
                {createClass.isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                Create Class
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Add User Dialog */}
        <Dialog open={showAddUser} onOpenChange={setShowAddUser}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Add New User</DialogTitle>
              <DialogDescription>Create a new user account with role assignment</DialogDescription>
            </DialogHeader>
            <div className="grid gap-4 py-4">
              <div className="space-y-2">
                <Label htmlFor="user-name">Full Name *</Label>
                <Input 
                  id="user-name"
                  value={userForm.name}
                  onChange={(e) => setUserForm({...userForm, name: e.target.value})}
                  data-testid="user-name-input"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="user-email">Email *</Label>
                <Input 
                  id="user-email"
                  type="email"
                  value={userForm.email}
                  onChange={(e) => setUserForm({...userForm, email: e.target.value})}
                  data-testid="user-email-input"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="user-password">Password *</Label>
                <Input 
                  id="user-password"
                  type="password"
                  value={userForm.password}
                  onChange={(e) => setUserForm({...userForm, password: e.target.value})}
                  data-testid="user-password-input"
                />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="user-role">Role *</Label>
                  <Select value={userForm.role} onValueChange={(v) => setUserForm({...userForm, role: v})}>
                    <SelectTrigger data-testid="user-role-select">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="admin">Admin</SelectItem>
                      <SelectItem value="teacher">Teacher</SelectItem>
                      <SelectItem value="student">Student</SelectItem>
                      <SelectItem value="parent">Parent</SelectItem>
                      <SelectItem value="staff">Staff</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="user-phone">Phone</Label>
                  <Input 
                    id="user-phone"
                    value={userForm.phone}
                    onChange={(e) => setUserForm({...userForm, phone: e.target.value})}
                  />
                </div>
              </div>
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setShowAddUser(false)}>Cancel</Button>
              <Button 
                onClick={handleAddUser}
                disabled={createUser.isPending}
                data-testid="submit-user-btn"
              >
                {createUser.isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                Create User
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Add Notice Dialog */}
        <Dialog open={showAddNotice} onOpenChange={setShowAddNotice}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Post New Notice</DialogTitle>
              <DialogDescription>Create an announcement for the school</DialogDescription>
            </DialogHeader>
            <div className="grid gap-4 py-4">
              <div className="space-y-2">
                <Label htmlFor="notice-title">Title *</Label>
                <Input 
                  id="notice-title"
                  value={noticeForm.title}
                  onChange={(e) => setNoticeForm({...noticeForm, title: e.target.value})}
                  data-testid="notice-title-input"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="notice-content">Content *</Label>
                <textarea 
                  id="notice-content"
                  className="w-full min-h-[100px] p-3 border rounded-lg resize-none"
                  value={noticeForm.content}
                  onChange={(e) => setNoticeForm({...noticeForm, content: e.target.value})}
                  data-testid="notice-content-input"
                />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="notice-type">Type</Label>
                  <Select value={noticeForm.type} onValueChange={(v) => setNoticeForm({...noticeForm, type: v})}>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="school">School-wide</SelectItem>
                      <SelectItem value="class">Class-specific</SelectItem>
                      <SelectItem value="teacher">Teachers Only</SelectItem>
                      <SelectItem value="parent">Parents Only</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                {noticeForm.type === 'class' && (
                  <div className="space-y-2">
                    <Label htmlFor="notice-class">Target Class</Label>
                    <Select value={noticeForm.classId} onValueChange={(v) => setNoticeForm({...noticeForm, classId: v})}>
                      <SelectTrigger>
                        <SelectValue placeholder="Select class" />
                      </SelectTrigger>
                      <SelectContent>
                        {classes?.map((cls: any) => (
                          <SelectItem key={cls.id} value={cls.id.toString()}>{cls.name}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                )}
              </div>
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setShowAddNotice(false)}>Cancel</Button>
              <Button 
                onClick={handleAddNotice}
                disabled={createNotice.isPending}
                data-testid="submit-notice-btn"
              >
                {createNotice.isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                Post Notice
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Add Subject Dialog */}
        <Dialog open={showAddSubject} onOpenChange={setShowAddSubject}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Add New Subject</DialogTitle>
              <DialogDescription>Create a new subject for the curriculum</DialogDescription>
            </DialogHeader>
            <div className="grid gap-4 py-4">
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="subject-name">Subject Name *</Label>
                  <Input 
                    id="subject-name"
                    placeholder="e.g., Mathematics"
                    value={subjectForm.name}
                    onChange={(e) => setSubjectForm({...subjectForm, name: e.target.value})}
                    data-testid="subject-name-input"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="subject-code">Subject Code *</Label>
                  <Input 
                    id="subject-code"
                    placeholder="e.g., MATH101"
                    value={subjectForm.code}
                    onChange={(e) => setSubjectForm({...subjectForm, code: e.target.value})}
                    data-testid="subject-code-input"
                  />
                </div>
              </div>
              <div className="space-y-2">
                <Label htmlFor="subject-description">Description</Label>
                <Input 
                  id="subject-description"
                  placeholder="Brief description of the subject"
                  value={subjectForm.description}
                  onChange={(e) => setSubjectForm({...subjectForm, description: e.target.value})}
                />
              </div>
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setShowAddSubject(false)}>Cancel</Button>
              <Button 
                onClick={handleAddSubject}
                disabled={createSubject.isPending}
                data-testid="submit-subject-btn"
              >
                {createSubject.isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                Add Subject
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>
    </DashboardLayout>
  );
}
