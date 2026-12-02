package test.service;

import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;
import org.springframework.stereotype.Service;
import test.entity.Users;
import test.repository.UserRepository;
import test.dto.profileResponse;

import java.util.UUID;

@Service
@RequiredArgsConstructor
public class UserService {

    private final UserRepository userRepository;

    public profileResponse getUserById(UUID id) {
        Users user = userRepository.findById(id)
                .orElseThrow(() ->
                        new ResponseStatusException(
                                HttpStatus.NOT_FOUND,
                                "User not found"
                        )
                );
        return new profileResponse(user.getId(), user.getFirstName(), user.getLastName(), user.getEmail(), user.getBio(), user.getUsername(), user.getProfileImageUrl());
    }
}