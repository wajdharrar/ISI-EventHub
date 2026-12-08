package com.isi.events.repository;

import com.isi.events.entity.Event;
import com.isi.events.entity.EventType;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;
import java.util.UUID;

public interface EventRepository extends JpaRepository<Event, UUID> {
    List<Event> findByEventRequest_EventType(EventType eventType);
}
