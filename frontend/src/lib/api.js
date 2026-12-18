import axios from "axios";

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || "http://localhost:5000/api",
  withCredentials: true,
  headers: {
    "Content-Type": "application/json",
  },
});

export function getApiErrorMessage(err, fallback = "Something went wrong. Please try again.") {
  if (err && err.response && err.response.data && typeof err.response.data.message === "string") {
    return err.response.data.message;
  }
  if (err && err.message === "Network Error") {
    return "Cannot reach the server. Please check that the backend is running.";
  }
  return fallback;
}

export default api;
