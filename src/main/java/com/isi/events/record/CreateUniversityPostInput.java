package com.isi.events.record;

import java.util.UUID;

public record CreateUniversityPostInput(
        UUID eventId,
        String prompt,
        String content,
        Boolean isPublished
) {}
