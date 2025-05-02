import axios from 'axios';

// Determine the base URL based on the environment
// In development, use localhost:8080 (Spring Boot default)
// In production, you'll need to configure this based on your deployment
const baseURL = process.env.NEXT_PUBLIC_API_BASE_URL || 'http://localhost:8080/api';

export const api = axios.create({
  baseURL: baseURL,
  headers: {
    'Content-Type': 'application/json',
  },
  // Include credentials (like cookies or authorization headers) in requests
  // This is important if using session-based auth or tokens stored in cookies
  // For JWT in header, we'll use an interceptor instead.
  // withCredentials: true, // Keep false if using Authorization header for JWT
});

// Add a request interceptor to include the JWT token
api.interceptors.request.use(
  (config) => {
    // Check if running on the client side before accessing localStorage
    if (typeof window !== 'undefined') {
      const token = localStorage.getItem('authToken');
      if (token) {
        config.headers.Authorization = `Bearer ${token}`;
      }
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);


// Optional: Add interceptors for handling errors, etc.
api.interceptors.response.use(
  (response) => {
    return response;
  },
  (error) => {
    if (typeof window !== 'undefined' && error.response && error.response.status === 401) {
      // Handle unauthorized errors (e.g., redirect to login)
      console.log('Unauthorized or Token Expired, redirecting to login...');
      // Clear potentially invalid token
      localStorage.removeItem('authToken');
      // Redirect to login page
      // Use window.location for simplicity outside of component context
      if (window.location.pathname !== '/') {
          window.location.href = '/';
      }
    }
    return Promise.reject(error);
  }
);


export default api;
