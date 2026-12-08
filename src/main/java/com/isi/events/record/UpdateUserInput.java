package com.isi.events.record;

import com.isi.events.entity.Role;

public record UpdateUserInput(
        String fullName,
        String email,
        boolean isExternalParticipant,
        String university,
        String affiliation,
        String password,
        Role role
) {
}
