"use client";

import { createContext, useContext, useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import axios from "axios";

const API = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8080";
console.log("API URL:", API);
const TOKEN_KEY = "jwt_token";

const AuthContext = createContext(null);

export function decodeJwt(token) {
  try {
    const base64 = token.split(".")[1].replace(/-/g, "+").replace(/_/g, "/");
    const pad = base64.length % 4 ? "=".repeat(4 - (base64.length % 4)) : "";
    return JSON.parse(atob(base64 + pad));
  } catch {
    return null;
  }
}

function userFromToken(jwtToken) {
  const claims = decodeJwt(jwtToken);
  if (!claims) return null;
  return { id: claims.userId, email: claims.sub, role: claims.role };
}

export function AuthProvider({ children }) {
  const [token, setToken] = useState(null);
  const [user, setUser] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const router = useRouter();

  // ✅ Restore auth from token on refresh
  useEffect(() => {
    const storedToken = localStorage.getItem(TOKEN_KEY);

    if (storedToken) {
      setToken(storedToken);
      setUser(userFromToken(storedToken));

      // attach globally
      axios.defaults.headers.common["Authorization"] = `Bearer ${storedToken}`;
    }

    setIsLoading(false);
  }, []);

  // ✅ LOGIN
  const signIn = async (email, password) => {
    const response = await axios.post(`${API}/api/auth/login`, {
      email,
      password,
    });

    const jwtToken = response.data?.data?.token;
    const userData = response.data?.data?.user;

    if (jwtToken) {
      localStorage.setItem(TOKEN_KEY, jwtToken);
      setToken(jwtToken);

      axios.defaults.headers.common["Authorization"] = `Bearer ${jwtToken}`;
    }

    if (userData) {
      setUser(userData);
    } else if (jwtToken) {
      setUser(userFromToken(jwtToken));
    }

    return response.data.data;
  };

  // ✅ SIGN UP
  const signUp = async (name, email, phone, password) => {
    const response = await axios.post(`${API}/api/users/register`, {
      name,
      email,
      phone,
      password,
    });

    return response.data.data;
  };

  // ✅ LOGOUT
  const signOut = () => {
    localStorage.removeItem(TOKEN_KEY);
    setToken(null);
    setUser(null);

    delete axios.defaults.headers.common["Authorization"];

    router.push("/");
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        isLoading,

        // 🔥 IMPORTANT FIX: JWT alone defines authentication
        isAuthenticated: !!token,

        signIn,
        signUp,
        signOut,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}