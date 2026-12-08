package com.isi.events.record;

import com.isi.events.entity.EventType;

public record SubmitEventRequestInput(
        String title,
        String description,
        EventType eventType,
        String proposedStart,
        String proposedEnd,
        String location,
        Integer capacity,
        String createdAt,
        String password
) {
}
