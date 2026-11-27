package com.example.metermestrobackend.logging;

import jakarta.servlet.ServletResponse;
import org.junit.jupiter.api.Test;
import org.springframework.mock.web.MockHttpServletRequest;
import org.springframework.mock.web.MockHttpServletResponse;
import org.springframework.web.util.ContentCachingResponseWrapper;

import java.util.concurrent.atomic.AtomicReference;

import static org.junit.jupiter.api.Assertions.*;

/**
 * Regression for the SSE defect found in migration QA: buffering the notification stream in a
 * ContentCachingResponseWrapper closed every connection after its first event.
 */
class RequestLoggingFilterTest {

    private final RequestLoggingFilter filter = new RequestLoggingFilter();

    private ServletResponse passThrough(MockHttpServletRequest request) throws Exception {
        AtomicReference<ServletResponse> seen = new AtomicReference<>();
        filter.doFilter(request, new MockHttpServletResponse(), (req, res) -> seen.set(res));
        return seen.get();
    }

    @Test
    void notificationStreamIsNotBuffered() throws Exception {
        MockHttpServletRequest sse = new MockHttpServletRequest("GET", "/api/notifications/stream");
        assertFalse(passThrough(sse) instanceof ContentCachingResponseWrapper);
    }

    @Test
    void eventStreamAcceptHeaderIsNotBuffered() throws Exception {
        MockHttpServletRequest sse = new MockHttpServletRequest("GET", "/api/anything");
        sse.addHeader("Accept", "text/event-stream");
        assertFalse(passThrough(sse) instanceof ContentCachingResponseWrapper);
    }

    @Test
    void ordinaryRequestsAreStillWrapped() throws Exception {
        assertInstanceOf(ContentCachingResponseWrapper.class, passThrough(new MockHttpServletRequest("GET", "/api/units")));
    }
}
