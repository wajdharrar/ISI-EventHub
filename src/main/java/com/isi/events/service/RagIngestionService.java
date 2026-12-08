package com.isi.events.service;

import com.isi.events.entity.Event;
import com.isi.events.entity.EventRequest;
import org.springframework.ai.document.Document;
import org.springframework.ai.reader.TextReader;
import org.springframework.ai.transformer.splitter.TokenTextSplitter;
import org.springframework.ai.vectorstore.VectorStore;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.ApplicationRunner;
import org.springframework.context.annotation.Bean;
import org.springframework.core.io.Resource;
import org.springframework.stereotype.Service;

import java.util.HashMap;
import java.util.List;
import java.util.Map;

@Service
public class RagIngestionService {

    private final VectorStore vectorStore;
    private final TokenTextSplitter splitter;

    public RagIngestionService(VectorStore vectorStore) {
        this.vectorStore = vectorStore;
        this.splitter = TokenTextSplitter.builder()
                .withChunkSize(350)
                .withMinChunkSizeChars(120)
                .withMinChunkLengthToEmbed(20)
                .withKeepSeparator(true)
                .build();
    }

    @Bean
    ApplicationRunner ingestEditorialCharter(@Value("classpath:docs/isi-utm-charter.md") Resource charterResource) {
        return args -> {
            if (!charterResource.exists()) {
                return;
            }
            vectorStore.delete("docType == 'ISI_UTM_CHARTER'");

            TextReader reader = new TextReader(charterResource);
            reader.getCustomMetadata().put("docType", "ISI_UTM_CHARTER");
            reader.getCustomMetadata().put("scope", "GLOBAL");

            List<Document> chunks = splitter.apply(reader.get());
            vectorStore.add(chunks);
        };
    }

    public void ingestEvent(Event event) {
        EventRequest request = event.getEventRequest();
        if (request == null) {
            throw new IllegalStateException("Event " + event.getId() + " has no event request");
        }
        vectorStore.delete("docType == 'EVENT' && eventId == '" + event.getId() + "'");

        String canonicalContent = """
                Event ID : %s
                Title: %s
                Event Type: %s
                Request Status: %s
                Published: %s
                Proposed Start: %s
                Proposed End: %s
                Location: %s
                Capacity: %s
                Organizer: %s
                Description:
                %s
                """.formatted(
                event.getId(),
                safe(request.getTitle()),
                request.getEventType(),
                request.getStatus(),
                event.isPublished(),
                request.getProposedStart(),
                request.getProposedEnd(),
                safe(request.getLocation()),
                request.getCapacity() != null ? request.getCapacity() : "Not specified",
                request.getUser() != null ? safe(request.getUser().getFullName()) : "ISI Club / Department",
                safe(request.getDescription())
        );

        Map<String, Object> metadata = new HashMap<>();
        metadata.put("docType", "EVENT");
        metadata.put("eventId", event.getId().toString());
        metadata.put("eventType", request.getEventType() != null ? request.getEventType().name() : "UNKNOWN");

        Document eventDoc = new Document(canonicalContent, metadata);
        List<Document> chunks = splitter.apply(List.of(eventDoc));
        vectorStore.add(chunks);
    }

    private String safe(String value) {
        return (value == null || value.isBlank()) ? "N/A" : value.trim();
    }
}