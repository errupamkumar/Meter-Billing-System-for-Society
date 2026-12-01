package com.example.metermestrobackend.utils;

import java.util.ArrayList;
import java.util.Collection;
import java.util.List;
import java.util.function.Function;

/**
 * Loads rows for many ids with as few queries as possible. SQL Server accepts at most 2,100
 * parameters per statement, so ids go in chunks of {@value #CHUNK}.
 */
public final class Batches {

    public static final int CHUNK = 1000;

    private Batches() {
    }

    /** Runs {@code loader} once per chunk of distinct ids and concatenates the results, in chunk order. */
    public static <T> List<T> load(Collection<String> ids, Function<List<String>, List<T>> loader) {
        List<String> distinct = ids.stream().distinct().toList();
        List<T> out = new ArrayList<>();
        for (int i = 0; i < distinct.size(); i += CHUNK) {
            out.addAll(loader.apply(distinct.subList(i, Math.min(i + CHUNK, distinct.size()))));
        }
        return out;
    }
}
