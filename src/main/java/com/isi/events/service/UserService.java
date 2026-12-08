package com.isi.events.service;

import com.isi.events.entity.User;
import com.isi.events.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import java.util.List;
import java.util.UUID;

@Service
@RequiredArgsConstructor
public class UserService {

    private final UserRepository userRepository;

    public List<User> findAll() {
        return userRepository.findAll();
    }

    public User findById(UUID id) {
        return userRepository.findById(id)
                .orElseThrow(() -> new IllegalArgumentException("User not found: " + id));
    }

    public User create(User user) {
        return userRepository.save(user);
    }

    public User login(String email, String password) {
        User user = userRepository.findByEmail(email.trim().toLowerCase())
                .orElseThrow(() -> new IllegalArgumentException("Invalid email or password."));

        if (user.getPassword() == null || !user.getPassword().equals(password)) {
            throw new IllegalArgumentException("Invalid email or password.");
        }

        return user;
    }

    public User update(UUID id, User updated) {
        User existing = findById(id);
        existing.setFullName(updated.getFullName());
        existing.setEmail(updated.getEmail());
        existing.setExternalParticipant(updated.isExternalParticipant());
        existing.setUniversity(updated.getUniversity());
        existing.setAffiliation(updated.getAffiliation());
        existing.setRole(updated.getRole());
        existing.setPassword(updated.getPassword());
        return userRepository.save(existing);
    }

    public void delete(UUID id) {
        userRepository.deleteById(id);
    }
}
