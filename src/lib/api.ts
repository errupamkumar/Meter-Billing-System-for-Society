import axios from 'axios';
import { toast } from '@/hooks/use-toast';

const api = axios.create({
  baseURL: process.env.NEXT_PUBLIC_API_BASE_URL || 'http://localhost:8080/api', // Ensure /api suffix if needed by backend
  headers: {
    'Content-Type': 'application/json',
  },
});

// Request interceptor to add the auth token
api.interceptors.request.use(
  (config) => {
    if (typeof window !== 'undefined') {
      const token = localStorage.getItem('authToken');
      // Ensure token is not "undefined" or "null" as a string
      if (token && token !== "undefined" && token !== "null") {
        config.headers.Authorization = `Bearer ${token}`;
      } else if (token === "undefined" || token === "null") {
        // If the token is literally "undefined" or "null", remove it to avoid sending invalid header
        localStorage.removeItem('authToken');
      }
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// Response interceptor to handle 401 errors (e.g., token expired)
api.interceptors.response.use(
  (response) => {
    return response;
  },
  (error) => {
    if (error.response && error.response.status === 401) {
      if (typeof window !== 'undefined') {
        console.warn('API request unauthorized (401). Clearing auth data and redirecting to login.');
        localStorage.removeItem('authToken');
        localStorage.removeItem('userId'); // Also clear userId
        localStorage.removeItem('userName');
        localStorage.removeItem('userEmail');
        localStorage.removeItem('userRole');

        // Avoid infinite loops if already on login page or error occurs during login itself
        if (window.location.pathname !== '/') {
          toast({
            title: 'Session Expired',
            description: 'Your session has expired. Please log in again.',
            variant: 'destructive',
          });
          window.location.href = '/'; // Force redirect to login
        }
      }
    }
    return Promise.reject(error);
  }
);

export { api };
