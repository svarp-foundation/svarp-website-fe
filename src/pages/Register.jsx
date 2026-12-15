import { useState } from "react";
import { useAuth } from "../context/AuthContext";
import { useNavigate, Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { background } from "../assets/assets";

const Register = () => {
  const [step, setStep] = useState(1); // 1: Email & Password, 2: OTP Verification
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [otpCode, setOtpCode] = useState("");
  const [otpMessage, setOtpMessage] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const { register, sendOtp } = useAuth();
  const navigate = useNavigate();
  const { t } = useTranslation();

  const handleRequestOtp = async (e) => {
    e.preventDefault();
    setError("");
    setOtpMessage("");

    if (password !== confirmPassword) {
      setError(t("register.passwordMismatch"));
      return;
    }
    if (password.length < 6) {
      setError(t("register.passwordMinLength"));
      return;
    }

    setLoading(true);
    try {
      await sendOtp(email.trim(), "signup");
      setStep(2);
      setOtpMessage(t("register.otpSentMessage", { email: email.trim() }));
    } catch (err) {
      setError(err.message || t("register.registerError"));
    } finally {
      setLoading(false);
    }
  };

  const handleResendOtp = async () => {
    setError("");
    setOtpMessage("");
    setLoading(true);
    try {
      await sendOtp(email.trim(), "signup");
      setOtpMessage(t("register.otpResentMessage", { email: email.trim() }));
    } catch (err) {
      setError(err.message || t("register.registerError"));
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");

    if (!otpCode.trim()) {
      setError("Please enter the 6-digit verification code.");
      return;
    }

    setLoading(true);
    try {
      await register(email.trim(), password, "consumer", otpCode.trim());
      navigate("/");
    } catch (err) {
      setError(err.message || t("register.registerError"));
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
            Start your journey to a <br />
            <span className="bg-gradient-to-r from-accent to-emerald-300 bg-clip-text text-transparent">
              safer, greener career
            </span>
          </h1>
          <p className="text-zinc-300 text-sm leading-relaxed">
            {t("register.heroDesc")}
          </p>
        </div>

        {/* Footer info */}
        <div className="relative z-10 text-xs text-zinc-500 font-medium">
          {t("register.copyright", { year: new Date().getFullYear() })}
        </div>
      </div>

      {/* Right panel: Glassmorphic Register Form Container */}
      <div className="w-full lg:w-1/2 flex items-center justify-center p-6 sm:p-12 relative overflow-hidden">
        <div className="absolute top-1/4 left-1/4 w-72 h-72 bg-accent/5 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute bottom-1/4 right-1/4 w-80 h-80 bg-emerald-500/5 rounded-full blur-3xl pointer-events-none" />

        <div className="w-full max-w-md space-y-8 bg-zinc-900/50 backdrop-blur-xl border border-white/10 p-8 sm:p-10 rounded-3xl shadow-2xl relative z-10">
          <div className="space-y-2 text-center lg:text-left">
            <h2 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight">
              {t("register.title")}
            </h2>
            <p className="text-sm text-zinc-400">
              {t("register.subtitle")}
            </p>
          </div>

          {/* Step Indicator */}
          <div className="flex items-center justify-center lg:justify-start gap-2 text-xs font-semibold">
            <span className={step === 1 ? "text-accent" : "text-emerald-400"}>
              {t("register.stepDetails")}
            </span>
            <span className="text-zinc-600">→</span>
            <span className={step === 2 ? "text-accent" : "text-zinc-500"}>
              {t("register.stepOtp")}
            </span>
          </div>

          {otpMessage && (
            <div className="bg-emerald-500/10 border border-emerald-500/20 text-emerald-300 text-xs px-4 py-3 rounded-xl text-center font-medium">
              {otpMessage}
            </div>
          )}

          {step === 1 ? (
          <form className="mt-6 space-y-5" onSubmit={handleRequestOtp}>
            {/* Email field */}
            <div className="space-y-1 text-left">
              <label htmlFor="email" className="block text-xs font-semibold text-zinc-400 uppercase tracking-wider">
                {t("register.emailLabel")}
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
                  placeholder={t("register.emailPlaceholder")}
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                />
              </div>
            </div>

            {/* Password field */}
            <div className="space-y-1 text-left">
              <label htmlFor="password" className="block text-xs font-semibold text-zinc-400 uppercase tracking-wider">
                {t("register.passwordLabel")}
              </label>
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
                  autoComplete="new-password"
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

            {/* Confirm Password field */}
            <div className="space-y-1 text-left">
              <label htmlFor="confirmPassword" className="block text-xs font-semibold text-zinc-400 uppercase tracking-wider">
                {t("register.confirmPasswordLabel")}
              </label>
              <div className="relative rounded-xl shadow-sm">
                <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-zinc-500">
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
                  </svg>
                </div>
                <input
                  id="confirmPassword"
                  name="confirmPassword"
                  type={showConfirmPassword ? "text" : "password"}
                  autoComplete="new-password"
                  required
                  className="block w-full pl-11 pr-10 py-3 bg-zinc-950/60 border border-white/10 rounded-xl text-white placeholder-zinc-500 text-sm focus:outline-none focus:ring-2 focus:ring-accent focus:border-accent transition duration-200"
                  placeholder="••••••••"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                />
                <button
                  type="button"
                  onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                  className="absolute inset-y-0 right-0 pr-3 flex items-center text-zinc-500 hover:text-white transition-colors"
                >
                  {showConfirmPassword ? (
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
                {loading ? t("register.sendingOtp") : t("register.sendVerificationCode")}
              </button>
            </div>
            
            <div className="text-center pt-2">
              <p className="text-sm text-zinc-400">
                {t("register.hasAccount")}{" "}
                <Link
                  to="/login"
                  className="font-semibold text-accent hover:text-emerald-400 transition duration-150"
                >
                  {t("register.signIn")}
                </Link>
              </p>
            </div>
          </form>
          ) : (
          <form className="mt-6 space-y-5" onSubmit={handleSubmit}>
            <div className="space-y-1 text-left">
              <label htmlFor="register-otp-code" className="block text-xs font-semibold text-zinc-400 uppercase tracking-wider">
                {t("register.otpLabel")}
              </label>
              <input
                id="register-otp-code"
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
              {loading ? t("register.creating") : t("register.verifyAndCreate")}
            </button>

            <div className="flex justify-between items-center text-xs pt-1">
              <button
                type="button"
                onClick={() => {
                  setStep(1);
                  setOtpCode("");
                  setOtpMessage("");
                  setError("");
                }}
                className="text-zinc-400 hover:text-white transition"
              >
                {t("register.backToDetails")}
              </button>
              <button
                type="button"
                disabled={loading}
                onClick={handleResendOtp}
                className="font-semibold text-accent hover:text-emerald-400 transition disabled:opacity-50"
              >
                {t("register.resendCode")}
              </button>
            </div>
          </form>
          )}
        </div>
      </div>
    </div>
  );
};

export default Register;
