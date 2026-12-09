package test.service;

import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.multipart.MultipartFile;
import org.springframework.web.server.ResponseStatusException;
import test.dto.UpdateProfileRequest;
import test.dto.profileResponse;
import test.entity.Users;
import test.repository.UserRepository;

import java.io.IOException;
import java.util.List;
import java.util.UUID;

@Service
@RequiredArgsConstructor
public class UserService {

    private final UserRepository userRepository;
    private final FileStorageService fileStorageService;

    public profileResponse getUserById(UUID id) {
        Users user = userRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "User not found"));
        return toProfileResponse(user);
    }

    public List<profileResponse> searchUsers(String query) {
        List<Users> users = (query == null || query.isBlank())
                ? userRepository.findByBannedFalseOrderByCreatedAtDesc()
                : userRepository.searchActiveUsers(query.trim());
        return users.stream().map(this::toProfileResponse).toList();
    }

    public profileResponse updateProfile(UUID id, UUID currentUserId, boolean isAdmin, UpdateProfileRequest request,
            MultipartFile image) throws IOException {
        if (!id.equals(currentUserId) && !isAdmin) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "You can only update your own profile");
        }

        Users user = userRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "User not found"));

        if (request.firstName() != null && !request.firstName().isBlank()) {
            user.setFirstName(request.firstName().trim());
        }
        if (request.lastName() != null && !request.lastName().isBlank()) {
            user.setLastName(request.lastName().trim());
        }
        if (request.bio() != null) {
            user.setBio(request.bio().trim());
        }
        if (image != null && !image.isEmpty()) {
            user.setProfileImageUrl(fileStorageService.store(image));
        }

        Users saved = userRepository.save(user);
        return toProfileResponse(saved);
    }

    public profileResponse toProfileResponse(Users user) {
        return new profileResponse(
                user.getId(),
                user.getFirstName(),
                user.getLastName(),
                user.getEmail(),
                user.getBio(),
                user.getUsername(),
                user.getProfileImageUrl(),
                user.getRole(),
                user.isBanned(),
                user.getCreatedAt());
    }
}
