package com.isi.events.graphql;

import com.isi.events.entity.*;
import com.isi.events.record.*;
import com.isi.events.repository.EventRepository;
import com.isi.events.repository.UniversityPostRepository;
import com.isi.events.service.EventWorkflowService;
import com.isi.events.service.PostGenerationService;
import com.isi.events.service.UserService;
import lombok.RequiredArgsConstructor;
import org.springframework.graphql.data.method.annotation.Argument;
import org.springframework.graphql.data.method.annotation.MutationMapping;
import org.springframework.graphql.data.method.annotation.QueryMapping;
import org.springframework.stereotype.Controller;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.util.List;
import java.util.UUID;

@Controller
@RequiredArgsConstructor
public class EventGraphqlController {
    private final UserService userService;
    private final EventWorkflowService eventWorkflowService ;
    private final EventRepository eventRepository;
    private final UniversityPostRepository universityPostRepository;
    @QueryMapping
    public List<User> users(){
       return  userService.findAll();
    }

    @QueryMapping
    public List<Event> events (@Argument EventType eventType) {
        return eventWorkflowService.getEvents(eventType);
    }

    @QueryMapping
    public User user(@Argument UUID id) {
        return userService.findById(id);
    }

    @QueryMapping
    public List<EventRequest> eventRequests(@Argument RequestStatus status) {
        return eventWorkflowService.getEventRequests(status);
    }

    @QueryMapping
    public Event event(@Argument UUID id) {
        return eventWorkflowService.getEventById(id);
    }

    @QueryMapping
    public List<Event> approvedEvents() {
        return eventRepository.findAll().stream()
                .filter(ev -> ev.isPublished()
                        || (ev.getEventRequest() != null
                        && ev.getEventRequest().getStatus() == RequestStatus.APPROVED))
                .toList();
    }

    @MutationMapping
    public User createUser(@Argument CreateUserInput input){
        User user = User.builder()
                .fullName(input.fullName())
                .affiliation(input.affiliation())
                .email(input.email())
                .isExternalParticipant(input.isExternalParticipant())
                .university(input.university())
                .password(input.password())
                .role(input.role())
                .build();
        return userService.create(user);
    }

    @MutationMapping
    public LoginUserResponse loginUser(@Argument LoginUserInput input) {
        User user = userService.login(input.email(), input.password());
        return new LoginUserResponse(user, true, "Login successful");
    }

    @MutationMapping
    public User updateUser(@Argument UUID id , @Argument UpdateUserInput input){
        User updated = User.builder()
                .fullName(input.fullName())
                .email(input.email())
                .university(input.university())
                .affiliation(input.affiliation())
                .isExternalParticipant(input.isExternalParticipant())
                .password(input.password())
                .role(input.role())
                .build();
        return userService.update(id,updated);
    }

    @MutationMapping
    public boolean deleteUser(@Argument UUID id) {
        userService.delete(id);
        return true;
    }

    @MutationMapping
    public EventRequest submitEventRequest(
            @Argument UUID organizerId,
            @Argument SubmitEventRequestInput input) {

        EventRequest request = EventRequest.builder()
                .title(input.title())
                .description(input.description())
                .eventType(input.eventType())
                .proposedStart(input.proposedStart())
                .proposedEnd(input.proposedEnd())
                .location(input.location())
                .capacity(input.capacity())
                .createdAt(input.createdAt())
                .build();

        return eventWorkflowService.submitEventRequest(organizerId, request);
    }

    @MutationMapping
    public EventRequest reviewEventRequest(
            @Argument UUID requestId,
            @Argument boolean approved,
            @Argument String rejectionReason) {
        return eventWorkflowService.reviewEventRequest(requestId, approved, rejectionReason);
    }

    @MutationMapping
    public Registration registerForEvent(@Argument UUID userId, @Argument UUID eventId) {
        return eventWorkflowService.registerForEvent(userId, eventId);
    }


}
