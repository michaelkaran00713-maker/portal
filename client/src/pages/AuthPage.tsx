import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { trpc } from "@/lib/trpc";
import { toast } from "sonner";
import { Loader2, GraduationCap, Shield, BookOpen, Users } from "lucide-react";
import { isFirebaseAuthAvailable, signInWithGoogle } from "@/lib/firebase";

export default function AuthPage() {
  const [activeTab, setActiveTab] = useState<"login" | "register">("login");
  const [isLoading, setIsLoading] = useState(false);

  // Login form state
  const [loginEmail, setLoginEmail] = useState("");
  const [loginPassword, setLoginPassword] = useState("");

  // Register form state
  const [regName, setRegName] = useState("");
  const [regEmail, setRegEmail] = useState("");
  const [regPassword, setRegPassword] = useState("");
  const [regConfirmPassword, setRegConfirmPassword] = useState("");
  const [regPhone, setRegPhone] = useState("");
  const [regRole, setRegRole] = useState<"student" | "teacher" | "parent" | "staff">("student");

  const utils = trpc.useUtils();
  
  const loginMutation = trpc.auth.login.useMutation({
    onSuccess: async (data) => {
      toast.success(`Welcome back, ${data.user.name}!`);
      await utils.auth.me.invalidate();
      // Force page reload to update auth state
      setTimeout(() => window.location.href = '/', 500);
    },
    onError: (error) => {
      toast.error(error.message || "Login failed");
    },
  });

  const registerMutation = trpc.auth.register.useMutation({
    onSuccess: async (data) => {
      toast.success(`Account created! Welcome, ${data.user.name}!`);
      await utils.auth.me.invalidate();
      // Force page reload to update auth state
      setTimeout(() => window.location.href = '/', 500);
    },
    onError: (error) => {
      toast.error(error.message || "Registration failed");
    },
  });

  const loginWithFirebaseMutation = trpc.auth.loginWithFirebase.useMutation({
    onSuccess: async (data) => {
      toast.success(`Welcome, ${data.user.name}!`);
      await utils.auth.me.invalidate();
      setTimeout(() => (window.location.href = "/"), 500);
    },
    onError: (error) => {
      toast.error(error.message || "Sign-in failed");
    },
  });

  const handleGoogleSignIn = async () => {
    if (!isFirebaseAuthAvailable()) {
      toast.error("Google Sign-In is not configured. Set VITE_FIREBASE_* in .env");
      return;
    }
    setIsLoading(true);
    try {
      const idToken = await signInWithGoogle();
      await loginWithFirebaseMutation.mutateAsync({ idToken });
    } catch (err) {
      // Only toast here for client errors (e.g. signInWithGoogle); server errors are handled in onError
      const isTrpcError = err && typeof err === "object" && "data" in err;
      if (!isTrpcError) {
        toast.error(err instanceof Error ? err.message : "Google Sign-In failed");
      }
    } finally {
      setIsLoading(false);
    }
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!loginEmail || !loginPassword) {
      toast.error("Please fill in all fields");
      return;
    }
    setIsLoading(true);
    try {
      await loginMutation.mutateAsync({ email: loginEmail, password: loginPassword });
    } finally {
      setIsLoading(false);
    }
  };

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!regName || !regEmail || !regPassword) {
      toast.error("Please fill in all required fields");
      return;
    }
    if (regPassword !== regConfirmPassword) {
      toast.error("Passwords do not match");
      return;
    }
    if (regPassword.length < 6) {
      toast.error("Password must be at least 6 characters");
      return;
    }
    setIsLoading(true);
    try {
      await registerMutation.mutateAsync({
        name: regName,
        email: regEmail,
        password: regPassword,
        phone: regPhone || undefined,
        role: regRole,
      });
    } finally {
      setIsLoading(false);
    }
  };

  const features = [
    { icon: GraduationCap, text: "Student Management" },
    { icon: BookOpen, text: "Academic Tracking" },
    { icon: Users, text: "Staff & HR" },
    { icon: Shield, text: "Secure & Encrypted" },
  ];

  return (
    <div className="min-h-screen grid grid-cols-1 lg:grid-cols-2">
      {/* Left Side - Hero Image & Branding */}
      <div 
        className="hidden lg:flex flex-col justify-between p-12 text-white relative overflow-hidden"
        style={{ backgroundColor: '#1B3B5F' }}
      >
        <div className="absolute inset-0 bg-gradient-to-br from-transparent to-black/20" />
        
        <div className="relative z-10">
          <div className="flex items-center gap-3 mb-2">
            <GraduationCap className="h-10 w-10" />
            <span className="text-2xl font-bold tracking-tight" style={{ fontFamily: 'Manrope, sans-serif' }}>
              Skoolint
            </span>
          </div>
          <p className="text-white/70 text-sm">Enterprise Resource Planning for Education</p>
        </div>

        <div className="relative z-10 space-y-8">
          <div>
            <h1 className="text-4xl font-bold mb-4" style={{ fontFamily: 'Manrope, sans-serif' }}>
              Streamline Your School Operations
            </h1>
            <p className="text-white/80 text-lg leading-relaxed max-w-md">
              A comprehensive platform to manage students, staff, academics, fees, and more - all in one place.
            </p>
          </div>

          <div className="grid grid-cols-2 gap-4">
            {features.map((feature, index) => (
              <div 
                key={index} 
                className="flex items-center gap-3 bg-white/10 rounded-lg p-4 backdrop-blur-sm"
              >
                <feature.icon className="h-5 w-5 text-emerald-400" />
                <span className="text-sm font-medium">{feature.text}</span>
              </div>
            ))}
          </div>
        </div>

        <div className="relative z-10 text-sm text-white/60">
          Supports CBSE, ICSE, and State Boards
        </div>

        {/* Decorative elements */}
        <div className="absolute -right-20 -bottom-20 w-80 h-80 bg-emerald-500/10 rounded-full blur-3xl" />
        <div className="absolute -left-10 top-1/4 w-60 h-60 bg-amber-500/10 rounded-full blur-3xl" />
      </div>

      {/* Right Side - Auth Forms */}
      <div className="flex items-center justify-center p-8 bg-slate-50">
        <div className="w-full max-w-md">
          <Card className="shadow-lg border-0">
            <CardHeader className="space-y-1 text-center pb-4">
              <div className="lg:hidden flex items-center justify-center gap-2 mb-4">
                <GraduationCap className="h-8 w-8 text-[#1B3B5F]" />
                <span className="text-xl font-bold text-[#1B3B5F]">Skoolint</span>
              </div>
              <CardTitle className="text-2xl font-bold" style={{ fontFamily: 'Manrope, sans-serif' }}>
                {activeTab === "login" ? "Welcome Back" : "Create Account"}
              </CardTitle>
              <CardDescription>
                {activeTab === "login" 
                  ? "Enter your credentials to access your account" 
                  : "Fill in your details to get started"}
              </CardDescription>
            </CardHeader>
            <CardContent>
              <Tabs value={activeTab} onValueChange={(v) => setActiveTab(v as "login" | "register")}>
                <TabsList className="grid w-full grid-cols-2 mb-6">
                  <TabsTrigger value="login" data-testid="login-tab">Sign In</TabsTrigger>
                  <TabsTrigger value="register" data-testid="register-tab">Sign Up</TabsTrigger>
                </TabsList>

                <TabsContent value="login">
                  <form onSubmit={handleLogin} className="space-y-4">
                    <div className="space-y-2">
                      <Label htmlFor="login-email">Email</Label>
                      <Input
                        id="login-email"
                        type="email"
                        placeholder="you@school.com"
                        value={loginEmail}
                        onChange={(e) => setLoginEmail(e.target.value)}
                        data-testid="login-email-input"
                        className="h-11"
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="login-password">Password</Label>
                      <Input
                        id="login-password"
                        type="password"
                        placeholder="Enter your password"
                        value={loginPassword}
                        onChange={(e) => setLoginPassword(e.target.value)}
                        data-testid="login-password-input"
                        className="h-11"
                      />
                    </div>
                    <Button 
                      type="submit" 
                      className="w-full h-11 bg-[#1B3B5F] hover:bg-[#1B3B5F]/90"
                      disabled={isLoading}
                      data-testid="login-submit-btn"
                    >
                      {isLoading ? (
                        <>
                          <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                          Signing in...
                        </>
                      ) : (
                        "Sign In"
                      )}
                    </Button>
                    {isFirebaseAuthAvailable() && (
                      <>
                        <div className="relative my-4">
                          <div className="absolute inset-0 flex items-center">
                            <span className="w-full border-t" />
                          </div>
                          <div className="relative flex justify-center text-xs uppercase">
                            <span className="bg-card px-2 text-muted-foreground">Or</span>
                          </div>
                        </div>
                        <Button
                          type="button"
                          variant="outline"
                          className="w-full h-11"
                          disabled={isLoading}
                          onClick={handleGoogleSignIn}
                          data-testid="google-signin-btn"
                        >
                          {isLoading ? (
                            <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                          ) : (
                            <svg className="mr-2 h-4 w-4" viewBox="0 0 24 24">
                              <path
                                fill="currentColor"
                                d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                              />
                              <path
                                fill="currentColor"
                                d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                              />
                              <path
                                fill="currentColor"
                                d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
                              />
                              <path
                                fill="currentColor"
                                d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
                              />
                            </svg>
                          )}
                          Sign in with Google
                        </Button>
                      </>
                    )}
                  </form>
                  
                  <div className="mt-6 p-4 bg-slate-100 rounded-lg">
                    <p className="text-xs text-muted-foreground mb-2">Demo Admin Account:</p>
                    <p className="text-sm font-mono">Email: admin@school.com</p>
                    <p className="text-sm font-mono">Password: admin</p>
                  </div>
                </TabsContent>

                <TabsContent value="register">
                  <form onSubmit={handleRegister} className="space-y-4">
                    <div className="space-y-2">
                      <Label htmlFor="reg-name">Full Name *</Label>
                      <Input
                        id="reg-name"
                        placeholder="John Doe"
                        value={regName}
                        onChange={(e) => setRegName(e.target.value)}
                        data-testid="register-name-input"
                        className="h-11"
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="reg-email">Email *</Label>
                      <Input
                        id="reg-email"
                        type="email"
                        placeholder="you@school.com"
                        value={regEmail}
                        onChange={(e) => setRegEmail(e.target.value)}
                        data-testid="register-email-input"
                        className="h-11"
                      />
                    </div>
                    <div className="grid grid-cols-2 gap-4">
                      <div className="space-y-2">
                        <Label htmlFor="reg-password">Password *</Label>
                        <Input
                          id="reg-password"
                          type="password"
                          placeholder="Min 6 characters"
                          value={regPassword}
                          onChange={(e) => setRegPassword(e.target.value)}
                          data-testid="register-password-input"
                          className="h-11"
                        />
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor="reg-confirm">Confirm *</Label>
                        <Input
                          id="reg-confirm"
                          type="password"
                          placeholder="Confirm password"
                          value={regConfirmPassword}
                          onChange={(e) => setRegConfirmPassword(e.target.value)}
                          data-testid="register-confirm-input"
                          className="h-11"
                        />
                      </div>
                    </div>
                    <div className="grid grid-cols-2 gap-4">
                      <div className="space-y-2">
                        <Label htmlFor="reg-phone">Phone</Label>
                        <Input
                          id="reg-phone"
                          placeholder="9876543210"
                          value={regPhone}
                          onChange={(e) => setRegPhone(e.target.value)}
                          data-testid="register-phone-input"
                          className="h-11"
                        />
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor="reg-role">Role *</Label>
                        <Select value={regRole} onValueChange={(v) => setRegRole(v as any)}>
                          <SelectTrigger className="h-11" data-testid="register-role-select">
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="student">Student</SelectItem>
                            <SelectItem value="teacher">Teacher</SelectItem>
                            <SelectItem value="parent">Parent</SelectItem>
                            <SelectItem value="staff">Staff</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                    </div>
                    <Button 
                      type="submit" 
                      className="w-full h-11 bg-[#1B3B5F] hover:bg-[#1B3B5F]/90"
                      disabled={isLoading}
                      data-testid="register-submit-btn"
                    >
                      {isLoading ? (
                        <>
                          <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                          Creating account...
                        </>
                      ) : (
                        "Create Account"
                      )}
                    </Button>
                  </form>
                </TabsContent>
              </Tabs>
            </CardContent>
          </Card>

          <p className="text-center text-sm text-muted-foreground mt-6">
            By continuing, you agree to our Terms of Service and Privacy Policy
          </p>
        </div>
      </div>
    </div>
  );
}
