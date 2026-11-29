
import React, { useEffect, useState } from "react";
import api from "../../services/api";
import "./Settings.css";

const initialSettings = {
  company_name: "",
  company_email: "",
  phone: "",
  address: "",
  website: "",
  country: "India",
  currency: "INR",
  currency_symbol: "₹",
  payroll_day: 1,
  payment_method: "Bank Transfer",
  financial_year: "April-March",
};

function Settings() {
  const [form, setForm] = useState(initialSettings);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  const loadSettings = async () => {
    setLoading(true);
    setError("");
    try {
      const response = await api.get("/settings");
      setForm({ ...initialSettings, ...response.data });
    } catch (err) {
      setError("Unable to load settings. Please check the backend.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadSettings();
  }, []);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm((prev) => ({
      ...prev,
      [name]: name === "payroll_day" ? Number(value) : value,
    }));
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    setMessage("");
    setError("");

    try {
      const response = await api.put("/settings", form);
      if (response.data.settings) {
        setForm({ ...initialSettings, ...response.data.settings });
      }
      setMessage("Company settings saved successfully.");
    } catch (err) {
      setError(
        err.response?.data?.detail || "Unable to save settings. Please try again."
      );
    } finally {
      setSaving(false);
    }
  };

  const handleReset = () => {
    loadSettings();
    setMessage("");
  };

  if (loading) {
    return (
      <div className="settings-loading">
        <div className="settings-spinner"></div>
        <p>Loading company settings...</p>
      </div>
    );
  }

  return (
    <div className="settings-page">
      <div className="settings-header">
        <div>
          <span className="settings-eyebrow">CONFIGURATION</span>
          <h1>Company Settings</h1>
          <p>Manage your organization details and payroll preferences.</p>
        </div>
        <div className="settings-header-icon">⚙</div>
      </div>

      {message && <div className="settings-success">✓ {message}</div>}
      {error && <div className="settings-error">{error}</div>}

      <form onSubmit={handleSave}>
        <section className="settings-card">
          <div className="settings-card-heading">
            <div className="settings-icon">🏢</div>
            <div>
              <h2>Company Information</h2>
              <p>Basic information about your organization.</p>
            </div>
          </div>

          <div className="settings-grid">
            <div className="settings-field">
              <label>Company Name *</label>
              <input
                name="company_name"
                value={form.company_name}
                onChange={handleChange}
                placeholder="Enter company name"
                required
              />
            </div>

            <div className="settings-field">
              <label>Company Email</label>
              <input
                type="email"
                name="company_email"
                value={form.company_email}
                onChange={handleChange}
                placeholder="company@example.com"
              />
            </div>

            <div className="settings-field">
              <label>Phone Number</label>
              <input
                name="phone"
                value={form.phone}
                onChange={handleChange}
                placeholder="Enter phone number"
              />
            </div>

            <div className="settings-field">
              <label>Website</label>
              <input
                name="website"
                value={form.website}
                onChange={handleChange}
                placeholder="https://www.example.com"
              />
            </div>

            <div className="settings-field">
              <label>Country</label>
              <input
                name="country"
                value={form.country}
                onChange={handleChange}
                placeholder="Enter country"
              />
            </div>

            <div className="settings-field settings-full">
              <label>Company Address</label>
              <textarea
                name="address"
                value={form.address}
                onChange={handleChange}
                placeholder="Enter complete company address"
                rows="3"
              />
            </div>
          </div>
        </section>

        <section className="settings-card">
          <div className="settings-card-heading">
            <div className="settings-icon">💰</div>
            <div>
              <h2>Payroll Preferences</h2>
              <p>Configure your company's payroll processing details.</p>
            </div>
          </div>

          <div className="settings-grid">
            <div className="settings-field">
              <label>Currency</label>
              <select
                name="currency"
                value={form.currency}
                onChange={handleChange}
              >
                <option value="INR">INR - Indian Rupee</option>
                <option value="USD">USD - US Dollar</option>
                <option value="EUR">EUR - Euro</option>
                <option value="GBP">GBP - British Pound</option>
              </select>
            </div>

            <div className="settings-field">
              <label>Currency Symbol</label>
              <input
                name="currency_symbol"
                value={form.currency_symbol}
                onChange={handleChange}
                placeholder="₹"
              />
            </div>

            <div className="settings-field">
              <label>Payroll Processing Day</label>
              <select
                name="payroll_day"
                value={form.payroll_day}
                onChange={handleChange}
              >
                {Array.from({ length: 28 }, (_, i) => i + 1).map((day) => (
                  <option key={day} value={day}>
                    {day}{day === 1 ? "st" : day === 2 ? "nd" : day === 3 ? "rd" : "th"} of every month
                  </option>
                ))}
              </select>
            </div>

            <div className="settings-field">
              <label>Payment Method</label>
              <select
                name="payment_method"
                value={form.payment_method}
                onChange={handleChange}
              >
                <option value="Bank Transfer">Bank Transfer</option>
                <option value="UPI">UPI</option>
                <option value="Cheque">Cheque</option>
                <option value="Cash">Cash</option>
              </select>
            </div>

            <div className="settings-field">
              <label>Financial Year</label>
              <select
                name="financial_year"
                value={form.financial_year}
                onChange={handleChange}
              >
                <option value="April-March">April - March</option>
                <option value="January-December">January - December</option>
              </select>
            </div>
          </div>
        </section>

        <div className="settings-actions">
          <button
            type="button"
            className="settings-reset-btn"
            onClick={handleReset}
            disabled={saving}
          >
            Reset Changes
          </button>
          <button
            type="submit"
            className="settings-save-btn"
            disabled={saving}
          >
            {saving ? "Saving..." : "Save Changes"}
          </button>
        </div>
      </form>
    </div>
  );
}

export default Settings;
