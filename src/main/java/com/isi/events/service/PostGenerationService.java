package com.isi.events.service;

import com.isi.events.entity.Event;
import com.isi.events.entity.EventRequest;
import com.isi.events.record.ChannelPost;
import com.isi.events.record.GeneratePostRequest;
import com.isi.events.record.GeneratedPostsResponse;
import com.isi.events.repository.EventRepository;
import jakarta.annotation.PostConstruct;
import org.springframework.ai.chat.client.ChatClient;
import org.springframework.ai.chat.client.advisor.SimpleLoggerAdvisor;
import org.springframework.ai.chat.client.advisor.vectorstore.QuestionAnswerAdvisor;
import org.springframework.ai.document.Document;
import org.springframework.ai.vectorstore.SearchRequest;
import org.springframework.ai.vectorstore.VectorStore;
import org.springframework.ai.vectorstore.filter.FilterExpressionBuilder;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
public class PostGenerationService {

    private final ChatClient chatClient;
    private final VectorStore vectorStore;
    private final EventRepository eventRepository;

    @Value("${spring.ai.openai.api-key:MISSING}")
    private String apiKey;

    @Value("${spring.ai.openai.base-url:MISSING}")
    private String baseUrl;

    @Value("${spring.ai.openai.chat.model:MISSING}")
    private String model;

    public PostGenerationService(
            ChatClient.Builder chatClientBuilder,
            VectorStore vectorStore,
            EventRepository eventRepository
    ) {
        this.chatClient = chatClientBuilder
                .defaultAdvisors(SimpleLoggerAdvisor.builder().build())
                .build();
        this.vectorStore = vectorStore;
        this.eventRepository = eventRepository;
    }

    @PostConstruct
    public void logAiConfig() {
        String maskedKey = (apiKey != null && apiKey.length() > 8 && !apiKey.startsWith("${"))
                ? apiKey.substring(0, 7) + "..." + apiKey.substring(apiKey.length() - 4)
                : "NOT_LOADED (" + apiKey + ")";
        System.out.println("=== AI CONFIG CHECK === base-url=" + baseUrl + " | model=" + model + " | api-key=" + maskedKey);
    }

    @Transactional(readOnly = true)
    public GeneratedPostsResponse generatePosts(GeneratePostRequest request) {
        if (request == null || request.eventId() == null) {
            throw new IllegalArgumentException("eventId is required");
        }
        if (request.channels() == null || request.channels().isEmpty()) {
            throw new IllegalArgumentException("At least one target channel is required");
        }

        Event event = eventRepository.findById(request.eventId())
                .orElseThrow(() -> new IllegalArgumentException("Event Not Found: " + request.eventId()));
        EventRequest eventRequest = event.getEventRequest();
        if (eventRequest == null) {
            throw new IllegalStateException("Event " + event.getId() + " has no associated EventRequest");
        }

        FilterExpressionBuilder builder = new FilterExpressionBuilder();
        var filter = builder.or(
                builder.eq("docType", "ISI_UTM_CHARTER"),
                builder.and(
                        builder.eq("docType", "EVENT"),
                        builder.eq("eventId", event.getId().toString())
                )
        ).build();

        SearchRequest searchRequest = SearchRequest.builder()
                .query(eventRequest.getTitle() + " " + eventRequest.getEventType() + " " + String.join(" ", request.channels()))
                .topK(6)
                .similarityThreshold(0.55)
                .filterExpression(filter)
                .build();

        List<Document> retrievedDocs = vectorStore.similaritySearch(searchRequest);
        List<String> sources = retrievedDocs.stream()
                .map(document -> {
                    Object docType = document.getMetadata().get("docType");
                    Object eventId = document.getMetadata().get("eventId");
                    return eventId != null ? docType + ":" + eventId : String.valueOf(docType);
                })
                .distinct()
                .toList();

        QuestionAnswerAdvisor questionAnswerAdvisor = QuestionAnswerAdvisor.builder(vectorStore)
                .searchRequest(searchRequest)
                .build();

        String systemPrompt = """
                You are the social media copywriter for ISI EventHub (Institut Supérieur d'Informatique,
                Université de Tunis El Manar - UTM).

                STRICT GROUNDING RULES:
                - Use ONLY the provided EventRequest metadata and retrieved context chunks.
                - NEVER invent or guess dates, start/end times, rooms/venues, capacity limits, speakers,
                  prizes, registration URLs, or sponsors that are not explicitly present in the context.
                - If a detail is missing from the context, omit it rather than hallucinating.
                - Write all generated posts in language code: {lang} ("fr" = French, "en" = English, "ar" = Arabic).
                - Adopt the requested persona: {persona}.
                - Tailor formatting and tone to each channel:
                  - linkedin: professional, academic/tech-forward, structured paragraphs, relevant hashtags.
                  - facebook: warm, community-oriented, clear event highlights (date, time, venue if known).
                  - instagram: punchy hook, scannable spacing, clean hashtag block.
                  - discord: concise, energetic student/developer community style, bullet highlights.
                - Include these tags naturally where appropriate: {tags}.
                - Return a JSON object with:
                  - "posts": array of objects for each requested channel in [{channels}], each having "channel" and "content".
                  - "retrievedSources": array of source identifiers used.
                """;

        String userPrompt = """
                Generate promotional posts for the following event:
                - Event ID: {eventId}
                - Title: {title}
                - Event Type: {eventType}
                - Proposed Start: {start}
                - Proposed End: {end}
                - Location: {location}
                - Capacity: {capacity}
                - Description: {description}
                - Additional Directives: {directives}
                """;

        GeneratedPostsResponse result = chatClient.prompt()
                .system(s -> s.text(systemPrompt)
                        .param("lang", request.lang() != null ? request.lang() : "fr")
                        .param("persona", request.persona() != null ? request.persona() : "Official ISI Communications")
                        .param("tags", request.tags() != null ? String.join(", ", request.tags()) : "")
                        .param("channels", String.join(", ", request.channels())))
                .user(u -> u.text(userPrompt)
                        .param("eventId", event.getId().toString())
                        .param("title", eventRequest.getTitle())
                        .param("eventType", eventRequest.getEventType().name())
                        .param("start", String.valueOf(eventRequest.getProposedStart()))
                        .param("end", String.valueOf(eventRequest.getProposedEnd()))
                        .param("location", eventRequest.getLocation() != null ? eventRequest.getLocation() : "TBD")
                        .param("capacity", eventRequest.getCapacity() != null ? String.valueOf(eventRequest.getCapacity()) : "N/A")
                        .param("description", eventRequest.getDescription() != null ? eventRequest.getDescription() : "")
                        .param("directives", request.directives() != null ? request.directives() : "None"))
                .advisors(questionAnswerAdvisor)
                .call()
                .entity(GeneratedPostsResponse.class, spec -> spec.validateSchema());

        if (result == null || result.posts() == null) {
            throw new IllegalStateException("LLM returned null or empty posts response");
        }

        List<ChannelPost> sanitizedPosts = result.posts().stream()
                .filter(p -> p != null && p.channel() != null && p.content() != null)
                .toList();

        List<String> finalSources = (result.retrievedSources() != null && !result.retrievedSources().isEmpty())
                ? result.retrievedSources()
                : sources;

        return new GeneratedPostsResponse(sanitizedPosts, finalSources);
    }
}