package test.service;

import jakarta.annotation.PostConstruct;
import org.springframework.stereotype.Service;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.nio.file.StandardCopyOption;
import java.util.Map;
import java.util.UUID;

@Service
public class FileStorageService {

    private static final long MAX_IMAGE_BYTES = 5L * 1024 * 1024;
    private static final long MAX_MEDIA_BYTES = 50L * 1024 * 1024;

    private static final Map<String, String> ALLOWED_IMAGE_TYPES = Map.of(
            "image/jpeg", ".jpg",
            "image/jpg", ".jpg",
            "image/png", ".png",
            "image/gif", ".gif",
            "image/webp", ".webp"
    );

    private static final Map<String, String> ALLOWED_VIDEO_TYPES = Map.of(
            "video/mp4", ".mp4",
            "video/webm", ".webm",
            "video/ogg", ".ogg",
            "video/quicktime", ".mov"
    );

    public record StoredMedia(String url, String mediaType) {}

    private final Path uploadDir = Paths.get("uploads");

    @PostConstruct
    public void init() throws IOException {
        Files.createDirectories(uploadDir);
    }

    public String store(MultipartFile file) throws IOException {
        return storeMedia(file, false).url();
    }

    public StoredMedia storeMedia(MultipartFile file, boolean allowVideo) throws IOException {
        if (file == null || file.isEmpty()) {
            throw new IllegalArgumentException("Media file is empty");
        }

        String contentType = file.getContentType();
        if (contentType == null) {
            throw new IllegalArgumentException("Unknown file type");
        }
        String normalizedType = contentType.toLowerCase();

        String mediaType;
        String extension;

        if (ALLOWED_IMAGE_TYPES.containsKey(normalizedType) || normalizedType.startsWith("image/")) {
            mediaType = "IMAGE";
            extension = ALLOWED_IMAGE_TYPES.getOrDefault(normalizedType, safeExtension(file.getOriginalFilename(), ".png"));
            long limit = allowVideo ? MAX_MEDIA_BYTES : MAX_IMAGE_BYTES;
            if (file.getSize() > limit) {
                throw new IllegalArgumentException("Image must be smaller than " + (limit / (1024 * 1024)) + "MB");
            }
        } else if (allowVideo && (ALLOWED_VIDEO_TYPES.containsKey(normalizedType) || normalizedType.startsWith("video/"))) {
            mediaType = "VIDEO";
            extension = ALLOWED_VIDEO_TYPES.getOrDefault(normalizedType, safeExtension(file.getOriginalFilename(), ".mp4"));
            if (file.getSize() > MAX_MEDIA_BYTES) {
                throw new IllegalArgumentException("Video must be smaller than 50MB");
            }
        } else {
            throw new IllegalArgumentException(
                    allowVideo ? "Only image or video files are allowed" : "Only image files are allowed"
            );
        }

        String filename = UUID.randomUUID() + extension;
        Path target = uploadDir.resolve(filename).normalize();
        Files.copy(file.getInputStream(), target, StandardCopyOption.REPLACE_EXISTING);

        return new StoredMedia("/uploads/" + filename, mediaType);
    }

    public void deleteStoredFile(String url) {
        if (url == null || !url.startsWith("/uploads/")) {
            return;
        }
        String filename = url.substring("/uploads/".length());
        if (filename.contains("..") || filename.contains("/") || filename.contains("\\")) {
            return;
        }
        try {
            Files.deleteIfExists(uploadDir.resolve(filename).normalize());
        } catch (IOException ignored) {
        }
    }

    private String safeExtension(String originalFilename, String fallback) {
        if (originalFilename == null) return fallback;
        int dot = originalFilename.lastIndexOf('.');
        if (dot < 0) return fallback;
        String ext = originalFilename.substring(dot).toLowerCase();
        if (ext.matches("\\.[a-z0-9]{1,5}")) {
            return ext;
        }
        return fallback;
    }
}
