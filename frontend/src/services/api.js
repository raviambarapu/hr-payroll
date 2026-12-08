
import axios from "axios";

// ==========================================
// API BASE URL CONFIGURATION
// ==========================================

const API_BASE_URL = import.meta.env.PROD
  ? "/api"
  : "http://127.0.0.1:8000/api";


// ==========================================
// CREATE AXIOS INSTANCE
// ==========================================

const api = axios.create({
  baseURL: API_BASE_URL,
  timeout: 30000,
  headers: {
    "Content-Type": "application/json",
    Accept: "application/json",
  },
});


// ==========================================
// REQUEST INTERCEPTOR
// Automatically attach JWT token
// ==========================================

api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem("payflow_token");

    if (token) {
      config.headers = config.headers || {};
      config.headers.Authorization = `Bearer ${token}`;
    }

    return config;
  },
  (error) => Promise.reject(error)
);


// ==========================================
// RESPONSE INTERCEPTOR
// Centralized API error handling
// ==========================================

api.interceptors.response.use(
  (response) => response,

  (error) => {
    if (error.response) {
      const status = error.response.status;
      const detail = error.response.data?.detail;

      console.error("API Error:", {
        status,
        detail,
        url: error.config?.url,
      });

      if (status === 401) {
        console.warn(
          "Your authentication token is invalid or expired. Please log in again."
        );

        // Do not silently continue using an invalid token.
        // The login flow should issue and save a fresh token.
      }

      if (status === 403) {
        console.warn(
          "You do not have permission to perform this action."
        );
      }

      if (status === 404) {
        console.warn(
          "Requested API endpoint was not found."
        );
      }

      if (status === 422) {
        console.warn(
          "Please check the submitted form data.",
          detail
        );
      }

      if (status >= 500) {
        console.error(
          "Internal server error. Please try again later."
        );
      }
    } else if (error.request) {
      console.error(
        "Backend server is not responding. Check your API connection."
      );
    } else {
      console.error(
        "Request configuration error:",
        error.message
      );
    }

    return Promise.reject(error);
  }
);


// ==========================================
// EXPORT API INSTANCE
// ==========================================

export default api;
