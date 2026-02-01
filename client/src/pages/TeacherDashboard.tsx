import { useAuth } from "@/_core/hooks/useAuth";
import { DashboardLayout } from "@/components/DashboardLayout";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { 
  Users, BookOpen, ClipboardCheck, Bell, Calendar, 
  GraduationCap, FileText, BarChart3 
} from "lucide-react";
import { useLocation } from "wouter";
import { trpc } from "@/lib/trpc";

export default function TeacherDashboard() {
  const { user, logout } = useAuth();
  const [, setLocation] = useLocation();

  const menuItems = [
    { label: "Dashboard", icon: BarChart3, href: "/teacher" },
    { label: "My Classes", icon: BookOpen, href: "/teacher/classes" },
    { label: "Attendance", icon: ClipboardCheck, href: "/teacher/attendance" },
    { label: "Exams", icon: FileText, href: "/teacher/exams" },
    { label: "Notices", icon: Bell, href: "/teacher/notices" },
    { label: "Calendar", icon: Calendar, href: "/teacher/calendar" },
  ];

  const { data: classes } = trpc.classes.getAll.useQuery();
  const { data: notices } = trpc.notices.getSchoolNotices.useQuery();

  return (
    <DashboardLayout
      user={user}
      onLogout={logout}
      menuItems={menuItems}
      title="Skoolint - Teacher Panel"
    >
      <div className="space-y-6" data-testid="teacher-dashboard">
        <div>
          <h1 className="text-3xl font-bold tracking-tight" style={{ fontFamily: 'Manrope, sans-serif' }}>
            Welcome, {user?.name || "Teacher"}
          </h1>
          <p className="text-muted-foreground mt-2">Manage your classes and students</p>
        </div>

        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
          <Card className="card-hover">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">My Classes</CardTitle>
              <BookOpen className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{classes?.length || 0}</div>
              <p className="text-xs text-muted-foreground">Assigned classes</p>
            </CardContent>
          </Card>

          <Card className="card-hover">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Students</CardTitle>
              <Users className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">0</div>
              <p className="text-xs text-muted-foreground">Total students</p>
            </CardContent>
          </Card>

          <Card className="card-hover">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Today's Attendance</CardTitle>
              <ClipboardCheck className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-amber-600">Pending</div>
              <p className="text-xs text-muted-foreground">Mark attendance</p>
            </CardContent>
          </Card>

          <Card className="card-hover">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Notices</CardTitle>
              <Bell className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{notices?.length || 0}</div>
              <p className="text-xs text-muted-foreground">Active notices</p>
            </CardContent>
          </Card>
        </div>

        <div className="grid gap-4 md:grid-cols-2">
          <Card>
            <CardHeader>
              <CardTitle>Quick Actions</CardTitle>
              <CardDescription>Common teaching tasks</CardDescription>
            </CardHeader>
            <CardContent className="space-y-2">
              <Button
                variant="outline"
                className="w-full justify-start"
                onClick={() => setLocation("/teacher/attendance")}
                data-testid="mark-attendance-btn"
              >
                <ClipboardCheck className="mr-2 h-4 w-4" />
                Mark Attendance
              </Button>
              <Button
                variant="outline"
                className="w-full justify-start"
                onClick={() => setLocation("/teacher/exams")}
                data-testid="enter-marks-btn"
              >
                <FileText className="mr-2 h-4 w-4" />
                Enter Exam Marks
              </Button>
              <Button
                variant="outline"
                className="w-full justify-start"
                onClick={() => setLocation("/teacher/classes")}
                data-testid="view-students-btn"
              >
                <Users className="mr-2 h-4 w-4" />
                View Students
              </Button>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Recent Notices</CardTitle>
              <CardDescription>School announcements</CardDescription>
            </CardHeader>
            <CardContent>
              {notices && notices.length > 0 ? (
                <div className="space-y-3">
                  {notices.slice(0, 3).map((notice: any) => (
                    <div key={notice.id} className="border-b pb-2 last:border-0">
                      <p className="font-medium text-sm">{notice.title}</p>
                      <p className="text-xs text-muted-foreground">
                        {new Date(notice.publishDate).toLocaleDateString()}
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
      </div>
    </DashboardLayout>
  );
}
