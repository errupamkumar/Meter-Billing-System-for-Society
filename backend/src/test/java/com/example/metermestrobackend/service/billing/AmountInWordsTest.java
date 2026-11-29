package com.example.metermestrobackend.service.billing;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;

import java.math.BigDecimal;

import static org.junit.jupiter.api.Assertions.assertEquals;

/** Amounts in words, Indian numbering system, as printed on the client's bill. */
class AmountInWordsTest {

    @Test
    void theClientBillTotal() {
        assertEquals("Rupees Three Thousand Two Hundred Eighty-Four Only", AmountInWords.rupees(new BigDecimal("3284")));
    }

    @ParameterizedTest
    @CsvSource(delimiter = '|', value = {
            "0|Zero",
            "7|Seven",
            "15|Fifteen",
            "40|Forty",
            "99|Ninety-Nine",
            "100|One Hundred",
            "1001|One Thousand One",
            "6355|Six Thousand Three Hundred Fifty-Five",
            "38181|Thirty-Eight Thousand One Hundred Eighty-One",
            "100000|One Lakh",
            "2547890|Twenty-Five Lakh Forty-Seven Thousand Eight Hundred Ninety",
            "10000000|One Crore",
            "123456789|Twelve Crore Thirty-Four Lakh Fifty-Six Thousand Seven Hundred Eighty-Nine"})
    void indianNumberingSystem(long n, String expected) {
        assertEquals(expected, AmountInWords.words(n));
    }

    @Test
    void paiseAndEdgeCases() {
        assertEquals("Rupees One Hundred Twenty and Fifty Paise Only", AmountInWords.rupees(new BigDecimal("120.50")));
        assertEquals("Rupees Zero Only", AmountInWords.rupees(null));
        assertEquals("Minus Rupees Fifty Only", AmountInWords.rupees(new BigDecimal("-50")));
        assertEquals("Rupees One Only", AmountInWords.rupees(new BigDecimal("0.999")));
    }
}
