package com.example.metermestrobackend.logging;

import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Component;
import org.springframework.web.filter.OncePerRequestFilter;
import org.springframework.web.util.ContentCachingRequestWrapper;
import org.springframework.web.util.ContentCachingResponseWrapper;

import java.io.IOException;
import java.io.UnsupportedEncodingException;

@Component
public class RequestLoggingFilter extends OncePerRequestFilter {

    private static final Logger log = LoggerFactory.getLogger(RequestLoggingFilter.class);

    @Override
    protected void doFilterInternal(HttpServletRequest request, HttpServletResponse response, FilterChain filterChain)
            throws ServletException, IOException {

        // Server-Sent Events must not be buffered: the caching wrapper flushed the stream (with a fixed
        // Content-Length) as soon as the first dispatch returned, closing every SSE connection after its
        // first event. Browsers then reconnected every 3 s and the server leaked an emitter each time.
        if (isEventStream(request)) {
            log.info(">> Stream Start: {} {}", request.getMethod(), request.getRequestURI());
            filterChain.doFilter(request, response);
            return;
        }

        // Wrap request and response to allow reading content multiple times
        ContentCachingRequestWrapper wrappedRequest = new ContentCachingRequestWrapper(request, 16 * 1024); // Spring 7 requires an explicit cache limit; bodies are not logged
        ContentCachingResponseWrapper wrappedResponse = new ContentCachingResponseWrapper(response);

        long startTime = System.currentTimeMillis();

        // Log basic request info before processing
        logRequestStart(wrappedRequest);

        try {
            filterChain.doFilter(wrappedRequest, wrappedResponse);
        } finally {
            long duration = System.currentTimeMillis() - startTime;
            // Log response info after processing
            logResponseEnd(wrappedRequest, wrappedResponse, duration);
            // Copy the response body to the actual response
            wrappedResponse.copyBodyToResponse();
        }
    }

    private void logRequestStart(ContentCachingRequestWrapper request) {
        String requestURI = request.getRequestURI();
        String method = request.getMethod();
        String queryString = request.getQueryString();
        String remoteAddr = request.getRemoteAddr();
        String userAgent = request.getHeader("User-Agent");
        // String requestBody = getRequestBody(request); // Optionally log request body (be careful with sensitive data)

        log.info(">> Request Start: {} {} {} from {} ({})", method, requestURI,
                queryString != null ? "?" + queryString : "", remoteAddr, userAgent);
        // if (!requestBody.isEmpty()) {
        //     log.debug(">> Request Body: {}", requestBody);
        // }
    }

     private void logResponseEnd(ContentCachingRequestWrapper request, ContentCachingResponseWrapper response, long duration) {
        String requestURI = request.getRequestURI();
        String method = request.getMethod();
        int status = response.getStatus();
        // String responseBody = getResponseBody(response); // Optionally log response body

        log.info("<< Response End: {} {} - Status: {}, Duration: {}ms", method, requestURI, status, duration);
         // if (!responseBody.isEmpty()) {
         //     log.debug("<< Response Body: {}", responseBody);
         // }
    }


    // Helper methods to extract body (use with caution due to potential size and sensitivity)
    private String getRequestBody(ContentCachingRequestWrapper request) {
        byte[] buf = request.getContentAsByteArray();
        if (buf.length > 0) {
            try {
                return new String(buf, 0, buf.length, request.getCharacterEncoding());
            } catch (UnsupportedEncodingException ex) {
                return "[Unsupported Encoding]";
            }
        }
        return "";
    }

     private String getResponseBody(ContentCachingResponseWrapper response) {
        byte[] buf = response.getContentAsByteArray();
        if (buf.length > 0) {
            try {
                return new String(buf, 0, buf.length, response.getCharacterEncoding());
            } catch (UnsupportedEncodingException ex) {
                return "[Unsupported Encoding]";
            }
        }
        return "";
    }

    private static boolean isEventStream(HttpServletRequest request) {
        String accept = request.getHeader("Accept");
        return request.getRequestURI().endsWith("/notifications/stream")
                || (accept != null && accept.contains("text/event-stream"));
    }

    // Ensure this filter doesn't log actuator endpoints if desired (or apply conditional logging)
    @Override
    protected boolean shouldNotFilter(HttpServletRequest request) throws ServletException {
        String path = request.getRequestURI();
        return path.startsWith("/actuator"); // Example: Don't log actuator requests
    }
}
