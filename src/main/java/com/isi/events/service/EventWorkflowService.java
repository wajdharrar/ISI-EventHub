package com.isi.events.service;

import com.isi.events.entity.*;
import com.isi.events.repository.*;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import java.time.Instant;
import java.util.List;
import java.util.UUID;

@Service
@RequiredArgsConstructor
public class EventWorkflowService {

    private final UserRepository userRepository;
    private final EventRequestRepository eventRequestRepository;
    private final EventRepository eventRepository;
    private final RegistrationRepository registrationRepository;
    private final UniversityPostRepository universityPostRepository;

    public List<EventRequest> getEventRequests(RequestStatus status) {
        if (status == null) {
            return eventRequestRepository.findAll();
        }
        return eventRequestRepository.findByStatus(status);
    }

    public List<Event> getEvents(EventType eventType) {
        if (eventType == null) {
            return eventRepository.findAll();
        }
        return eventRepository.findByEventRequest_EventType(eventType);
    }

    public Event getEventById(UUID id) {
        return eventRepository.findById(id).orElse(null);
    }

    @Transactional
    public EventRequest submitEventRequest(UUID organizerId, EventRequest request) {
        User organizer = userRepository.findById(organizerId)
                .orElseThrow(() -> new IllegalArgumentException("Organizer not found: " + organizerId));

        request.setUser(organizer);
        request.setStatus(RequestStatus.PENDING);
        request.setRejectionReason(null);
        request.setReviewedAt(null);
        if (request.getCreatedAt() == null || request.getCreatedAt().isBlank()) {
            request.setCreatedAt(Instant.now().toString());
        }
        return eventRequestRepository.save(request);
    }

    @Transactional
    public EventRequest reviewEventRequest(UUID requestId, boolean approved, String rejectionReason) {
        EventRequest req = eventRequestRepository.findById(requestId)
                .orElseThrow(() -> new IllegalArgumentException("EventRequest not found: " + requestId));

        req.setReviewedAt(Instant.now().toString());

        if (approved) {
            req.setStatus(RequestStatus.APPROVED);
            req.setRejectionReason(null);
            EventRequest savedReq = eventRequestRepository.save(req);

            Event event = Event.builder()
                    .eventRequest(savedReq)
                    .isPublished(true)
                    .build();
            eventRepository.save(event);
            return savedReq;
        } else {
            if (rejectionReason == null || rejectionReason.isBlank()) {
                throw new IllegalArgumentException("Rejection reason is required when refusing an event request.");
            }
            req.setStatus(RequestStatus.REJECTED);
            req.setRejectionReason(rejectionReason.trim());
            return eventRequestRepository.save(req);
        }
    }

    @Transactional
    public Registration registerForEvent(UUID userId, UUID eventId) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new IllegalArgumentException("User not found: " + userId));
        Event event = eventRepository.findById(eventId)
                .orElseThrow(() -> new IllegalArgumentException("Event not found: " + eventId));

        if (registrationRepository.existsByUser_IdAndEvent_Id(userId, eventId)) {
            throw new IllegalStateException("User is already registered for this event.");
        }

        Registration reg = Registration.builder()
                .user(user)
                .event(event)
                .registeredAt(Instant.now().toString())
                .checkedIn(false)
                .status(RegistrationStatus.REGISTERED)
                .build();

        return registrationRepository.save(reg);
    }
    @Transactional
    public UniversityPost createUniversityPost(UUID eventId, String prompt, String content, boolean isPublished) {
        Event event = eventRepository.findById(eventId)
                .orElseThrow(() -> new IllegalArgumentException("Event not found: " + eventId));

        UniversityPost post = UniversityPost.builder()
                .event(event)
                .prompt(prompt)
                .content(content)
                .publishedAt(isPublished ? Instant.now().toString() : null)
                .isPublished(isPublished)
                .build();

        return universityPostRepository.save(post);
    }
}
