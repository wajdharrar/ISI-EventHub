package com.isi.events.controller;

import com.isi.events.record.GeneratePostRequest;
import com.isi.events.record.GeneratedPostsResponse;
import com.isi.events.service.PostGenerationService;
import jakarta.validation.Valid;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/ai")
public class AiPostController {

    private final PostGenerationService postGenerationService;

    public AiPostController(PostGenerationService postGenerationService) {
        this.postGenerationService = postGenerationService;
    }

    @PostMapping("/generate-post")
    public ResponseEntity<GeneratedPostsResponse> generatePost(@Valid @RequestBody GeneratePostRequest request) {
        return ResponseEntity.ok(postGenerationService.generatePosts(request));
    }
}
