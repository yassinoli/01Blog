package test.config;

import org.springframework.boot.CommandLineRunner;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.security.crypto.password.PasswordEncoder;
import test.entity.Users;
import test.repository.UserRepository;

@Configuration
public class DataInitializer {

    @Bean
    public CommandLineRunner seedDefaultAdmin(UserRepository userRepository, PasswordEncoder passwordEncoder) {
        return args -> {
            if (!userRepository.existsByUsername("admin") && !userRepository.existsByEmail("admin@01blog.com")) {
                Users admin = new Users();
                admin.setUsername("admin");
                admin.setEmail("admin@01blog.com");
                admin.setPassword(passwordEncoder.encode("Admin@1234"));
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
