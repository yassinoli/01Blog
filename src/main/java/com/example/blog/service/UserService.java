package com.example.blog.service;

import com.example.blog.dto.UserDto;
import com.example.blog.entity.User;
import com.example.blog.exception.BlogApiException;
import com.example.blog.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;

import java.util.List;

@Service
@RequiredArgsConstructor
public class UserService {

    private final UserRepository userRepository;

    public UserDto getUserProfile(String username) {
        User user = userRepository.findByUsername(username)
                .orElseThrow(() -> new BlogApiException(HttpStatus.NOT_FOUND, "User '" + username + "' not found"));

        return mapToDto(user);
    }

    public UserDto getUserById(Long id) {
        User user = userRepository.findById(id)
                .orElseThrow(() -> new BlogApiException(HttpStatus.NOT_FOUND, "User with ID " + id + " not found"));

        return mapToDto(user);
    }

    public List<UserDto> getAllUsers() {
        return userRepository.findAll().stream()
                .map(this::mapToDto)
                .toList();
    }

    private UserDto mapToDto(User user) {
        return UserDto.builder()
                .id(user.getId())
                .username(user.getUsername())
                .email(user.getEmail())
                .fullName(user.getFullName())
                .bio(user.getBio())
                .profilePicture(user.getProfilePicture())
                .role(user.getRole())
                .enabled(user.isEnabled())
                .banned(user.isBanned())
                .createdAt(user.getCreatedAt())
                .build();
    }
}
