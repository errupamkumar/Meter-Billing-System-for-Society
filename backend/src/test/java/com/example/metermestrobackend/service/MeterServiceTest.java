package com.example.metermestrobackend.service;

import com.example.metermestrobackend.model.Meter;
import com.example.metermestrobackend.model.MeterReading;
import com.example.metermestrobackend.model.User;
import com.example.metermestrobackend.repository.MeterReadingRepository;
import com.example.metermestrobackend.repository.MeterRepository;
import com.example.metermestrobackend.repository.UserRepository;
import jakarta.persistence.EntityNotFoundException;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageImpl;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class MeterServiceTest {

    @Mock
    private MeterRepository meterRepository;
    @Mock
    private MeterReadingRepository meterReadingRepository;
    @Mock
    private UserRepository userRepository;

    @InjectMocks
    private MeterService meterService;

    private Meter testMeter;
    private User testUser;
    private MeterReading lastReading;

    @BeforeEach
    void setUp() {
        testMeter = new Meter();
        testMeter.setId("meter-123");
        testMeter.setLocationDescription("Test Location");
        testMeter.setType(Meter.MeterType.UNIT);

        testUser = new User();
        testUser.setId("user-abc");
        testUser.setName("Test User");
        testUser.setEmail("test@example.com");

        lastReading = new MeterReading();
        lastReading.setId("read-prev");
        lastReading.setMeter(testMeter);
        lastReading.setReadingValue(new BigDecimal("100.50"));
        lastReading.setReadingDate(LocalDateTime.now().minusDays(1));
    }

    @Test
    void saveMeterReading_Success_FirstReading() {
        // Arrange
        String meterId = "meter-123";
        BigDecimal readingValue = new BigDecimal("150.75");
        LocalDateTime readingDate = LocalDateTime.now();
        String notes = "First reading entry";
        String userEmail = "test@example.com";

        when(meterRepository.findById(meterId)).thenReturn(Optional.of(testMeter));
        when(userRepository.findByEmail(userEmail)).thenReturn(Optional.of(testUser));
        when(meterReadingRepository.findFirstByMeterIdOrderByReadingDateDesc(meterId)).thenReturn(Optional.empty()); // No previous reading
        when(meterReadingRepository.save(any(MeterReading.class))).thenAnswer(invocation -> {
            MeterReading saved = invocation.getArgument(0);
            saved.setId("new-read-id"); // Assign dummy ID
            return saved;
        });

        // Act
        MeterReading savedReading = meterService.saveMeterReading(meterId, readingValue, readingDate, notes, userEmail);

        // Assert
        assertNotNull(savedReading);
        assertEquals("new-read-id", savedReading.getId());
        assertEquals(testMeter, savedReading.getMeter());
        assertEquals(0, readingValue.compareTo(savedReading.getReadingValue()));
        assertEquals(readingDate, savedReading.getReadingDate());
        assertEquals(notes, savedReading.getNotes());
        assertEquals(testUser, savedReading.getEnteredByUser());
        assertFalse(savedReading.getFlagged()); // Not flagged as it's the first reading

        // Verify that meter's last reading info was updated
        ArgumentCaptor<Meter> meterCaptor = ArgumentCaptor.forClass(Meter.class);
        verify(meterRepository).save(meterCaptor.capture());
        Meter updatedMeter = meterCaptor.getValue();
        assertEquals(0, readingValue.compareTo(updatedMeter.getLastReading()));
        assertEquals(readingDate, updatedMeter.getLastReadingDate());

        verify(meterReadingRepository).save(any(MeterReading.class));
    }

    @Test
    void saveMeterReading_Success_HigherReading() {
        // Arrange
        String meterId = "meter-123";
        BigDecimal readingValue = new BigDecimal("150.75");
        LocalDateTime readingDate = LocalDateTime.now();
        String notes = null;
        String userEmail = "test@example.com";

        when(meterRepository.findById(meterId)).thenReturn(Optional.of(testMeter));
        when(userRepository.findByEmail(userEmail)).thenReturn(Optional.of(testUser));
        when(meterReadingRepository.findFirstByMeterIdOrderByReadingDateDesc(meterId)).thenReturn(Optional.of(lastReading)); // Previous reading exists
        when(meterReadingRepository.save(any(MeterReading.class))).thenAnswer(invocation -> {
            MeterReading saved = invocation.getArgument(0);
            saved.setId("new-read-id-2");
            return saved;
        });

        // Act
        MeterReading savedReading = meterService.saveMeterReading(meterId, readingValue, readingDate, notes, userEmail);

        // Assert
        assertNotNull(savedReading);
        assertEquals("new-read-id-2", savedReading.getId());
        assertEquals(0, readingValue.compareTo(savedReading.getReadingValue()));
        assertFalse(savedReading.getFlagged()); // Not flagged as reading is higher

        verify(meterRepository).save(any(Meter.class));
        verify(meterReadingRepository).save(any(MeterReading.class));
    }

    @Test
    void saveMeterReading_Success_LowerReading_Flagged() {
        // Arrange
        String meterId = "meter-123";
        BigDecimal readingValue = new BigDecimal("90.25"); // Lower than lastReading (100.50)
        LocalDateTime readingDate = LocalDateTime.now();
        String notes = "Meter seems reset";
        String userEmail = "test@example.com";

        when(meterRepository.findById(meterId)).thenReturn(Optional.of(testMeter));
        when(userRepository.findByEmail(userEmail)).thenReturn(Optional.of(testUser));
        when(meterReadingRepository.findFirstByMeterIdOrderByReadingDateDesc(meterId)).thenReturn(Optional.of(lastReading));
        when(meterReadingRepository.save(any(MeterReading.class))).thenAnswer(invocation -> {
             MeterReading saved = invocation.getArgument(0);
             saved.setId("new-read-id-flagged");
             return saved;
         });

        // Act
        MeterReading savedReading = meterService.saveMeterReading(meterId, readingValue, readingDate, notes, userEmail);

        // Assert
        assertNotNull(savedReading);
        assertEquals("new-read-id-flagged", savedReading.getId());
        assertEquals(0, readingValue.compareTo(savedReading.getReadingValue()));
        assertTrue(savedReading.getFlagged()); // Should be flagged

        verify(meterRepository).save(any(Meter.class)); // Meter's last reading is still updated
        verify(meterReadingRepository).save(any(MeterReading.class));
    }

    @Test
    void saveMeterReading_MeterNotFound() {
        // Arrange
        String meterId = "unknown-meter";
        when(meterRepository.findById(meterId)).thenReturn(Optional.empty());

        // Act & Assert
        EntityNotFoundException exception = assertThrows(EntityNotFoundException.class, () -> {
            meterService.saveMeterReading(meterId, BigDecimal.ONE, LocalDateTime.now(), null, "test@example.com");
        });
        assertEquals("Meter not found with ID: " + meterId, exception.getMessage());
        verify(meterReadingRepository, never()).save(any());
        verify(meterRepository, never()).save(any());
    }

    @Test
    void saveMeterReading_UserNotFound() {
        // Arrange
        String meterId = "meter-123";
        String userEmail = "unknown@example.com";
        when(meterRepository.findById(meterId)).thenReturn(Optional.of(testMeter));
        when(userRepository.findByEmail(userEmail)).thenReturn(Optional.empty());

        // Act & Assert
        EntityNotFoundException exception = assertThrows(EntityNotFoundException.class, () -> {
            meterService.saveMeterReading(meterId, BigDecimal.ONE, LocalDateTime.now(), null, userEmail);
        });
        assertEquals("User not found with email: " + userEmail, exception.getMessage());
        verify(meterReadingRepository, never()).save(any());
        verify(meterRepository, never()).save(any()); // Meter save shouldn't happen if user not found
    }

     @Test
    void getReadingHistory_Success() {
        // Arrange
        String meterId = "meter-123";
        Pageable pageable = PageRequest.of(0, 10);
        List<MeterReading> readings = List.of(lastReading, new MeterReading()); // Add more mock readings
        Page<MeterReading> readingPage = new PageImpl<>(readings, pageable, readings.size());

        when(meterReadingRepository.findByMeterIdOrderByReadingDateDesc(meterId, pageable)).thenReturn(readingPage);

        // Act
        Page<MeterReading> result = meterService.getReadingHistory(meterId, pageable);

        // Assert
        assertNotNull(result);
        assertEquals(readings.size(), result.getContent().size());
        assertEquals(readingPage, result);
        verify(meterReadingRepository).findByMeterIdOrderByReadingDateDesc(meterId, pageable);
    }

     @Test
    void getLatestReading_Found() {
        // Arrange
        String meterId = "meter-123";
        when(meterReadingRepository.findFirstByMeterIdOrderByReadingDateDesc(meterId)).thenReturn(Optional.of(lastReading));

        // Act
        Optional<MeterReading> result = meterService.getLatestReading(meterId);

        // Assert
        assertTrue(result.isPresent());
        assertEquals(lastReading, result.get());
        verify(meterReadingRepository).findFirstByMeterIdOrderByReadingDateDesc(meterId);
    }

     @Test
    void getLatestReading_NotFound() {
        // Arrange
        String meterId = "meter-no-readings";
        when(meterReadingRepository.findFirstByMeterIdOrderByReadingDateDesc(meterId)).thenReturn(Optional.empty());

        // Act
        Optional<MeterReading> result = meterService.getLatestReading(meterId);

        // Assert
        assertFalse(result.isPresent());
        verify(meterReadingRepository).findFirstByMeterIdOrderByReadingDateDesc(meterId);
    }

    // Add tests for other methods like getMeterById, getAllMeters, getMetersByType, etc.
}
