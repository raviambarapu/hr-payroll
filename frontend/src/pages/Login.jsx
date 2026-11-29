import React, { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  Mail, Lock, LogIn, Eye, EyeOff, Users,
  CalendarCheck, Wallet, ChartNoAxesCombined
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

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError("");

    try {
      setLoading(true);

      const response = await api.post("/auth/login", {
        email: email.trim(),
        password
      });

      localStorage.setItem("payflow_token", response.data.access_token);
      localStorage.setItem(
        "payflow_user",
        JSON.stringify(response.data.user)
      );

      navigate("/", { replace: true });
    } catch (err) {
      setError(
        err.response?.data?.detail || "Login failed. Please try again."
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-screen">
      <section className="auth-left">
        <div className="auth-card">
          <div className="auth-brand">
            <div className="auth-brand-icon">
              <Users size={30} />
            </div>
            <div>
              <h1>HR Payroll</h1>
              <p>HR & Payroll Management System</p>
            </div>
          </div>

          <div className="auth-tabs">
            <Link to="/login" className="auth-tab active">
              <LogIn size={19} /> Login
            </Link>
            <Link to="/register" className="auth-tab">
              <Users size={19} /> Register
            </Link>
          </div>

          <div className="auth-heading">
            <h2>Welcome Back</h2>
            <p>Sign in to your HR Payroll account</p>
          </div>

          {error && <div className="auth-error">{error}</div>}

          <form onSubmit={handleSubmit}>
            <label>Email address</label>
            <div className="auth-input">
              <Mail size={20} />
              <input
                type="email"
                placeholder="Enter your email address"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />
            </div>

            <label>Password</label>
            <div className="auth-input">
              <Lock size={20} />
              <input
                type={showPassword ? "text" : "password"}
                placeholder="Enter your password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
              />
              <button
                type="button"
                className="password-toggle"
                onClick={() => setShowPassword(!showPassword)}
              >
                {showPassword ? <EyeOff size={20} /> : <Eye size={20} />}
              </button>
            </div>

            <div className="auth-options">
              <label className="remember-option">
                <input type="checkbox" />
                Remember me
              </label>
              <span className="forgot-password">Forgot password?</span>
            </div>

            <button className="auth-submit" type="submit" disabled={loading}>
              <LogIn size={20} />
              {loading ? "Signing in..." : "Login"}
            </button>
          </form>

          <p className="auth-bottom-text">
            Don't have an account? <Link to="/register">Register</Link>
          </p>
        </div>
      </section>

      <AuthShowcase />
    </div>
  );
}

function AuthShowcase() {
  return (
    <section className="auth-right">
      <div className="showcase-content">
        <span className="showcase-label">SMART HR MANAGEMENT</span>

        <h2>
          Manage Your People, Attendance & Payroll Seamlessly
        </h2>

        <p className="showcase-description">
          A complete HR solution to manage employees, leaves,
          attendance, payroll and reports — all in one place.
        </p>

        <div className="showcase-features">
          <div><Users /><span>Employee Management</span></div>
          <div><CalendarCheck /><span>Attendance & Leaves</span></div>
          <div><Wallet /><span>Payroll & Payslips</span></div>
          <div><ChartNoAxesCombined /><span>Reports & Analytics</span></div>
        </div>

        <div className="dashboard-illustration">
          <div className="mock-laptop">
            <div className="mock-topbar">
              <strong>✦ HR Payroll</strong>
              <span className="mock-avatar">U</span>
            </div>
            <div className="mock-body">
              <div className="mock-sidebar">
                <i /><i /><i /><i /><i />
              </div>
              <div className="mock-dashboard">
                <strong>Dashboard</strong>
                <div className="mock-stats">
                  <div><small>Employees</small><b>248</b></div>
                  <div><small>Attendance</small><b>92%</b></div>
                </div>
                <div className="mock-chart">
                  <span /><span /><span /><span /><span /><span />
                </div>
                <div className="mock-bottom">
                  <i /><i /><i />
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