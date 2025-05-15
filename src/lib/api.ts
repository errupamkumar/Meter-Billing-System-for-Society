import axios from 'axios';

// Determine the base URL based on the environment
const baseURL = process.env.NEXT_PUBLIC_API_BASE_URL || 'http://localhost:8080/api';
console.log(`[API Client] Using base URL: ${baseURL}`);

export const api = axios.create({
  baseURL: baseURL,
  headers: {
    'Content-Type': 'application/json',
  },
  timeout: 10000, // Increased timeout slightly
  // Consider adding responseType: 'json' if not default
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
        console.warn("[API Client] No auth token found in localStorage for request to", fullUrl);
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
    // Log response size if available and potentially large (e.g., > 1MB)
    const contentLength = response.headers['content-length'];
    if (contentLength && parseInt(contentLength, 10) > 1 * 1024 * 1024) { // Log if > 1MB
        console.warn(`[API Client] Received large response (${(parseInt(contentLength, 10) / (1024*1024)).toFixed(2)} MB) from: ${response.config.url}`);
    } else {
        console.log(`[API Client] Response received from: ${response.config.url}, Status: ${response.status}`);
    }
    return response;
  },
  (error) => {
     const requestUrl = error.config?.url;
     const requestMethod = error.config?.method?.toUpperCase();
     console.error(`[API Client] Response error for ${requestMethod} ${requestUrl}`);

     if (error instanceof RangeError && error.message.includes('Array buffer allocation failed')) {
         console.error('[API Client] Critical Error: Array buffer allocation failed. This often happens when trying to process a very large response or file. Check the data size being handled for the request to', requestUrl);
         // Return a more specific error or reject differently?
         return Promise.reject(new Error(`Failed to allocate memory processing response from ${requestUrl}. The response might be too large.`));
     }

     if (error.response) {
       console.error('[API Client] Error Response Status:', error.response.status);
       // Avoid logging potentially huge data object in case of allocation errors elsewhere
       if (error.response.data && typeof error.response.data === 'object' && JSON.stringify(error.response.data).length < 2048) {
            console.error('[API Client] Error Response Data:', JSON.stringify(error.response.data, null, 2));
       } else if (error.response.data) {
            console.error('[API Client] Error Response Data: (Omitted due to potential size)');
       }


       if (typeof window !== 'undefined' && error.response.status === 401) {
         console.warn('[API Client] Unauthorized (401) or Token Expired, redirecting to login...');
         localStorage.removeItem('authToken');
         // Only redirect if not already on the login page
         if (window.location.pathname !== '/') {
             window.location.href = '/';
         }
       } else if (error.response.status === 403) {
          console.warn('[API Client] Forbidden (403). Check user roles/permissions.');
       } else if (error.response.status === 404) {
            console.error('[API Client] Not Found (404). Check the API endpoint URL:', requestUrl);
       } else if (error.response.status >= 500) {
            console.error('[API Client] Server Error:', error.response.status, 'from', requestUrl);
       }

     } else if (error.request) {
       console.error('[API Client] No response received (Network error or server down):', error.message, 'for', requestUrl);
     } else {
       console.error('[API Client] Error setting up request:', error.message);
     }
    return Promise.reject(error);
  }
);


export default api;
