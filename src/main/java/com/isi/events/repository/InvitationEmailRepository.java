package com.isi.events.repository;

import com.isi.events.entity.InvitationEmail;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.UUID;

public interface InvitationEmailRepository extends JpaRepository<InvitationEmail, UUID> {
}
