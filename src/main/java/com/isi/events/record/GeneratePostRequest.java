package com.isi.events.record;

import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;
import java.util.List;
import java.util.UUID;

public record GeneratePostRequest(
        @NotNull UUID eventId,
        @NotEmpty List<String> channels,
        String persona,
        String lang,
        String directives,
        List<String> tags
) {}