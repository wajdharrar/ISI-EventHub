package com.isi.events.repository;

import com.isi.events.entity.UniversityPost;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.UUID;

public interface UniversityPostRepository extends JpaRepository<UniversityPost, UUID> {
}
