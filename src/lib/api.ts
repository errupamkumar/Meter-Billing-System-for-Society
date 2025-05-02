import axios from 'axios';

// Determine the base URL based on the environment
// In development, use localhost:8080 (Spring Boot default)
// In production, you'll need to configure this based on your deployment
// Ensure NEXT_PUBLIC_API_BASE_URL is set in your environment (.env.local or deployment settings)
// If running both frontend and backend locally, 'http://localhost:8080' is typical for the Spring Boot backend API.
const baseURL = process.env.NEXT_PUBLIC_API_BASE_URL || 'http://localhost:8080/api';
console.log(`[API Client] Using base URL: ${baseURL}`); // Log the URL being used

export const api = axios.create({
  baseURL: baseURL,
  headers: {
    'Content-Type': 'application/json',
  },
  // Set a timeout for requests (e.g., 10 seconds)
  timeout: 10000,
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
        console.log("[API Client] Auth token added to request header.");
      } else {
        console.log("[API Client] No auth token found in localStorage.");
      }
    }
    console.log(`[API Client] Making request to: ${config.url}`);
    return config;
  },
  (error) => {
     console.error('[API Client] Request error:', error);
    return Promise.reject(error);
  }
);


// Optional: Add interceptors for handling errors, etc.
api.interceptors.response.use(
  (response) => {
    console.log(`[API Client] Response received from: ${response.config.url}, Status: ${response.status}`);
    return response;
  },
  (error) => {
     console.error(`[API Client] Response error for URL: ${error.config?.url}`);
     if (error.response) {
       // The request was made and the server responded with a status code
       // that falls out of the range of 2xx
       console.error('[API Client] Error Response Status:', error.response.status);
       console.error('[API Client] Error Response Data:', error.response.data);
       console.error('[API Client] Error Response Headers:', error.response.headers);

       if (typeof window !== 'undefined' && error.response.status === 401) {
         // Handle unauthorized errors (e.g., redirect to login)
         console.warn('[API Client] Unauthorized or Token Expired, redirecting to login...');
         // Clear potentially invalid token
         localStorage.removeItem('authToken');
         // Redirect to login page
         // Use window.location for simplicity outside of component context
         if (window.location.pathname !== '/') {
             window.location.href = '/';
         }
       }

     } else if (error.request) {
       // The request was made but no response was received
       // `error.request` is an instance of XMLHttpRequest in the browser and an instance of
       // http.ClientRequest in node.js
       console.error('[API Client] No response received:', error.request);
       // This is likely the "Could not connect" error scenario.
       // The toast message in the component already handles this.
     } else {
       // Something happened in setting up the request that triggered an Error
       console.error('[API Client] Error setting up request:', error.message);
     }
     console.error('[API Client] Full error config:', error.config);
    return Promise.reject(error);
  }
);


export default api;
