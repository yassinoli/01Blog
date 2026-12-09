package test.dto;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;
import java.time.Instant;
import java.util.UUID;

@Data
@AllArgsConstructor
@NoArgsConstructor
public class profileResponse {
    private UUID id;
    private String firstName;
    private String lastName;
    private String email;
    private String bio;
    private String username;
    private String profileImageUrl;
    private String role;
    private boolean banned;
    private Instant createdAt;
}
