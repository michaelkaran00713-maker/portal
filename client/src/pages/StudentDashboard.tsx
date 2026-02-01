import { useAuth } from "@/_core/hooks/useAuth";
import { DashboardLayout } from "@/components/DashboardLayout";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { 
  BookOpen, ClipboardCheck, Bell, Calendar, 
  GraduationCap, CreditCard, Library, Bus, BarChart3
} from "lucide-react";
import { useLocation } from "wouter";
import { trpc } from "@/lib/trpc";

export default function StudentDashboard() {
  const { user, logout } = useAuth();
  const [, setLocation] = useLocation();

  const menuItems = [
    { label: "Dashboard", icon: BarChart3, href: "/student" },
    { label: "Attendance", icon: ClipboardCheck, href: "/student/attendance" },
    { label: "Exams", icon: GraduationCap, href: "/student/exams" },
    { label: "Fees", icon: CreditCard, href: "/student/fees" },
    { label: "Library", icon: Library, href: "/student/library" },
    { label: "Notices", icon: Bell, href: "/student/notices" },
    { label: "Calendar", icon: Calendar, href: "/student/calendar" },
  ];

  const { data: notices } = trpc.notices.getSchoolNotices.useQuery();
  const { data: notifications } = trpc.notifications.getMyNotifications.useQuery();
  const { data: myBooks } = trpc.library.getMyBooks.useQuery();

  const unreadNotifications = notifications?.filter((n: any) => !n.isRead).length || 0;

  return (
    <DashboardLayout
      user={user}
      onLogout={logout}
      menuItems={menuItems}
      title="Skoolint - Student Portal"
    >
      <div className="space-y-6" data-testid="student-dashboard">
        <div className="flex justify-between items-start">
          <div>
            <h1 className="text-3xl font-bold tracking-tight" style={{ fontFamily: 'Manrope, sans-serif' }}>
              Welcome, {user?.name || "Student"}
            </h1>
            <p className="text-muted-foreground mt-2">Track your academic progress</p>
          </div>
          {unreadNotifications > 0 && (
            <Badge className="bg-red-500 hover:bg-red-600">
              {unreadNotifications} new notifications
            </Badge>
          )}
        </div>

        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
          <Card className="card-hover">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Attendance</CardTitle>
              <ClipboardCheck className="h-4 w-4 text-emerald-600" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-emerald-600">--</div>
              <p className="text-xs text-muted-foreground">This month</p>
            </CardContent>
          </Card>

          <Card className="card-hover">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Exam Results</CardTitle>
              <GraduationCap className="h-4 w-4 text-blue-600" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">--</div>
              <p className="text-xs text-muted-foreground">Latest exam</p>
            </CardContent>
          </Card>

          <Card className="card-hover">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Fee Status</CardTitle>
              <CreditCard className="h-4 w-4 text-amber-600" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-emerald-600">Paid</div>
              <p className="text-xs text-muted-foreground">Current term</p>
            </CardContent>
          </Card>

          <Card className="card-hover">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Library</CardTitle>
              <Library className="h-4 w-4 text-purple-600" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{myBooks?.length || 0}</div>
              <p className="text-xs text-muted-foreground">Books issued</p>
            </CardContent>
          </Card>
        </div>

        <div className="grid gap-4 md:grid-cols-2">
          <Card>
            <CardHeader>
              <CardTitle>Quick Access</CardTitle>
              <CardDescription>Important resources</CardDescription>
            </CardHeader>
            <CardContent className="space-y-2">
              <Button
                variant="outline"
                className="w-full justify-start"
                onClick={() => setLocation("/student/attendance")}
                data-testid="view-attendance-btn"
              >
                <ClipboardCheck className="mr-2 h-4 w-4" />
                View Attendance
              </Button>
              <Button
                variant="outline"
                className="w-full justify-start"
                onClick={() => setLocation("/student/exams")}
                data-testid="view-results-btn"
              >
                <GraduationCap className="mr-2 h-4 w-4" />
                View Results
              </Button>
              <Button
                variant="outline"
                className="w-full justify-start"
                onClick={() => setLocation("/student/fees")}
                data-testid="view-fees-btn"
              >
                <CreditCard className="mr-2 h-4 w-4" />
                Fee Details
              </Button>
              <Button
                variant="outline"
                className="w-full justify-start"
                onClick={() => setLocation("/student/library")}
                data-testid="view-library-btn"
              >
                <Library className="mr-2 h-4 w-4" />
                Library
              </Button>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Notifications</CardTitle>
              <CardDescription>Recent updates</CardDescription>
            </CardHeader>
            <CardContent>
              {notifications && notifications.length > 0 ? (
                <div className="space-y-3">
                  {notifications.slice(0, 4).map((notif: any) => (
                    <div 
                      key={notif.id} 
                      className={`border-b pb-2 last:border-0 ${!notif.isRead ? 'bg-blue-50/50 -mx-2 px-2 rounded' : ''}`}
                    >
                      <div className="flex items-center gap-2">
                        <p className="font-medium text-sm">{notif.title}</p>
                        {!notif.isRead && (
                          <span className="w-2 h-2 bg-blue-500 rounded-full" />
                        )}
                      </div>
                      <p className="text-xs text-muted-foreground line-clamp-1">
                        {notif.message}
                      </p>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-sm text-muted-foreground">No notifications</p>
              )}
            </CardContent>
          </Card>
        </div>

        <Card>
          <CardHeader>
            <CardTitle>School Notices</CardTitle>
            <CardDescription>Important announcements</CardDescription>
          </CardHeader>
          <CardContent>
            {notices && notices.length > 0 ? (
              <div className="grid gap-4 md:grid-cols-2">
                {notices.slice(0, 4).map((notice: any) => (
                  <div 
                    key={notice.id} 
                    className="p-4 border rounded-lg hover:bg-slate-50 transition-colors"
                  >
                    <h4 className="font-medium">{notice.title}</h4>
                    <p className="text-sm text-muted-foreground mt-1 line-clamp-2">
                      {notice.content}
                    </p>
                    <p className="text-xs text-muted-foreground mt-2">
                      {new Date(notice.publishDate).toLocaleDateString()}
                    </p>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-sm text-muted-foreground">No notices available</p>
            )}
          </CardContent>
        </Card>
      </div>
    </DashboardLayout>
  );
}
