import { useState } from "react";
import { useAuth } from "../context/AuthContext";
import { useNavigate, Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { background } from "../assets/assets";

const Login = () => {
  const [authMode, setAuthMode] = useState("password"); // "password" | "otp"
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [otpSent, setOtpSent] = useState(false);
  const [otpCode, setOtpCode] = useState("");
  const [otpMessage, setOtpMessage] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const { login, sendOtp, verifyOtp } = useAuth();
  const navigate = useNavigate();
  const { t } = useTranslation();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      await login(email, password);
      navigate("/");
    } catch (err) {
      setError(err.message || t("login.invalidCredentials"));
    } finally {
      setLoading(false);
    }
  };

  const handleSendOtp = async (e) => {
    e.preventDefault();
    if (!email.trim()) {
      setError("Please enter a valid email address.");
      return;
    }
    setError("");
    setOtpMessage("");
    setLoading(true);
    try {
      await sendOtp(email.trim(), "login");
      setOtpSent(true);
      setOtpMessage(t("login.otpSentMessage", { email: email.trim() }));
    } catch (err) {
      setError(err.message || "Failed to send OTP code");
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyOtp = async (e) => {
    e.preventDefault();
    if (!otpCode.trim()) {
      setError("Please enter the 6-digit verification code.");
      return;
    }
    setError("");
    setLoading(true);
    try {
      await verifyOtp(email.trim(), otpCode.trim(), "login");
      navigate("/");
    } catch (err) {
      setError(err.message || "Invalid or expired OTP code");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-dvh flex bg-zinc-950">
      {/* Left panel: Premium Brand Banner (hidden on mobile) */}
      <div 
        className="hidden lg:flex lg:w-1/2 relative flex-col justify-between p-12 bg-cover bg-center text-white"
        style={{ backgroundImage: `url(${background})` }}
      >
        <div className="absolute inset-0 bg-gradient-to-br from-zinc-950/90 via-zinc-900/40 to-zinc-950/90" />
        
        {/* Spacer */}
        <div className="relative z-10 h-12" />

        {/* Motivational Text */}
        <div className="relative z-10 max-w-md space-y-4">
          <h1 className="text-4xl font-extrabold leading-tight tracking-tight">
            Building safer, smarter, <br />
            <span className="bg-gradient-to-r from-accent to-emerald-300 bg-clip-text text-transparent">
              sustainable futures
            </span>
          </h1>
          <p className="text-zinc-300 text-sm leading-relaxed">
            {t("login.heroDesc")}
          </p>
        </div>

        {/* Footer info */}
        <div className="relative z-10 text-xs text-zinc-500 font-medium">
          {t("login.copyright", { year: new Date().getFullYear() })}
        </div>
      </div>

      {/* Right panel: Form Container */}
      <div className="w-full lg:w-1/2 flex items-center justify-center p-6 sm:p-12 relative overflow-hidden">
        <div className="absolute top-1/4 left-1/4 w-72 h-72 bg-accent/5 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute bottom-1/4 right-1/4 w-80 h-80 bg-emerald-500/5 rounded-full blur-3xl pointer-events-none" />

        <div className="w-full max-w-md space-y-8 bg-zinc-900/50 backdrop-blur-xl border border-white/10 p-8 sm:p-10 rounded-3xl shadow-2xl relative z-10">
          <div className="space-y-2 text-center lg:text-left">
            <h2 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight">
              {t("login.title")}
            </h2>
            <p className="text-sm text-zinc-400">
              {t("login.subtitle")}
            </p>
          </div>

          {/* Auth Mode Toggle */}
          <div className="grid grid-cols-2 gap-1 p-1 bg-zinc-950/70 border border-white/10 rounded-xl text-xs font-semibold">
            <button
              type="button"
              onClick={() => {
                setAuthMode("password");
                setError("");
                setOtpMessage("");
              }}
              className={`py-2.5 rounded-lg transition-all ${
                authMode === "password"
                  ? "bg-accent text-primary font-bold shadow"
                  : "text-zinc-400 hover:text-white"
              }`}
            >
              {t("login.passwordTab")}
            </button>
            <button
              type="button"
              onClick={() => {
                setAuthMode("otp");
                setError("");
                setOtpMessage("");
              }}
              className={`py-2.5 rounded-lg transition-all ${
                authMode === "otp"
                  ? "bg-accent text-primary font-bold shadow"
                  : "text-zinc-400 hover:text-white"
              }`}
            >
              {t("login.otpTab")}
            </button>
          </div>

          {otpMessage && (
            <div className="bg-emerald-500/10 border border-emerald-500/20 text-emerald-300 text-xs px-4 py-3 rounded-xl text-center font-medium">
              {otpMessage}
            </div>
          )}

          {authMode === "password" ? (
          <form className="mt-6 space-y-5" onSubmit={handleSubmit}>
            {/* Email field */}
            <div className="space-y-1 text-left">
              <label htmlFor="email" className="block text-xs font-semibold text-zinc-400 uppercase tracking-wider">
                {t("login.emailLabel")}
              </label>
              <div className="relative rounded-xl shadow-sm">
                <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-zinc-500">
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
                  </svg>
                </div>
                <input
                  id="email"
                  name="email"
                  type="email"
                  autoComplete="email"
                  required
                  className="block w-full pl-11 pr-4 py-3 bg-zinc-950/60 border border-white/10 rounded-xl text-white placeholder-zinc-500 text-sm focus:outline-none focus:ring-2 focus:ring-accent focus:border-accent transition duration-200"
                  placeholder={t("login.emailPlaceholder")}
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                />
              </div>
            </div>

            {/* Password field */}
            <div className="space-y-1 text-left">
              <div className="flex justify-between items-center">
                <label htmlFor="password" className="block text-xs font-semibold text-zinc-400 uppercase tracking-wider">
                  {t("login.passwordLabel")}
                </label>
              </div>
              <div className="relative rounded-xl shadow-sm">
                <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-zinc-500">
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
                  </svg>
                </div>
                <input
                  id="password"
                  name="password"
                  type={showPassword ? "text" : "password"}
                  autoComplete="current-password"
                  required
                  className="block w-full pl-11 pr-10 py-3 bg-zinc-950/60 border border-white/10 rounded-xl text-white placeholder-zinc-500 text-sm focus:outline-none focus:ring-2 focus:ring-accent focus:border-accent transition duration-200"
                  placeholder="••••••••"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute inset-y-0 right-0 pr-3 flex items-center text-zinc-500 hover:text-white transition-colors"
                >
                  {showPassword ? (
                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M13.875 18.825A10.05 10.05 0 0112 19c-4.478 0-8.268-2.943-9.543-7a9.97 9.97 0 011.563-3.029m5.858.908a3 3 0 114.243 4.243M9.878 9.878l4.242 4.242M9.88 9.88l-3.29-3.29m7.532 7.532l3.29 3.29M3 3l3.59 3.59m0 0A9.953 9.953 0 0112 5c4.478 0 8.268 2.943 9.543 7a10.025 10.025 0 01-4.132 5.411m0 0L21 21" />
                    </svg>
                  ) : (
                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                    </svg>
                  )}
                </button>
              </div>
            </div>

            {error && (
              <div className="bg-red-500/10 border border-red-500/20 text-red-400 text-xs px-4 py-3 rounded-xl text-center font-medium animate-pulse">
                {error}
              </div>
            )}

            <div>
              <button
                type="submit"
                disabled={loading}
                className="w-full flex justify-center items-center py-3 px-4 bg-accent text-primary text-sm font-bold rounded-xl hover:scale-[1.02] active:scale-95 transition-all duration-200 shadow-lg shadow-accent/20 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {loading ? (
                  <>
                    <svg className="animate-spin -ml-1 mr-3 h-5 w-5 text-primary" fill="none" viewBox="0 0 24 24">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                    </svg>
                    {t("login.signingIn")}
                  </>
                ) : (
                  t("login.signIn")
                )}
              </button>
            </div>
            
            <div className="text-center pt-2">
              <p className="text-sm text-zinc-400">
                {t("login.noAccount")}{" "}
                <Link
                  to="/register"
                  className="font-semibold text-accent hover:text-emerald-400 transition duration-150"
                >
                  {t("login.createOne")}
                </Link>
              </p>
            </div>
          </form>
          ) : !otpSent ? (
          <form className="mt-6 space-y-5" onSubmit={handleSendOtp}>
            <div className="space-y-1 text-left">
              <label htmlFor="otp-email" className="block text-xs font-semibold text-zinc-400 uppercase tracking-wider">
                {t("login.otpEmailLabel")}
              </label>
              <input
                id="otp-email"
                type="email"
                autoComplete="email"
                required
                className="block w-full px-4 py-3 bg-zinc-950/60 border border-white/10 rounded-xl text-white placeholder-zinc-500 text-sm focus:outline-none focus:ring-2 focus:ring-accent focus:border-accent transition duration-200"
                placeholder={t("login.emailPlaceholder")}
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
            </div>

            {error && (
              <div className="bg-red-500/10 border border-red-500/20 text-red-400 text-xs px-4 py-3 rounded-xl text-center font-medium">
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full flex justify-center items-center py-3 px-4 bg-accent text-primary text-sm font-bold rounded-xl hover:scale-[1.02] active:scale-95 transition-all duration-200 shadow-lg shadow-accent/20 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {loading ? t("login.sendingOtp") : t("login.sendOtp")}
            </button>

            <div className="text-center pt-2">
              <p className="text-sm text-zinc-400">
                {t("login.noAccount")}{" "}
                <Link
                  to="/register"
                  className="font-semibold text-accent hover:text-emerald-400 transition duration-150"
                >
                  {t("login.createOne")}
                </Link>
              </p>
            </div>
          </form>
          ) : (
          <form className="mt-6 space-y-5" onSubmit={handleVerifyOtp}>
            <div className="space-y-1 text-left">
              <label htmlFor="login-otp-code" className="block text-xs font-semibold text-zinc-400 uppercase tracking-wider">
                {t("login.otpLabel")}
              </label>
              <input
                id="login-otp-code"
                type="text"
                maxLength={6}
                inputMode="numeric"
                required
                className="block w-full px-4 py-3 bg-zinc-950/60 border border-white/10 rounded-xl text-white placeholder-zinc-500 text-center font-bold tracking-[0.3em] text-base focus:outline-none focus:ring-2 focus:ring-accent focus:border-accent transition duration-200"
                placeholder="123456"
                value={otpCode}
                onChange={(e) => setOtpCode(e.target.value)}
              />
            </div>

            {error && (
              <div className="bg-red-500/10 border border-red-500/20 text-red-400 text-xs px-4 py-3 rounded-xl text-center font-medium">
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full flex justify-center items-center py-3 px-4 bg-accent text-primary text-sm font-bold rounded-xl hover:scale-[1.02] active:scale-95 transition-all duration-200 shadow-lg shadow-accent/20 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {loading ? t("login.verifyingOtp") : t("login.verifyAndSignIn")}
            </button>

            <div className="flex justify-between items-center text-xs pt-1">
              <button
                type="button"
                onClick={() => {
                  setOtpSent(false);
                  setOtpCode("");
                  setOtpMessage("");
                  setError("");
                }}
                className="text-zinc-400 hover:text-white transition"
              >
                {t("login.changeEmail")}
              </button>
              <button
                type="button"
                disabled={loading}
                onClick={handleSendOtp}
                className="font-semibold text-accent hover:text-emerald-400 transition disabled:opacity-50"
              >
                {t("login.resendCode")}
              </button>
            </div>
          </form>
          )}
        </div>
      </div>
    </div>
  );
};

export default Login;
