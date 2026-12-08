package com.isi.events.repository;

import com.isi.events.entity.Registration;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.UUID;

public interface RegistrationRepository extends JpaRepository<Registration, UUID> {
    boolean existsByUser_IdAndEvent_Id(UUID userId, UUID eventId);
}
