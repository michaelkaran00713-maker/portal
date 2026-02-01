import { Toaster } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import NotFound from "@/pages/NotFound";
import { Route, Switch, useLocation } from "wouter";
import ErrorBoundary from "./components/ErrorBoundary";
import { ThemeProvider } from "./contexts/ThemeContext";
import AuthPage from "./pages/AuthPage";
import AdminDashboard from "./pages/AdminDashboard";
import TeacherDashboard from "./pages/TeacherDashboard";
import StudentDashboard from "./pages/StudentDashboard";
import { useAuth } from "./_core/hooks/useAuth";
import { useEffect } from "react";
import { Loader2, GraduationCap } from "lucide-react";

function RedirectToDashboard({ role }: { role: string }) {
  const [, setLocation] = useLocation();
  useEffect(() => {
    if (role === "admin") setLocation("/admin");
    else if (role === "teacher" || role === "staff") setLocation("/teacher");
    else if (role === "student" || role === "parent") setLocation("/student");
    else setLocation("/admin");
  }, [role, setLocation]);
  return (
    <div className="flex flex-col items-center justify-center min-h-screen bg-slate-50 gap-4">
      <Loader2 className="w-8 h-8 animate-spin text-[#1B3B5F]" />
      <p className="text-muted-foreground">Loading...</p>
    </div>
  );
}

function AppRouter() {
  const { user, loading } = useAuth();
  const [location] = useLocation();

  console.log("[AppRouter] loading:", loading, "user:", user?.email, "location:", location);

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-screen bg-slate-50 gap-4">
        <GraduationCap className="h-12 w-12 text-[#1B3B5F]" />
        <Loader2 className="w-8 h-8 animate-spin text-[#1B3B5F]" />
        <p className="text-muted-foreground">Loading...</p>
      </div>
    );
  }

  // Logged-in: dashboard routes (nested paths like /admin/students); redirect / to role base path
  if (user) {
    console.log("[AppRouter] User logged in, rendering dashboard routes");
    return (
      <Switch>
        <Route path="/admin/:rest*">
          <AdminDashboard />
        </Route>
        <Route path="/admin">
          <AdminDashboard />
        </Route>
        <Route path="/teacher/:rest*">
          <TeacherDashboard />
        </Route>
        <Route path="/teacher">
          <TeacherDashboard />
        </Route>
        <Route path="/student/:rest*">
          <StudentDashboard />
        </Route>
        <Route path="/student">
          <StudentDashboard />
        </Route>
        <Route path="/">
          <RedirectToDashboard role={user.role} />
        </Route>
      </Switch>
    );
  }

  // Public routes
  return (
    <Switch>
      <Route path="/" component={AuthPage} />
      <Route path="/login" component={AuthPage} />
      <Route path="/register" component={AuthPage} />
      <Route path="/404" component={NotFound} />
      <Route component={AuthPage} />
    </Switch>
  );
}

function App() {
  return (
    <ErrorBoundary>
      <ThemeProvider defaultTheme="light">
        <TooltipProvider>
          <Toaster 
            position="top-right"
            richColors
            closeButton
          />
          <AppRouter />
        </TooltipProvider>
      </ThemeProvider>
    </ErrorBoundary>
  );
}

export default App;
