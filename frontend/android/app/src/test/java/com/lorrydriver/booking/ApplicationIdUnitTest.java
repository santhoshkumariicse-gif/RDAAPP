package com.lorrydriver.booking;

import org.junit.Test;

import static org.junit.Assert.assertEquals;

/**
 * JUnit unit test for Android application metadata.
 */
public class ApplicationIdUnitTest {

    @Test
    public void packageName_matchesCapacitorConfig() {
        assertEquals("com.lorrydriver.booking", BuildConfig.APPLICATION_ID);
    }
}
