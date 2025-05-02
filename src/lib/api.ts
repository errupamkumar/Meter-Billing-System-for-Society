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
  withCredentials: true,
});

// Optional: Add interceptors for handling auth tokens, errors, etc.
/*
api.interceptors.request.use(
  (config) => {
    // Add authorization token if available
    // const token = localStorage.getItem('authToken');
    // if (token) {
    //   config.headers.Authorization = `Bearer ${token}`;
    // }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

api.interceptors.response.use(
  (response) => {
    return response;
  },
  (error) => {
    if (error.response && error.response.status === 401) {
      // Handle unauthorized errors (e.g., redirect to login)
      console.log('Unauthorized, redirecting to login...');
      // window.location.href = '/'; // Or use Next.js router if possible
    }
    return Promise.reject(error);
  }
);
*/

export default api;
