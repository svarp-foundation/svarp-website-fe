import { createContext, useContext, useState, useEffect } from "react";

const AuthContext = createContext();

export const useAuth = () => useContext(AuthContext);

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [token, setToken] = useState(localStorage.getItem("token"));
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    if (token) {
      fetchUser(token);
    } else {
      setIsLoading(false);
    }
  }, [token]);

  const fetchUser = async (authToken) => {
    try {
      const response = await fetch(
        `${import.meta.env.VITE_API_BASE_URL}/auth/me`,
        {
          headers: {
            Authorization: `Bearer ${authToken}`,
          },
        },
      );

      if (response.ok) {
        const userData = await response.json();
        setUser(userData);
        return userData;
      } else {
        logout();
        return null;
      }
    } catch (error) {
      console.error("Failed to fetch user", error);
      logout();
      return null;
    } finally {
      setIsLoading(false);
    }
  };

  const login = async (email, password) => {
    const formData = new FormData();
    formData.append("username", email);
    formData.append("password", password);

    const response = await fetch(
      `${import.meta.env.VITE_API_BASE_URL}/auth/token`,
      {
        method: "POST",
        body: formData,
      },
    );

    if (!response.ok) {
      const errorData = await response.json();
      throw new Error(errorData.detail || "Login failed");
    }

    const data = await response.json();
    const accessToken = data.access_token;
    localStorage.setItem("token", accessToken);
    setToken(accessToken);
    return await fetchUser(accessToken);
  };

  const loginWithToken = (accessToken) => {
    localStorage.setItem("token", accessToken);
    setToken(accessToken);
    // User will be fetched by useEffect
  };

  const sendOtp = async (email, purpose = "login") => {
    const response = await fetch(
      `${import.meta.env.VITE_API_BASE_URL}/auth/otp/send`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ email, purpose }),
      },
    );

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      throw new Error(errorData.detail || "Failed to send verification code");
    }

    return await response.json();
  };

  const verifyOtp = async (email, otpCode, purpose = "login") => {
    const response = await fetch(
      `${import.meta.env.VITE_API_BASE_URL}/auth/otp/verify`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ email, otp_code: otpCode, purpose }),
      },
    );

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      throw new Error(errorData.detail || "Invalid or expired OTP code");
    }

    const data = await response.json();
    const accessToken = data.access_token;
    localStorage.setItem("token", accessToken);
    setToken(accessToken);
    return await fetchUser(accessToken);
  };

  const register = async (email, password, role = "consumer", otpCode = null) => {
    const response = await fetch(
      `${import.meta.env.VITE_API_BASE_URL}/auth/register`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ email, password, role, otp_code: otpCode }),
      },
    );

    if (!response.ok) {
      const errorData = await response.json();
      throw new Error(errorData.detail || "Registration failed");
    }

    // Auto login after register
    await login(email, password);
  };

  const logout = () => {
    localStorage.removeItem("token");
    setToken(null);
    setUser(null);
  };

  const value = {
    user,
    token,
    login,
    loginWithToken,
    sendOtp,
    verifyOtp,
    register,
    logout,
    isLoading,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};
