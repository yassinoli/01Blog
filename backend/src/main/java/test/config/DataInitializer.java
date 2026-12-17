package test.config;

import org.springframework.boot.CommandLineRunner;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.beans.factory.annotation.Value;
import test.entity.Users;
import test.repository.UserRepository;

@Configuration
public class DataInitializer {

    @Value("${app.admin.username:admin}")
    private String adminUsername;

    @Value("${app.admin.email:admin@01blog.com}")
    private String adminEmail;

    @Value("${app.admin.password:}")
    private String adminPassword;

    @Bean
    public CommandLineRunner seedDefaultAdmin(UserRepository userRepository, PasswordEncoder passwordEncoder) {
        return args -> {
            if (adminPassword != null && !adminPassword.isBlank()
                    && !userRepository.existsByUsername(adminUsername) && !userRepository.existsByEmail(adminEmail)) {
                Users admin = new Users();
                admin.setUsername(adminUsername);
                admin.setEmail(adminEmail);
                admin.setPassword(passwordEncoder.encode(adminPassword));
                admin.setFirstName("Platform");
                admin.setLastName("Admin");
                admin.setBio("01Blog Administrator");
                admin.setRole("ADMIN");
                admin.setBanned(false);
                userRepository.save(admin);
            }
        };
    }
}
