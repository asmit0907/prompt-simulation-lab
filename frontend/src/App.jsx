import React, { useState, useEffect } from "react";
import { SCENARIOS } from "./scenarios";
import {
  Sparkles,
  Send,
  RefreshCw,
  AlertCircle,
  CheckCircle2,
  XCircle,
  Copy,
  Check,
  Flame,
  Award,
  HelpCircle,
  FileText,
  Target,
  Database,
  ArrowRight,
  ChevronDown,
  Sun,
  Moon
} from "lucide-react";

export default function App() {
  const [selectedScenario, setSelectedScenario] = useState(SCENARIOS[0]);
  const [userPrompt, setUserPrompt] = useState("");
  const [isEvaluating, setIsEvaluating] = useState(false);
  const [evaluationResult, setEvaluationResult] = useState(null);
  const [errorMessage, setErrorMessage] = useState(null);
  const [copied, setCopied] = useState(false);

  // Authentication State
  const [token, setToken] = useState(() => localStorage.getItem("prompt_lab_token") || null);
  const [isAuthenticated, setIsAuthenticated] = useState(() => !!localStorage.getItem("prompt_lab_token"));
  const [emailInput, setEmailInput] = useState("");
  const [otpInput, setOtpInput] = useState("");
  const [otpSent, setOtpSent] = useState(false);
  const [isSendingOtp, setIsSendingOtp] = useState(false);
  const [isVerifyingOtp, setIsVerifyingOtp] = useState(false);
  const [authError, setAuthError] = useState(null);
  const [resendTimer, setResendTimer] = useState(0);

  // Theme management: defaults to dark mode
  const [isDarkMode, setIsDarkMode] = useState(() => {
    const saved = localStorage.getItem("theme");
    return saved ? saved === "dark" : true;
  });

  useEffect(() => {
    localStorage.setItem("theme", isDarkMode ? "dark" : "light");
  }, [isDarkMode]);

  // Expiry Resend Countdown timer
  useEffect(() => {
    let timer;
    if (resendTimer > 0) {
      timer = setInterval(() => {
        setResendTimer((prev) => prev - 1);
      }, 1000);
    }
    return () => clearInterval(timer);
  }, [resendTimer]);

  // Reset evaluation status when scenario changes
  const handleScenarioChange = (e) => {
    const scenario = SCENARIOS.find((s) => s.id === e.target.value);
    setSelectedScenario(scenario);
    setUserPrompt("");
    setEvaluationResult(null);
    setErrorMessage(null);
  };

  const loadSamplePrompt = (type) => {
    setUserPrompt(selectedScenario.samplePrompts[type]);
    setEvaluationResult(null);
    setErrorMessage(null);
  };

  const handleSendOtp = async (e) => {
    e.preventDefault();
    if (!emailInput || !emailInput.includes("@")) {
      setAuthError("Please enter a valid email address.");
      return;
    }
    setIsSendingOtp(true);
    setAuthError(null);
    try {
      const backendUrl = import.meta.env.VITE_BACKEND_URL || "http://localhost:5000";
      const response = await fetch(`${backendUrl}/api/auth/send-otp`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: emailInput })
      });
      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || "Failed to send verification code.");
      }
      setOtpSent(true);
      setResendTimer(60);
      if (data.isMock) {
        setAuthError(`[DEV NOTICE] Mock OTP code has been printed to the backend console logs.`);
      }
    } catch (err) {
      console.error(err);
      setAuthError(err.message || "Something went wrong.");
    } finally {
      setIsSendingOtp(false);
    }
  };

  const handleVerifyOtp = async (e) => {
    e.preventDefault();
    if (!otpInput || otpInput.trim().length !== 6) {
      setAuthError("Please enter the 6-digit verification code.");
      return;
    }
    setIsVerifyingOtp(true);
    setAuthError(null);
    try {
      const backendUrl = import.meta.env.VITE_BACKEND_URL || "http://localhost:5000";
      const response = await fetch(`${backendUrl}/api/auth/verify-otp`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: emailInput, otp: otpInput })
      });
      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || "Verification failed.");
      }
      localStorage.setItem("prompt_lab_token", data.token);
      localStorage.setItem("prompt_lab_email", data.email);
      setToken(data.token);
      setIsAuthenticated(true);
      setOtpSent(false);
      setOtpInput("");
    } catch (err) {
      console.error(err);
      setAuthError(err.message || "Verification failed. Please try again.");
    } finally {
      setIsVerifyingOtp(false);
    }
  };

  const handleLogout = () => {
    localStorage.removeItem("prompt_lab_token");
    localStorage.removeItem("prompt_lab_email");
    setToken(null);
    setIsAuthenticated(false);
    setEmailInput("");
    setOtpSent(false);
    setAuthError(null);
    setEvaluationResult(null);
  };

  const handleEvaluate = async () => {
    if (!userPrompt.trim()) {
      setErrorMessage("Please write, edit, or select a sample prompt to evaluate.");
      return;
    }
    setIsEvaluating(true);
    setErrorMessage(null);
    setEvaluationResult(null);

    try {
      const backendUrl = import.meta.env.VITE_BACKEND_URL || "http://localhost:5000";
      const response = await fetch(`${backendUrl}/api/evaluate`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Authorization": `Bearer ${token}`
        },
        body: JSON.stringify({
          userPrompt,
          scenarioId: selectedScenario.id,
        }),
      });

      if (response.status === 401) {
        handleLogout();
        throw new Error("Your session has expired. Please log in again.");
      }

      if (!response.ok) {
        const errData = await response.json().catch(() => ({}));
        throw new Error(errData.error || "Failed to contact evaluation server. Make sure the backend server is running.");
      }

      const data = await response.json();
      setEvaluationResult(data);

      // Scroll smoothly to results
      setTimeout(() => {
        document.getElementById("evaluation-results")?.scrollIntoView({ behavior: "smooth" });
      }, 150);
    } catch (err) {
      console.error(err);
      setErrorMessage(err.message || "An unexpected error occurred.");
    } finally {
      setIsEvaluating(false);
    }
  };

  const copyToClipboard = (text) => {
    navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  // Determine score grade
  const getScoreInfo = (score) => {
    if (score >= 90) return { label: "Elite Prompt Master", color: "text-emerald-600 dark:text-emerald-400", border: "border-emerald-200 dark:border-emerald-500", bg: "bg-emerald-500/10" };
    if (score >= 75) return { label: "Advanced Architect", color: "text-blue-600 dark:text-cyan-400", border: "border-blue-200 dark:border-cyan-500", bg: "bg-blue-500/10" };
    if (score >= 50) return { label: "Competent Engineer", color: "text-amber-600 dark:text-amber-400", border: "border-amber-200 dark:border-amber-500", bg: "bg-amber-500/10" };
    return { label: "Foundational Practitioner", color: "text-rose-600 dark:text-rose-400", border: "border-rose-200 dark:border-rose-500", bg: "bg-rose-500/10" };
  };

  const getPillarColor = (score) => {
    if (score >= 15) return { text: "text-emerald-600 dark:text-emerald-400", bar: "bg-emerald-500", border: "border-emerald-200 dark:border-emerald-500/20", bg: "bg-emerald-50 dark:bg-emerald-950/10" };
    if (score >= 9) return { text: "text-amber-600 dark:text-amber-400", bar: "bg-amber-500", border: "border-amber-200 dark:border-amber-500/20", bg: "bg-amber-50 dark:bg-amber-950/10" };
    return { text: "text-rose-600 dark:text-rose-400", bar: "bg-rose-500", border: "border-rose-200 dark:border-rose-500/20", bg: "bg-rose-50 dark:bg-rose-950/10" };
  };

  const scoreInfo = evaluationResult ? getScoreInfo(evaluationResult.total_score) : null;

  // Theme utility definitions - customized with your exact Day/Night color specifications
  const theme = {
    bg: isDarkMode ? "bg-[#080C16] text-slate-100" : "bg-[#F8FAFC] text-[#334155]", // Day Theme canvas: #F8FAFC
    grid: isDarkMode 
      ? "bg-[linear-gradient(to_right,#1e293b12_1px,transparent_1px),linear-gradient(to_bottom,#1e293b12_1px,transparent_1px)]" 
      : "bg-[linear-gradient(to_right,#e2e8f050_1px,transparent_1px),linear-gradient(to_bottom,#e2e8f050_1px,transparent_1px)]",
    header: isDarkMode ? "bg-[#0C1224]/80 border-borderDark" : "bg-white/85 border-slate-200/70 shadow-sm shadow-slate-100",
    panel: isDarkMode ? "glass-panel border-borderDark shadow-xl" : "bg-white border border-slate-200/80 shadow-lg shadow-slate-200/20", // Day Theme card: bg-white (#FFFFFF)
    panelHover: isDarkMode ? "glass-panel-hover" : "hover:border-[#2563EB]/20 hover:shadow-xl hover:shadow-slate-200/40 transition-all duration-300",
    textTitle: isDarkMode ? "text-white" : "text-[#0F172A]", // Day Theme headers: Deep Navy / Charcoal (#0F172A)
    textSub: isDarkMode ? "text-slate-400" : "text-slate-600",
    textMuted: isDarkMode ? "text-slate-500" : "text-slate-400",
    input: isDarkMode ? "bg-slate-950/60 border-borderDark text-slate-200 placeholder-slate-500" : "bg-slate-50 border-slate-200 text-[#0F172A] placeholder-slate-400 focus:bg-white focus:ring-1 focus:ring-[#2563EB]",
    dropdown: isDarkMode ? "bg-slate-950/80 border-borderDark text-slate-200" : "bg-white border-slate-200 text-[#0F172A]",
    codeBg: isDarkMode ? "bg-slate-950 text-cyan-300" : "bg-slate-900 text-cyan-200",
    tableHeader: isDarkMode ? "text-slate-400 border-borderDark" : "text-[#0F172A] border-slate-200",
    tableRow: isDarkMode ? "divide-borderDark/40 hover:bg-slate-900/30 text-slate-300" : "divide-slate-100 hover:bg-slate-50 text-slate-700",
    badge: isDarkMode ? "bg-slate-900 border-borderDark text-slate-400" : "bg-slate-100 border-slate-200 text-slate-600",
    prefillBtn: isDarkMode ? "hover:bg-slate-900 text-slate-300" : "hover:bg-slate-100 text-slate-600"
  };

  if (!isAuthenticated) {
    return (
      <div className={`min-h-screen ${theme.bg} flex flex-col justify-center items-center selection:bg-cyan-500 selection:text-darkBg transition-colors duration-300 relative px-4`}>
        {/* Top Banner Grid background */}
        <div className={`absolute inset-0 ${theme.grid} bg-[size:24px_24px] pointer-events-none`} />

        {/* Login Card */}
        <div className={`relative w-full max-w-md p-8 rounded-2xl border ${theme.panel} z-10 transition-all duration-300`}>
          <div className="flex flex-col items-center mb-8">
            <div className="p-3 bg-gradient-to-br from-accentBlue to-accentCyan rounded-2xl shadow-lg shadow-cyan-500/10 flex items-center justify-center mb-4">
              <Sparkles className="w-8 h-8 text-white animate-pulse" />
            </div>
            <h1 className={`text-2xl font-extrabold tracking-tight ${theme.textTitle} text-center font-sans`}>
              Prompting Capability Assessment Lab
            </h1>
            <p className={`text-xs ${theme.textSub} text-center mt-2`}>
              Sign in using passwordless Email OTP verification
            </p>
          </div>

          {authError && (
            <div className={`p-4 mb-6 rounded-xl border flex items-start gap-3 ${
              authError.includes("[DEV NOTICE]")
                ? (isDarkMode ? "bg-blue-500/10 border-blue-500/30 text-blue-300" : "bg-blue-50 border-blue-200 text-blue-700")
                : (isDarkMode ? "bg-rose-500/10 border-rose-500/30 text-rose-300" : "bg-rose-50 border-rose-200 text-rose-700")
            }`}>
              <AlertCircle className="w-5 h-5 flex-shrink-0 mt-0.5" />
              <p className="text-xs leading-relaxed font-semibold">{authError}</p>
            </div>
          )}

          {!otpSent ? (
            <form onSubmit={handleSendOtp} className="space-y-5">
              <div>
                <label className={`block text-xs font-bold ${theme.textTitle} mb-2 uppercase tracking-wider`}>
                  Email Address
                </label>
                <input
                  type="email"
                  required
                  placeholder="name@company.com"
                  value={emailInput}
                  onChange={(e) => setEmailInput(e.target.value)}
                  className={`w-full p-3.5 rounded-xl border text-sm focus:outline-none transition-all duration-200 ${theme.input}`}
                />
              </div>

              {/* Day/Night Theme Toggle for Login screen */}
              <div className="flex justify-between items-center pt-2">
                <button
                  type="button"
                  onClick={() => setIsDarkMode(!isDarkMode)}
                  className={`p-2.5 rounded-lg border transition-all ${
                    isDarkMode 
                      ? "bg-slate-900/50 border-borderDark text-amber-400 hover:bg-slate-800" 
                      : "bg-white border-slate-200 text-slate-700 hover:bg-slate-50 shadow-sm"
                  }`}
                  title={isDarkMode ? "Switch to Day Theme" : "Switch to Night Theme"}
                >
                  {isDarkMode ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4 text-[#334155]" />}
                </button>
                
                <button
                  type="submit"
                  disabled={isSendingOtp}
                  className={`px-6 py-3 bg-[#7C3AED] hover:bg-[#6D28D9] text-white font-bold rounded-xl flex items-center justify-center gap-2 text-sm shadow-lg shadow-purple-500/20 active:scale-95 transition-all duration-150 disabled:opacity-50 disabled:pointer-events-none`}
                >
                  {isSendingOtp ? (
                    <>
                      <RefreshCw className="w-4 h-4 animate-spin" />
                      Sending Code...
                    </>
                  ) : (
                    <>
                      <Send className="w-4 h-4" />
                      Send OTP Code
                    </>
                  )}
                </button>
              </div>
            </form>
          ) : (
            <form onSubmit={handleVerifyOtp} className="space-y-5">
              <div>
                <div className="flex justify-between items-center mb-2">
                  <label className={`block text-xs font-bold ${theme.textTitle} uppercase tracking-wider`}>
                    Enter 6-Digit Code
                  </label>
                  <button
                    type="button"
                    onClick={() => {
                      setOtpSent(false);
                      setAuthError(null);
                    }}
                    className="text-xs text-blue-500 hover:underline font-semibold"
                  >
                    Change Email
                  </button>
                </div>
                <input
                  type="text"
                  required
                  maxLength={6}
                  placeholder="123456"
                  value={otpInput}
                  onChange={(e) => setOtpInput(e.target.value.replace(/\D/g, ""))}
                  className="w-full p-3.5 rounded-xl border text-center font-mono text-xl font-bold tracking-widest focus:outline-none transition-all duration-200"
                  style={{
                    backgroundColor: isDarkMode ? "rgba(15, 23, 42, 0.6)" : "#f8fafc",
                    borderColor: isDarkMode ? "#1E294B" : "#cbd5e1",
                    color: isDarkMode ? "#E2E8F0" : "#0F172A"
                  }}
                />
                <p className={`text-[11px] ${theme.textSub} mt-2 text-center`}>
                  Sent to <span className="font-bold">{emailInput}</span>. Code expires in 5 minutes.
                </p>
              </div>

              <div className="flex flex-col gap-3 pt-2">
                <button
                  type="submit"
                  disabled={isVerifyingOtp}
                  className="w-full py-3 bg-[#7C3AED] hover:bg-[#6D28D9] text-white font-bold rounded-xl flex items-center justify-center gap-2 text-sm shadow-lg shadow-purple-500/20 active:scale-95 transition-all duration-150 disabled:opacity-50"
                >
                  {isVerifyingOtp ? (
                    <>
                      <RefreshCw className="w-4 h-4 animate-spin" />
                      Verifying Code...
                    </>
                  ) : (
                    <>
                      <CheckCircle2 className="w-4 h-4" />
                      Verify & Sign In
                    </>
                  )}
                </button>

                <button
                  type="button"
                  disabled={resendTimer > 0 || isSendingOtp}
                  onClick={handleSendOtp}
                  className={`w-full py-2.5 rounded-xl border text-xs font-semibold hover:bg-slate-900/10 dark:hover:bg-slate-900/50 transition-all ${
                    isDarkMode ? "border-borderDark text-slate-400" : "border-slate-200 text-slate-600 shadow-sm"
                  } disabled:opacity-50`}
                >
                  {resendTimer > 0 ? `Resend Code in ${resendTimer}s` : "Resend OTP Code"}
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className={`min-h-screen ${theme.bg} flex flex-col selection:bg-cyan-500 selection:text-darkBg transition-colors duration-300 relative`}>
      {/* Top Banner Grid background */}
      <div className={`absolute inset-0 ${theme.grid} bg-[size:24px_24px] pointer-events-none`} />

      {/* Header */}
      <header className={`relative border-b ${theme.header} backdrop-blur-md sticky top-0 z-40 transition-colors duration-300`}>
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-20 flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <div className="p-2.5 bg-gradient-to-br from-accentBlue to-accentCyan rounded-xl shadow-lg shadow-cyan-500/10 flex items-center justify-center">
              <Sparkles className="w-6 h-6 text-white animate-pulse" />
            </div>
            <div>
              <h1 className={`text-xl font-bold tracking-tight ${theme.textTitle} font-sans sm:text-2xl transition-colors`}>
                Prompting Capability Assessment Lab
              </h1>
              <p className={`text-xs ${theme.textSub} hidden sm:block transition-colors`}>
                Evaluate your prompt structure using the professional RCTCO grading model
              </p>
            </div>
          </div>

          <div className="flex items-center space-x-3">
            {/* Logged in User Badge */}
            <span className={`text-xs px-3 py-2 rounded-lg border hidden md:inline-flex items-center gap-1.5 transition-colors ${
              isDarkMode ? "border-borderDark bg-slate-950/40 text-slate-400" : "border-slate-100 bg-slate-50 text-slate-600 shadow-sm"
            }`}>
              {localStorage.getItem("prompt_lab_email")}
            </span>

            {/* Day/Night Theme Toggle */}
            <button
              onClick={() => setIsDarkMode(!isDarkMode)}
              className={`p-2.5 rounded-lg border transition-all ${
                isDarkMode 
                  ? "bg-slate-900/50 border-borderDark text-amber-400 hover:bg-slate-800" 
                  : "bg-white border-slate-200 text-slate-700 hover:bg-slate-50 shadow-sm"
              }`}
              title={isDarkMode ? "Switch to Day Theme" : "Switch to Night Theme"}
            >
              {isDarkMode ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>

            <a
              href="#framework-info"
              className={`text-xs ${theme.textSub} hover:text-cyan-500 dark:hover:text-cyan-400 transition-colors flex items-center gap-1.5 px-3 py-2 rounded-lg border ${
                isDarkMode ? "border-borderDark bg-slate-900/50" : "border-slate-200 bg-white"
              }`}
            >
              <HelpCircle className="w-3.5 h-3.5" />
              <span>Framework Guide</span>
            </a>

            {/* Logout Button */}
            <button
              onClick={handleLogout}
              className={`text-xs px-3 py-2 rounded-lg border font-semibold flex items-center gap-1.5 transition-colors ${
                isDarkMode 
                  ? "border-borderDark bg-slate-900/50 hover:bg-slate-800 text-rose-400 hover:text-rose-300" 
                  : "border-slate-200 bg-white hover:bg-slate-50 text-rose-600 hover:text-rose-500 shadow-sm"
              }`}
            >
              <span>Logout</span>
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 flex-1 flex flex-col gap-8 relative z-10">
        
        {/* RCTCO Dynamic Tracker */}
        <section className={`${theme.panel} rounded-2xl p-6 shadow-xl relative overflow-hidden transition-all`}>
          <div className="absolute top-0 right-0 w-64 h-64 bg-gradient-to-bl from-accentBlue/5 to-transparent rounded-full blur-3xl pointer-events-none" />
          
          <div className={`flex flex-col md:flex-row md:items-center md:justify-between gap-4 border-b ${isDarkMode ? "border-borderDark" : "border-slate-100"} pb-5 mb-5`}>
            <div>
              <h2 className={`text-sm font-semibold tracking-wider ${theme.textSub} uppercase`}>
                RCTCO Assessment Framework Tracker
              </h2>
              <p className={`text-xs ${theme.textMuted}`}>
                Pillars are updated in real-time based on your evaluated prompt performance.
              </p>
            </div>
            {evaluationResult && (
              <div className={`flex items-center gap-2 self-start md:self-auto px-3 py-1 rounded-full border text-xs ${
                isDarkMode ? "bg-slate-900 border-borderDark" : "bg-slate-100 border-slate-200"
              }`}>
                <Flame className="w-4 h-4 text-orange-500" />
                <span className={isDarkMode ? "text-slate-300" : "text-slate-700"}>
                  Overall Capability Score: <strong className={scoreInfo.color}>{evaluationResult.total_score}/100</strong>
                </span>
              </div>
            )}
          </div>

          {/* Pillars Blocks */}
          <div className="grid grid-cols-2 sm:grid-cols-5 gap-3.5">
            {[
              { key: "role", label: "Role (R)", desc: "Persona / AI Role" },
              { key: "context", label: "Context (C)", desc: "Scenario Details & Data" },
              { key: "task", label: "Task (T)", desc: "Primary Action Goal" },
              { key: "constraints", label: "Constraints (C)", desc: "Rules & Restrictions" },
              { key: "output", label: "Output (O)", desc: "Structure & Style Format" }
            ].map((pillar) => {
              const score = evaluationResult?.rctco_scores?.[pillar.key];
              const isEvaluated = score !== undefined;
              const styles = isEvaluated ? getPillarColor(score) : null;

              return (
                <div
                  key={pillar.key}
                  className={`p-4 rounded-xl border transition-all duration-300 ${
                    isEvaluated
                      ? `${styles.border} ${styles.bg} shadow-md`
                      : isDarkMode
                        ? "border-borderDark bg-slate-950/20"
                        : "border-slate-200 bg-slate-50/50"
                  } ${!isDarkMode && isEvaluated ? "ring-2 ring-[#4338CA]/10" : ""}`} // Day Theme Hook outline: #4338CA
                >
                  <div className="flex items-center justify-between mb-2">
                    <span className={`text-xs font-bold uppercase tracking-wider ${
                      isDarkMode ? theme.textSub : (isEvaluated ? "text-[#4338CA]" : theme.textSub)
                    }`}>
                      {pillar.label}
                    </span>
                    {isEvaluated && (
                      <span className={`text-xs font-bold ${styles.text}`}>
                        {score}/20
                      </span>
                    )}
                  </div>
                  <p className={`text-xs ${theme.textMuted} mb-2 truncate`}>
                    {pillar.desc}
                  </p>
                  
                  {/* Miniature Meter */}
                  <div className={`w-full ${isDarkMode ? "bg-slate-800" : "bg-slate-200"} rounded-full h-1.5 overflow-hidden`}>
                    <div
                      className={`h-1.5 rounded-full transition-all duration-700 ${
                        isEvaluated 
                          ? isDarkMode ? styles.bar : "bg-[#2563EB]" // Day Theme Hook bar: Cobalt Blue (#2563EB)
                          : isDarkMode ? "bg-slate-700" : "bg-slate-300"
                      }`}
                      style={{ width: isEvaluated ? `${(score / 20) * 100}%` : "0%" }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {/* Dropdown Scenario Selector */}
        <section className={`flex flex-col sm:flex-row sm:items-center justify-between gap-4 border rounded-xl p-4 shadow-md ${
          isDarkMode ? "bg-[#0C1224] border-borderDark" : "bg-white border-slate-200"
        }`}>
          <div className="flex items-center space-x-3">
            <span className="text-xs font-bold text-cyan-600 dark:text-cyan-400 uppercase tracking-widest px-2.5 py-1 bg-cyan-100 dark:bg-cyan-950/30 rounded-md border border-cyan-200 dark:border-cyan-500/20">
              Lab Scenario
            </span>
            <div className="relative flex-1 sm:w-80">
              <select
                id="scenario-selector"
                value={selectedScenario.id}
                onChange={handleScenarioChange}
                className={`w-full appearance-none border rounded-lg px-4 py-2.5 pr-10 text-sm font-medium outline-none focus:ring-1 focus:ring-accentBlue transition-all cursor-pointer ${theme.dropdown}`}
              >
                {SCENARIOS.map((scen) => (
                  <option key={scen.id} value={scen.id}>
                    {scen.name}
                  </option>
                ))}
              </select>
              <ChevronDown className={`w-4 h-4 absolute right-3.5 top-3.5 pointer-events-none ${theme.textSub}`} />
            </div>
          </div>

          <div className="flex items-center gap-2">
            <span className={`text-xs ${theme.textSub}`}>Pre-fill Prompt:</span>
            <button
              onClick={() => loadSamplePrompt("poor")}
              className="px-3 py-1.5 bg-rose-50 dark:bg-rose-950/20 border border-rose-200 dark:border-rose-500/20 text-rose-600 dark:text-rose-300 rounded-lg text-xs font-medium hover:bg-rose-100 dark:hover:bg-rose-950/40 transition-colors"
            >
              Weak Base
            </button>
            <button
              onClick={() => loadSamplePrompt("good")}
              className="px-3 py-1.5 bg-emerald-50 dark:bg-emerald-950/20 border border-emerald-200 dark:border-emerald-500/20 text-emerald-600 dark:text-emerald-300 rounded-lg text-xs font-medium hover:bg-emerald-100 dark:hover:bg-emerald-950/40 transition-colors"
            >
              Expert Base
            </button>
          </div>
        </section>

        {/* Main Workspace Split-Screen */}
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
          
          {/* Left Box: Scenario Guidelines */}
          <div className="lg:col-span-5 flex flex-col">
            <div className={`${theme.panel} rounded-2xl p-6 flex-1 flex flex-col transition-all`}>
              <div className={`flex items-center justify-between border-b ${isDarkMode ? "border-borderDark" : "border-slate-100"} pb-4 mb-4`}>
                <h3 className={`text-lg font-bold ${theme.textTitle} tracking-wide flex items-center gap-2`}>
                  <FileText className="w-5 h-5 text-accentBlue" />
                  Scenario Guidelines
                </h3>
                <span className={`text-[10px] uppercase font-bold px-2 py-0.5 rounded border ${theme.badge}`}>
                  Active parameters
                </span>
              </div>

              <div className="flex-1 space-y-6">
                <div>
                  <h4 className={`text-xs uppercase font-bold tracking-wider ${theme.textSub} flex items-center gap-1.5 mb-2`}>
                    <Target className="w-3.5 h-3.5 text-[#2563EB] dark:text-accentCyan" /> {/* Day Theme Hook: Cobalt Blue (#2563EB) */}
                    Business Problem
                  </h4>
                  <p className={`text-sm leading-relaxed p-3.5 rounded-xl border ${
                    isDarkMode ? "bg-slate-950/40 border-borderDark text-slate-300" : "bg-slate-50 border-slate-200 text-slate-700"
                  }`}>
                    {selectedScenario.problem}
                  </p>
                </div>

                <div>
                  <h4 className={`text-xs uppercase font-bold tracking-wider ${theme.textSub} flex items-center gap-1.5 mb-2`}>
                    <Database className="w-3.5 h-3.5 text-accentEmerald" />
                    Available Data Guidelines
                  </h4>
                  <ul className="space-y-2">
                    {selectedScenario.data.map((item, idx) => (
                      <li key={idx} className="flex items-start text-xs gap-2">
                        <span className="w-1.5 h-1.5 bg-accentEmerald rounded-full mt-1.5 shrink-0" />
                        <span className={isDarkMode ? "text-slate-300" : "text-slate-700"}>{item}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div>
                  <h4 className={`text-xs uppercase font-bold tracking-wider ${theme.textSub} flex items-center gap-1.5 mb-2`}>
                    <CheckCircle2 className="w-3.5 h-3.5 text-[#2563EB] dark:text-accentCyan" /> {/* Day Theme Hook: Cobalt Blue (#2563EB) */}
                    Target Objectives
                  </h4>
                  <ul className="space-y-2">
                    {selectedScenario.objectives.map((item, idx) => (
                      <li key={idx} className="flex items-start text-xs gap-2">
                        <span className="w-4 h-4 text-[#2563EB] dark:text-cyan-400 shrink-0 mt-0.5">✓</span> {/* Day Theme Hook: Cobalt Blue (#2563EB) */}
                        <span className={isDarkMode ? "text-slate-300" : "text-slate-700"}>{item}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            </div>
          </div>

          {/* Right Box: Prompt Creator */}
          <div className="lg:col-span-7 flex flex-col">
            <div className={`${theme.panel} rounded-2xl p-6 flex-1 flex flex-col transition-all relative overflow-hidden`}>
              
              <div className={`flex items-center justify-between border-b ${isDarkMode ? "border-borderDark" : "border-slate-100"} pb-4 mb-4`}>
                <div>
                  <h3 className={`text-lg font-bold ${theme.textTitle} tracking-wide`}>
                    Create Your Prompt
                  </h3>
                  <p className={`text-xs ${theme.textSub}`}>
                    Draft a comprehensive prompt utilizing the RCTCO elements to solve the guidelines.
                  </p>
                </div>
                
                <div className={`text-[11px] ${theme.textSub}`}>
                  {userPrompt.length} chars | {userPrompt.split(/\s+/).filter(Boolean).length} words
                </div>
              </div>

              <div className="flex-1 flex flex-col relative mb-4">
                <textarea
                  id="prompt-writer"
                  value={userPrompt}
                  onChange={(e) => {
                    setUserPrompt(e.target.value);
                    if (errorMessage) setErrorMessage(null);
                  }}
                  placeholder="Paste or write your prompt engineering candidate here... 

Tip: To earn a high score, explicitly define a clear Expert Persona (Role), lay out the details of the problem (Context), dictate the precise job to do (Task), establish negative rules & bounds (Constraints), and demand a structured table or JSON output schema (Output)."
                  className={`w-full flex-1 min-h-[300px] rounded-xl p-4 text-sm outline-none transition-all font-mono leading-relaxed resize-none border ${theme.input}`}
                />
              </div>

              {errorMessage && (
                <div className="mb-4 p-3 bg-rose-50 dark:bg-rose-950/20 border border-rose-200 dark:border-rose-500/25 text-rose-700 dark:text-rose-300 rounded-xl text-xs flex items-start gap-2.5 animate-pulse">
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-rose-500" />
                  <span>{errorMessage}</span>
                </div>
              )}

              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <button
                  onClick={() => {
                    setUserPrompt("");
                    setEvaluationResult(null);
                    setErrorMessage(null);
                  }}
                  className={`px-4 py-2 border rounded-xl text-xs font-semibold transition-colors flex items-center justify-center gap-1.5 ${
                    isDarkMode 
                      ? "border-borderDark text-slate-400 hover:text-white hover:bg-slate-900" 
                      : "border-slate-200 text-[#0F172A] hover:text-[#0F172A] hover:bg-slate-50"
                  }`}
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  Clear Workspace
                </button>

                {/* Day Theme Evaluate Prompt button: Vibrant Violet (#7C3AED) */}
                <button
                  onClick={handleEvaluate}
                  disabled={isEvaluating}
                  className={`px-6 py-3 text-white rounded-xl text-sm font-semibold transition-all shadow-lg flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed group ${
                    isDarkMode 
                      ? "bg-gradient-to-r from-accentBlue to-indigo-600 hover:from-blue-500 hover:to-indigo-500 shadow-indigo-500/15" 
                      : "bg-[#7C3AED] hover:bg-[#6D28D9] shadow-purple-600/15 hover:shadow-purple-700/25"
                  }`}
                >
                  {isEvaluating ? (
                    <>
                      <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                      Evaluating...
                    </>
                  ) : (
                    <>
                      <Send className="w-4 h-4 group-hover:translate-x-0.5 transition-transform" />
                      Evaluate Prompt
                    </>
                  )}
                </button>
              </div>
            </div>
          </div>
        </section>

        {/* Loading Skeleton Mode */}
        {isEvaluating && (
          <section className={`${theme.panel} rounded-2xl p-8 space-y-6 transition-all`}>
            <div className="flex items-center space-x-4">
              <div className={`w-12 h-12 rounded-full animate-shimmer shrink-0`} />
              <div className="space-y-2 flex-1">
                <div className={`h-4 ${isDarkMode ? "bg-slate-800" : "bg-slate-200"} rounded w-1/4 animate-shimmer`} />
                <div className={`h-3 ${isDarkMode ? "bg-slate-800" : "bg-slate-200"} rounded w-1/3 animate-shimmer`} />
              </div>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className={`h-24 ${isDarkMode ? "bg-slate-800" : "bg-slate-200"} rounded-xl animate-shimmer`} />
              <div className={`h-24 ${isDarkMode ? "bg-slate-800" : "bg-slate-200"} rounded-xl animate-shimmer`} />
              <div className={`h-24 ${isDarkMode ? "bg-slate-800" : "bg-slate-200"} rounded-xl animate-shimmer`} />
            </div>
            <div className={`h-32 ${isDarkMode ? "bg-slate-800" : "bg-slate-200"} rounded-xl animate-shimmer`} />
          </section>
        )}

        {/* Evaluation Dashboard (Hidden until evaluated, revealed smoothly) */}
        {evaluationResult && !isEvaluating && (
          <section
            id="evaluation-results"
            className="space-y-8 animate-fade-in scroll-mt-24 transition-opacity duration-500"
          >
            {evaluationResult.isMock && (
              <div className={`p-4 border rounded-2xl text-xs flex items-start gap-3 shadow-lg transition-all ${
                isDarkMode 
                  ? "bg-amber-950/25 border-amber-500/20 text-amber-300" 
                  : "bg-amber-50 border-amber-200 text-amber-850"
              }`}>
                <AlertCircle className="w-5 h-5 text-amber-500 shrink-0 mt-0.5" />
                <div>
                  <span className="font-bold">Demonstration Sandbox Active</span>: You are currently viewing simulated evaluation metrics. To query live models, open the <code className={`px-1.5 py-0.5 rounded ${isDarkMode ? "text-cyan-400 bg-slate-950" : "text-[#2563EB] bg-slate-100"}`}>backend/.env</code> file, configure <code className="font-semibold">GROQ_API_KEY=your_key_here</code> (or <code className="font-semibold">GEMINI_API_KEY</code>), and restart the backend server.
                </div>
              </div>
            )}
                        {/* Main Score & Readiness Section */}
            <div className="flex flex-col lg:flex-row gap-8 items-stretch">
              
              {/* Overall Score Circle/Bar Card */}
              <div className={`${theme.panel} w-full lg:w-5/12 rounded-2xl p-6 flex flex-col items-center justify-center text-center relative overflow-hidden transition-all`}>
                <div className="absolute inset-0 bg-gradient-to-b from-slate-900/50 to-transparent pointer-events-none" />
                
                <h3 className={`text-xs uppercase font-bold tracking-widest ${theme.textSub} mb-6`}>
                  Assessment Overview
                </h3>

                {/* Animated Circular Meter */}
                <div className="relative w-44 h-44 flex items-center justify-center mb-6">
                  <svg className="w-full h-full transform -rotate-90" viewBox="0 0 100 100">
                    {/* Background Circle */}
                    <circle
                      cx="50"
                      cy="50"
                      r="42"
                      className={`${isDarkMode ? "stroke-slate-800" : "stroke-slate-200"} fill-none`}
                      strokeWidth="8"
                    />
                    {/* Foreground Circle */}
                    <circle
                      cx="50"
                      cy="50"
                      r="42"
                      className="fill-none transition-all duration-1000 ease-out"
                      strokeWidth="8"
                      strokeDasharray="264"
                      strokeDashoffset={264 - (264 * evaluationResult.total_score) / 100}
                      strokeLinecap="round"
                      stroke="url(#score-gradient)"
                    />
                    <defs>
                      <linearGradient id="score-gradient" x1="0%" y1="0%" x2="100%" y2="100%">
                        <stop offset="0%" stopColor="#3B82F6" />
                        <stop offset="100%" stopColor="#06B6D4" />
                      </linearGradient>
                    </defs>
                  </svg>
                  
                  <div className="absolute flex flex-col items-center">
                    <span className={`text-4xl font-extrabold tracking-tight ${theme.textTitle} font-sans`}>
                      {evaluationResult.total_score}
                    </span>
                    <span className={`text-xs font-semibold ${theme.textSub} mt-0.5`}>
                      out of 100
                    </span>
                  </div>
                </div>

                <div className={`px-4 py-1.5 rounded-full border text-xs font-bold uppercase tracking-wider mb-2 ${scoreInfo.color} ${scoreInfo.border} ${scoreInfo.bg}`}>
                  {scoreInfo.label}
                </div>
                
                <p className={`text-xs ${theme.textMuted} px-6 mt-2 leading-relaxed`}>
                  Calculated by analyzing Role weight, Context specificity, Task description, negative constraints, and Output formatting details.
                </p>
              </div>

              {/* Readiness Details Card */}
              <div className={`${theme.panel} w-full lg:w-7/12 rounded-2xl p-6 flex flex-col transition-all`}>
                <h3 className={`text-sm font-bold ${theme.textTitle} uppercase tracking-wider mb-5 border-b ${
                  isDarkMode ? "border-borderDark" : "border-slate-100"
                } pb-3`}>
                  Prompt Readiness Metrics
                </h3>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 flex-1 items-center">
                  {[
                    {
                      key: "context_clear",
                      label: "Context Depth",
                      desc: "Background detail clarity",
                      val: evaluationResult.readiness.context_clear
                    },
                    {
                      key: "instruction_clear",
                      label: "Task Precision",
                      desc: "Clear instruction directive",
                      val: evaluationResult.readiness.instruction_clear
                    },
                    {
                      key: "structured_output",
                      label: "Output Formatting",
                      desc: "Structured layout output",
                      val: evaluationResult.readiness.structured_output
                    }
                  ].map((metric) => (
                    <div
                      key={metric.key}
                      className={`p-4 rounded-xl border flex flex-col items-center text-center transition-all ${
                        metric.val
                          ? isDarkMode 
                            ? "border-emerald-500/20 bg-emerald-950/10 text-slate-200" 
                            : "border-emerald-200 bg-emerald-50/50 text-slate-800"
                          : isDarkMode 
                            ? "border-rose-500/20 bg-rose-950/10 text-slate-300" 
                            : "border-rose-200 bg-rose-50/50 text-slate-800"
                      }`}
                    >
                      <div className="mb-3">
                        {metric.val ? (
                          <CheckCircle2 className="w-8 h-8 text-emerald-500 dark:text-emerald-400" />
                        ) : (
                          <XCircle className="w-8 h-8 text-rose-500 dark:text-rose-400" />
                        )}
                      </div>
                      <span className="text-xs font-bold tracking-wide">{metric.label}</span>
                      <span className={`text-[10px] ${theme.textMuted} mt-1 leading-normal`}>
                        {metric.desc}
                      </span>
                      <span className={`text-[10px] font-bold mt-2.5 px-2.5 py-0.5 rounded-full ${
                        metric.val 
                          ? "bg-emerald-100 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-400" 
                          : "bg-rose-100 dark:bg-rose-950/40 text-rose-700 dark:text-rose-400"
                      }`}>
                        {metric.val ? "Passed" : "Missing"}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* Split Strengths & Improvements */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
              
              {/* Strengths Card */}
              <div className={`rounded-2xl border p-6 shadow-md ${
                isDarkMode 
                  ? "border-blue-500/20 bg-blue-950/10" 
                  : "border-blue-200 bg-blue-50/30 text-[#0F172A]"
              }`}>
                {/* Day Theme Hook: Cobalt Blue (#2563EB) */}
                <h3 className={`text-sm font-bold uppercase tracking-widest flex items-center gap-2 mb-4 ${
                  isDarkMode ? "text-blue-300" : "text-[#2563EB]"
                }`}>
                  <Award className="w-5 h-5 text-[#2563EB] dark:text-blue-500" />
                  Key Strengths
                </h3>
                <ul className="space-y-3">
                  {evaluationResult.strengths?.length > 0 ? (
                    evaluationResult.strengths.map((str, idx) => (
                      <li key={idx} className="flex items-start gap-2.5 text-sm">
                        {/* Day Theme Hook: Cobalt Blue (#2563EB) */}
                        <span className="w-5 h-5 text-[#2563EB] dark:text-blue-500 shrink-0 mt-0.5 font-bold">✓</span>
                        <span className={isDarkMode ? "text-slate-300" : "text-slate-700"}>{str}</span>
                      </li>
                    ))
                  ) : (
                    <p className={`text-xs ${theme.textMuted}`}>No notable strengths identified. Enhance the structure to get positive marks.</p>
                  )}
                </ul>
              </div>

              {/* Improvement Areas Card */}
              <div className={`rounded-2xl border p-6 shadow-md ${
                isDarkMode 
                  ? "border-amber-500/20 bg-amber-950/10" 
                  : "border-amber-200 bg-amber-50/30 text-amber-900"
              }`}>
                <h3 className={`text-sm font-bold uppercase tracking-widest flex items-center gap-2 mb-4 ${
                  isDarkMode ? "text-amber-300" : "text-amber-700"
                }`}>
                  <AlertCircle className="w-5 h-5 text-amber-500" />
                  Improvement Areas
                </h3>
                <ul className="space-y-3">
                  {evaluationResult.improvements?.length > 0 ? (
                    evaluationResult.improvements.map((imp, idx) => (
                      <li key={idx} className="flex items-start gap-2.5 text-sm">
                        <span className="w-5 h-5 text-amber-500 shrink-0 mt-0.5 font-bold">⚠</span>
                        <span className={isDarkMode ? "text-slate-300" : "text-slate-700"}>{imp}</span>
                      </li>
                    ))
                  ) : (
                    <p className={`text-xs ${theme.textMuted}`}>Excellent! No major improvements flagged.</p>
                  )}
                </ul>
              </div>
            </div>

            {/* Gap Analysis Matrix Table */}
            <div className={`${theme.panel} rounded-2xl p-6 shadow-xl overflow-hidden transition-all`}>
              <h3 className={`text-sm font-bold ${theme.textTitle} uppercase tracking-wider mb-4 border-b ${
                isDarkMode ? "border-borderDark" : "border-slate-100"
              } pb-3`}>
                Gap Analysis Matrix
              </h3>
              
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className={`border-b ${theme.tableHeader} uppercase tracking-wider`}>
                      <th className="py-3 px-4 font-bold">Pillar</th>
                      <th className="py-3 px-4 font-bold">What is Missing / Weak</th>
                      <th className="py-3 px-4 font-bold">Why it Matters (Impact)</th>
                      <th className="py-3 px-4 font-bold">Recommended Fix</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-borderDark/40">
                    {evaluationResult.gap_analysis?.map((gapItem, idx) => (
                      <tr key={idx} className={`transition-colors ${theme.tableRow}`}>
                        {/* Day Theme Hook: Cobalt Blue (#2563EB) */}
                        <td className="py-3.5 px-4 font-bold text-[#2563EB] dark:text-cyan-400">
                          {gapItem.element}
                        </td>
                        <td className="py-3.5 px-4 leading-relaxed max-w-[200px] break-words">
                          {gapItem.gap}
                        </td>
                        <td className="py-3.5 px-4 leading-relaxed max-w-[240px] break-words">
                          {gapItem.impact}
                        </td>
                        <td className="py-3.5 px-4 text-emerald-600 dark:text-emerald-400 font-bold leading-relaxed max-w-[260px] break-words">
                          {gapItem.fix}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Suggested Expert Prompt Model Code Panel */}
            <div className={`${theme.panel} rounded-2xl shadow-xl overflow-hidden transition-all`}>
              <div className={`px-6 py-4 flex items-center justify-between border-b ${
                isDarkMode ? "bg-[#0D1224] border-borderDark" : "bg-slate-50 border-slate-200"
              }`}>
                <div>
                  <h3 className={`text-sm font-bold ${theme.textTitle} uppercase tracking-wider`}>
                    Suggested Expert Prompt Model
                  </h3>
                  <p className={`text-xs ${theme.textSub} mt-0.5`}>
                    An optimized prompt structure incorporating full RCTCO components.
                  </p>
                </div>
                
                <button
                  onClick={() => copyToClipboard(evaluationResult.suggested_prompt)}
                  className={`px-3.5 py-2 border rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer ${
                    isDarkMode 
                      ? "bg-slate-950 hover:bg-slate-900 border-borderDark text-slate-300" 
                      : "bg-white hover:bg-slate-50 border-slate-200 text-slate-700 shadow-sm"
                  }`}
                >
                  {copied ? (
                    <>
                      <Check className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                      <span className="text-emerald-600 dark:text-emerald-400">Copied!</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5" />
                      <span>Copy Model</span>
                    </>
                  )}
                </button>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-12">
                {/* Code text panel */}
                <div className={`lg:col-span-7 p-5 font-mono text-xs leading-relaxed select-all overflow-x-auto whitespace-pre-wrap max-h-[360px] border-b lg:border-b-0 lg:border-r ${
                  isDarkMode ? "bg-slate-950 text-cyan-300 border-borderDark" : "bg-slate-900 text-cyan-200 border-slate-200"
                }`}>
                  {evaluationResult.suggested_prompt}
                </div>

                {/* Explanatory bullets */}
                <div className={`lg:col-span-5 p-6 space-y-4 ${
                  isDarkMode ? "bg-slate-900/60" : "bg-slate-50/50"
                }`}>
                  <h4 className={`text-xs uppercase font-bold tracking-wider ${theme.textSub}`}>
                    Why the Expert Model is Better
                  </h4>
                  <ul className="space-y-3">
                    {evaluationResult.why_better?.map((reason, idx) => (
                      <li key={idx} className="flex items-start gap-2 text-xs">
                        {/* Day Theme Hook: Cobalt Blue (#2563EB) */}
                        <ArrowRight className="w-3.5 h-3.5 text-[#2563EB] dark:text-cyan-400 shrink-0 mt-0.5" />
                        <span className={isDarkMode ? "text-slate-300" : "text-slate-700"}>{reason}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            </div>

          </section>
        )}

        {/* Framework Guide Info section */}
        <section
          id="framework-info"
          className={`${theme.panel} rounded-2xl p-6 shadow-xl mt-8 space-y-4 transition-all`}
        >
          <h3 className={`text-base font-bold ${theme.textTitle} tracking-wide border-b ${
            isDarkMode ? "border-borderDark" : "border-slate-100"
          } pb-3`}>
            RCTCO Prompt Construction Guide
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-5 gap-4">
            {[
              {
                letter: "R",
                name: "Role",
                desc: "Assign a professional role, expertise, or persona. Instantly aligns LLM tone and vocabulary depth.",
                example: "e.g., 'Act as an elite corporate health coach...'"
              },
              {
                letter: "C",
                name: "Context",
                desc: "Provide comprehensive background variables, datasets, target user details, and operational contexts.",
                example: "e.g., 'Targeting a 35-year-old with stage 1 hypertension...'"
              },
              {
                letter: "T",
                name: "Task",
                desc: "Dictate the clear core objective or problem to resolve without leaving room for ambiguous guesses.",
                example: "e.g., 'Construct a low-sodium meal plan...'"
              },
              {
                letter: "C",
                name: "Constraints",
                desc: "Set explicit bounds, rules, safety margins, negative restrictions, and budget bounds.",
                example: "e.g., 'Do not suggest heavy overhead presses...'"
              },
              {
                letter: "O",
                name: "Output",
                desc: "Explicitly request structural layouts (markdown table, CSV, code blocks, JSON) and target length.",
                example: "e.g., 'Output in a markdown checklist table...'"
              }
            ].map((pillar, idx) => (
              <div key={idx} className={`p-4 rounded-xl border flex flex-col justify-between ${
                isDarkMode ? "bg-slate-950/40 border-borderDark" : "bg-slate-50 border-slate-200"
              }`}>
                <div>
                  <div className="flex items-center gap-2 mb-2">
                    {/* Day Theme Hook badge: Indigo (#4338CA) / Cobalt (#2563EB) */}
                    <span className="w-7 h-7 bg-blue-50 dark:bg-cyan-950/50 border border-blue-200 dark:border-cyan-500/30 text-[#2563EB] dark:text-cyan-400 rounded-lg flex items-center justify-center font-extrabold text-xs">
                      {pillar.letter}
                    </span>
                    <h4 className={`text-xs font-bold ${theme.textTitle}`}>{pillar.name}</h4>
                  </div>
                  <p className={`text-[11px] ${theme.textSub} leading-relaxed mb-3`}>
                    {pillar.desc}
                  </p>
                </div>
                <div className={`p-2 rounded text-[10px] font-mono select-all border ${
                  isDarkMode 
                    ? "bg-slate-950 text-cyan-500 border-borderDark/50" 
                    : "bg-slate-100 text-[#2563EB] border-slate-200" // Day Theme example border/text: Cobalt Blue (#2563EB)
                }`}>
                  {pillar.example}
                </div>
              </div>
            ))}
          </div>
        </section>

      </main>

      <footer className={`border-t ${isDarkMode ? "border-borderDark bg-[#070B16]" : "bg-white border-slate-200 shadow-inner"} py-6 text-center transition-colors duration-300`}>
        <p className={`text-xs ${theme.textSub}`}>
          Prompt Engineering Simulation Lab &copy; {new Date().getFullYear()} - Driven by Google Gemini &amp; Groq APIs
        </p>
      </footer>
    </div>
  );
}
