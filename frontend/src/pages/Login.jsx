
import React, { useState } from "react";
import { Link, useNavigate } from "react-router-dom";

import {
  Mail,
  Lock,
  LogIn,
  Eye,
  EyeOff,
  Users,
  CalendarCheck,
  Wallet,
  ChartNoAxesCombined,
} from "lucide-react";

import api from "../services/api";
import "./Auth.css";

export default function Login() {
  const navigate = useNavigate();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  // ==========================================
  // LOGIN FUNCTION
  // ==========================================

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError("");

    if (!email.trim() || !password) {
      setError("Please enter your email and password.");
      return;
    }

    try {
      setLoading(true);

      // Send login request
      const response = await api.post("/auth/login", {
        email: email.trim(),
        password,
      });

      const data = response.data;

      // Support common token response field names
      const token = data.access_token || data.token;

      if (!token || typeof token !== "string") {
        throw new Error(
          "Login succeeded, but the authentication token was not returned by the server."
        );
      }

      // Save authentication token
      localStorage.setItem("payflow_token", token);

      // Save logged-in user information
      if (data.user) {
        localStorage.setItem(
          "payflow_user",
          JSON.stringify(data.user)
        );
      } else {
        localStorage.removeItem("payflow_user");
      }

      // Navigate to Dashboard
      navigate("/", { replace: true });

    } catch (err) {
      console.error("Login error:", err);

      localStorage.removeItem("payflow_token");
      localStorage.removeItem("payflow_user");

      const detail = err.response?.data?.detail;

      setError(
        typeof detail === "string"
          ? detail
          : err.message || "Login failed. Please try again."
      );

    } finally {
      setLoading(false);
    }
  };

  // ==========================================
  // LOGIN PAGE UI
  // ==========================================

  return (
    <div className="auth-screen">

      {/* LEFT SECTION */}

      <section className="auth-left">

        <div className="auth-card">

          {/* BRAND */}

          <div className="auth-brand">
            <div className="auth-brand-icon">
              <Users size={30} />
            </div>

            <div>
              <h1>HR Payroll</h1>
              <p>HR & Payroll Management System</p>
            </div>
          </div>

          {/* AUTH TABS */}

          <div className="auth-tabs">

            <Link to="/login" className="auth-tab active">
              <LogIn size={19} />
              Login
            </Link>

            <Link to="/register" className="auth-tab">
              <Users size={19} />
              Register
            </Link>

          </div>

          {/* HEADING */}

          <div className="auth-heading">
            <h2>Welcome Back</h2>
            <p>Sign in to your HR Payroll account</p>
          </div>

          {/* ERROR */}

          {error && (
            <div className="auth-error" role="alert">
              {error}
            </div>
          )}

          {/* LOGIN FORM */}

          <form onSubmit={handleSubmit}>

            {/* EMAIL */}

            <label>Email address</label>

            <div className="auth-input">
              <Mail size={20} />

              <input
                type="email"
                placeholder="Enter your email address"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                autoComplete="email"
                required
              />
            </div>

            {/* PASSWORD */}

            <label>Password</label>

            <div className="auth-input">
              <Lock size={20} />

              <input
                type={showPassword ? "text" : "password"}
                placeholder="Enter your password"
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                autoComplete="current-password"
                required
              />

              <button
                type="button"
                className="password-toggle"
                onClick={() => setShowPassword(!showPassword)}
                aria-label={
                  showPassword ? "Hide password" : "Show password"
                }
              >
                {showPassword
                  ? <EyeOff size={20} />
                  : <Eye size={20} />
                }
              </button>

            </div>

            {/* LOGIN OPTIONS */}

            <div className="auth-options">

              <label className="remember-option">
                <input type="checkbox" />
                Remember me
              </label>

              <span className="forgot-password">
                Forgot password?
              </span>

            </div>

            {/* LOGIN BUTTON */}

            <button
              className="auth-submit"
              type="submit"
              disabled={loading}
            >
              <LogIn size={20} />

              {loading ? "Signing in..." : "Login"}
            </button>

          </form>

          {/* REGISTER LINK */}

          <p className="auth-bottom-text">
            Don't have an account?{" "}
            <Link to="/register">Register</Link>
          </p>

        </div>

      </section>

      {/* RIGHT SECTION */}

      <AuthShowcase />

    </div>
  );
}


// ==========================================
// AUTHENTICATION SHOWCASE
// ==========================================

function AuthShowcase() {
  return (
    <section className="auth-right">

      <div className="showcase-content">

        <span className="showcase-label">
          SMART HR MANAGEMENT
        </span>

        <h2>
          Manage Your People, Attendance & Payroll Seamlessly
        </h2>

        <p className="showcase-description">
          A complete HR solution to manage employees, leaves,
          attendance, payroll and reports — all in one place.
        </p>

        {/* FEATURES */}

        <div className="showcase-features">

          <div>
            <Users />
            <span>Employee Management</span>
          </div>

          <div>
            <CalendarCheck />
            <span>Attendance & Leaves</span>
          </div>

          <div>
            <Wallet />
            <span>Payroll & Payslips</span>
          </div>

          <div>
            <ChartNoAxesCombined />
            <span>Reports & Analytics</span>
          </div>

        </div>

        {/* DASHBOARD ILLUSTRATION */}

        <div className="dashboard-illustration">

          <div className="mock-laptop">

            <div className="mock-topbar">
              <strong>✦ HR Payroll</strong>
              <span className="mock-avatar">U</span>
            </div>

            <div className="mock-body">

              <div className="mock-sidebar">
                <i />
                <i />
                <i />
                <i />
                <i />
              </div>

              <div className="mock-dashboard">

                <strong>Dashboard</strong>

                <div className="mock-stats">
                  <div>
                    <small>Employees</small>
                    <b>248</b>
                  </div>

                  <div>
                    <small>Attendance</small>
                    <b>92%</b>
                  </div>
                </div>

                <div className="mock-chart">
                  <span />
                  <span />
                  <span />
                  <span />
                  <span />
                  <span />
                </div>

                <div className="mock-bottom">
                  <i />
                  <i />
                  <i />
                </div>

              </div>

            </div>

          </div>

          <div className="mock-calendar">
            <CalendarCheck size={28} />
            <strong>November 2026</strong>
            <span>Payroll calendar</span>
          </div>

        </div>

      </div>

    </section>
  );
}
