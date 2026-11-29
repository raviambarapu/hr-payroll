import React, { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  Mail, Lock, User, UserPlus, Eye, EyeOff, Users,
  CalendarCheck, Wallet, ChartNoAxesCombined
} from "lucide-react";
import api from "../services/api";
import "./Auth.css";

export default function Register() {
  const navigate = useNavigate();

  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError("");

    if (password !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }

    if (password.length < 8) {
      setError("Password must contain at least 8 characters.");
      return;
    }

    try {
      setLoading(true);

      await api.post("/auth/register", {
        full_name: fullName.trim(),
        email: email.trim(),
        password
      });

      navigate("/login", {
        replace: true,
        state: { message: "Account created successfully. Please log in." }
      });
    } catch (err) {
      setError(
        err.response?.data?.detail || "Registration failed. Please try again."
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
            <Link to="/login" className="auth-tab">
              <User size={19} /> Login
            </Link>
            <Link to="/register" className="auth-tab active">
              <UserPlus size={19} /> Register
            </Link>
          </div>

          <div className="auth-heading">
            <h2>Create Account</h2>
            <p>Register to access your HR Payroll account</p>
          </div>

          {error && <div className="auth-error">{error}</div>}

          <form onSubmit={handleSubmit}>
            <label>Full name</label>
            <div className="auth-input">
              <User size={20} />
              <input
                type="text"
                placeholder="Enter your full name"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                minLength={2}
                maxLength={150}
                required
              />
            </div>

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
                placeholder="Create a password (minimum 8 characters)"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                minLength={8}
                maxLength={128}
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

            <label>Confirm password</label>
            <div className="auth-input">
              <Lock size={20} />
              <input
                type={showPassword ? "text" : "password"}
                placeholder="Confirm your password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                required
              />
            </div>

            <button className="auth-submit" type="submit" disabled={loading}>
              <UserPlus size={20} />
              {loading ? "Creating account..." : "Create Account"}
            </button>
          </form>

          <p className="auth-bottom-text">
            Already have an account? <Link to="/login">Login</Link>
          </p>
        </div>
      </section>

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
    </div>
  );
}