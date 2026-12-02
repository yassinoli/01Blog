package test.repository;
import java.util.UUID;
import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;
import test.entity.Users;

public interface UserRepository extends JpaRepository<Users, UUID> {
    boolean existsByEmail(String email);

    boolean existsByUsername(String username);

    Optional<Users> findByEmail(String email);

    Optional<Users> findByUsername(String username);
}
