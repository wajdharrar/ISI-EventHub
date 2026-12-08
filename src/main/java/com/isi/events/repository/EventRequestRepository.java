package com.isi.events.repository;

import com.isi.events.entity.EventRequest;
import com.isi.events.entity.RequestStatus;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.UUID;

public interface EventRequestRepository extends JpaRepository<EventRequest, UUID> {
    List<EventRequest> findByStatus(RequestStatus status);
}
