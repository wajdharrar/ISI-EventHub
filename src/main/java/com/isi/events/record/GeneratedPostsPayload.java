package com.isi.events.record;

import java.util.List;

public record GeneratedPostsPayload(
        List<ChannelPost> posts,
        List<String> retrievedSources
) {}