package com.example.metermestrobackend.utils;

import org.junit.jupiter.api.Test;

import java.util.ArrayList;
import java.util.List;
import java.util.stream.IntStream;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertTrue;

class BatchesTest {

    @Test
    void loadsInChunksUnderTheSqlServerParameterLimit() {
        List<String> ids = IntStream.range(0, 2500).mapToObj(i -> "id-" + i).toList();
        List<Integer> chunkSizes = new ArrayList<>();
        List<String> out = Batches.load(ids, chunk -> {
            chunkSizes.add(chunk.size());
            return chunk;
        });
        assertEquals(List.of(1000, 1000, 500), chunkSizes);
        assertEquals(ids, out);
    }

    @Test
    void dropsDuplicateIdsAndSkipsTheQueryForNoIds() {
        List<Integer> calls = new ArrayList<>();
        assertEquals(List.of("a", "b"), Batches.load(List.of("a", "b", "a"), chunk -> {
            calls.add(chunk.size());
            return chunk;
        }));
        assertEquals(List.of(2), calls);
        assertTrue(Batches.load(List.of(), chunk -> {
            throw new AssertionError("no query for no ids");
        }).isEmpty());
    }
}
