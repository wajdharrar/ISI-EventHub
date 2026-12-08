package com.isi.events.record;

import java.util.List;

public record GeneratedPostsResponse(
        List<ChannelPost> posts,
        List<String> retrievedSources
) {}