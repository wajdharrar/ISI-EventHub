package com.isi.events.record;

import com.isi.events.entity.User;

public record LoginUserResponse(User user, boolean authenticated, String message) {}