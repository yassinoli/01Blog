package test.service;

import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;
import org.springframework.stereotype.Service;
import test.entity.Users;
import test.repository.UserRepository;
import test.dto.profileResponse;
import org.springframework.web.multipart.MultipartFile;
import test.dto.UpdateProfileRequest;
import java.io.IOException;
import java.util.UUID;

@Service
@RequiredArgsConstructor
public class UserService {

        private final UserRepository userRepository;
        private final FileStorageService fileStorageService;

        public profileResponse getUserById(UUID id) {
                Users user = userRepository.findById(id)
                                .orElseThrow(() -> new ResponseStatusException(
                                                HttpStatus.NOT_FOUND,
                                                "User not found"));
                return new profileResponse(user.getId(), user.getFirstName(), user.getLastName(), user.getEmail(),
                                user.getBio(), user.getUsername(), user.getProfileImageUrl());
        }

        public profileResponse updateProfile(UUID id, UpdateProfileRequest request, MultipartFile image)
                        throws IOException {
                Users user = userRepository.findById(id)
                                .orElseThrow(() -> new ResponseStatusException(
                                                HttpStatus.NOT_FOUND,
                                                "User not found"));

                if (request.firstName() != null && !request.firstName().isBlank()) {
                        user.setFirstName(request.firstName().trim());
                }
                if (request.lastName() != null && !request.lastName().isBlank()) {
                        user.setLastName(request.lastName().trim());
                }
                if (request.bio() != null ) {
                        user.setBio(request.bio().trim());
                }
                if (image != null && !image.isEmpty()) {
                        user.setProfileImageUrl(fileStorageService.store(image));
                }

                Users saved = userRepository.save(user);
                return new profileResponse(saved.getId(), saved.getFirstName(), saved.getLastName(), saved.getEmail(),
                                saved.getBio(), saved.getUsername(), saved.getProfileImageUrl());
        }
}
