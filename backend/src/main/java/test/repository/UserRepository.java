package test.repository;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import test.entity.Users;

public interface UserRepository extends JpaRepository<Users, UUID> {
    boolean existsByEmail(String email);

    boolean existsByUsername(String username);

    Optional<Users> findByEmail(String email);

    Optional<Users> findByUsername(String username);

    List<Users> findByBannedFalseOrderByCreatedAtDesc();

    List<Users> findAllByOrderByCreatedAtDesc();

    long countByBannedTrue();

    @Query("""
        SELECT u FROM Users u
        WHERE u.banned = false AND (
            LOWER(u.username) LIKE LOWER(CONCAT('%', :query, '%'))
            OR LOWER(u.firstName) LIKE LOWER(CONCAT('%', :query, '%'))
            OR LOWER(u.lastName) LIKE LOWER(CONCAT('%', :query, '%'))
        )
        ORDER BY u.username ASC
        """)
    List<Users> searchActiveUsers(@Param("query") String query);
}
