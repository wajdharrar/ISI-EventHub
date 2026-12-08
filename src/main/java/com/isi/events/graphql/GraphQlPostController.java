package com.isi.events.graphql;

import com.isi.events.entity.Event;
import com.isi.events.entity.UniversityPost;
import com.isi.events.record.ChannelPost;
import com.isi.events.record.CreateUniversityPostInput;
import com.isi.events.record.GeneratePostRequest;
import com.isi.events.record.GeneratedPostsPayload;
import com.isi.events.record.GeneratedPostsResponse;
import com.isi.events.repository.EventRepository;
import com.isi.events.repository.UniversityPostRepository;
import com.isi.events.service.PostGenerationService;
import org.springframework.graphql.data.method.annotation.Argument;
import org.springframework.graphql.data.method.annotation.MutationMapping;
import org.springframework.stereotype.Controller;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.util.List;

@Controller
public class GraphQlPostController {

    private final PostGenerationService postGenerationService;
    private final EventRepository eventRepository;
    private final UniversityPostRepository universityPostRepository;

    public GraphQlPostController(
            PostGenerationService postGenerationService,
            EventRepository eventRepository,
            UniversityPostRepository universityPostRepository
    ) {
        this.postGenerationService = postGenerationService;
        this.eventRepository = eventRepository;
        this.universityPostRepository = universityPostRepository;
    }

    @MutationMapping
    public GeneratedPostsPayload generateEventPosts(@Argument GeneratePostRequest input) {
        GeneratedPostsResponse raw = postGenerationService.generatePosts(input);

        List<ChannelPost> posts = (raw != null && raw.posts() != null)
                ? raw.posts().stream()
                .filter(p -> p != null && p.channel() != null && p.content() != null)
                .map(p -> new ChannelPost(p.channel(), p.content()))
                .toList()
                : List.of();

        List<String> sources = (raw != null && raw.retrievedSources() != null)
                ? raw.retrievedSources()
                : List.of();

        return new GeneratedPostsPayload(posts, sources);
    }

    @MutationMapping
    @Transactional
    public UniversityPost createUniversityPost(@Argument CreateUniversityPostInput input) {
        Event event = eventRepository.findById(input.eventId())
                .orElseThrow(() -> new IllegalArgumentException("Event not found: " + input.eventId()));

        UniversityPost post = new UniversityPost();
        post.setEvent(event);
        post.setPrompt(input.prompt());
        post.setContent(input.content());
        post.setIsPublished(Boolean.TRUE.equals(input.isPublished()));
        post.setPublishedAt(Boolean.TRUE.equals(input.isPublished())
                ? Instant.now().toString()
                : null);

        event.getPosts().add(post);
        return universityPostRepository.save(post);
    }
}