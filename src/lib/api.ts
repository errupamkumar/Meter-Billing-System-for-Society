import axios from 'axios';

// Determine the base URL based on the environment
const baseURL = process.env.NEXT_PUBLIC_API_BASE_URL || 'http://localhost:8080/api';
console.log(`[API Client] Using base URL: ${baseURL}`);

export const api = axios.create({
  baseURL: baseURL,
  headers: {
    'Content-Type': 'application/json',
  },
  timeout: 10000,
  // withCredentials: true, // Keep false if using Authorization header for JWT
});

// Add a request interceptor to include the JWT token
api.interceptors.request.use(
  (config) => {
    const fullUrl = `${config.baseURL}${config.url}`;
    console.log(`[API Client] Making ${config.method?.toUpperCase()} request to: ${fullUrl}`);
    // Check if running on the client side before accessing localStorage
    if (typeof window !== 'undefined') {
      const token = localStorage.getItem('authToken');
      if (token) {
        config.headers.Authorization = `Bearer ${token}`;
        // console.log("[API Client] Auth token found and added to request header."); // Avoid logging token itself
      } else {
        console.warn("[API Client] No auth token found in localStorage.");
      }
    } else {
       console.log("[API Client] Running on server side, localStorage not accessed for token.");
    }
    return config;
  },
  (error) => {
     console.error('[API Client] Request setup error:', error.message, error.config);
    return Promise.reject(error);
  }
);


// Add interceptors for handling errors, etc.
api.interceptors.response.use(
  (response) => {
    console.log(`[API Client] Response received from: ${response.config.url}, Status: ${response.status}`);
    return response;
  },
  (error) => {
     const requestUrl = error.config?.url;
     console.error(`[API Client] Response error for URL: ${requestUrl}`);
     if (error.response) {
       console.error('[API Client] Error Response Status:', error.response.status);
       console.error('[API Client] Error Response Data:', JSON.stringify(error.response.data, null, 2));

       if (typeof window !== 'undefined' && error.response.status === 401) {
         console.warn('[API Client] Unauthorized (401) or Token Expired, redirecting to login...');
         localStorage.removeItem('authToken');
         if (window.location.pathname !== '/') {
             window.location.href = '/';
         }
       } else if (error.response.status === 403) {
          console.warn('[API Client] Forbidden (403). Check user roles/permissions.');
       } else if (error.response.status === 404) {
            console.error('[API Client] Not Found (404). Check the API endpoint URL.');
       }

     } else if (error.request) {
       console.error('[API Client] No response received (Network error or server down):', error.message);
     } else {
       console.error('[API Client] Error setting up request:', error.message);
     }
    return Promise.reject(error);
  }
);


export default api;
