package test.repository;

import org.springframework.data.jpa.repository.JpaRepository;
import test.entity.Follow;
import java.util.Optional;
import java.util.UUID;

public interface FollowRepository extends JpaRepository<Follow, UUID> {

  boolean existsByFollowerIdAndFollowingId(UUID followerId, UUID followingId);

  Optional<Follow> findByFollowerIdAndFollowingId(UUID followerId, UUID followingId);

  long countByFollowingId(UUID followingId);

  long countByFollowerId(UUID followerId);

  void deleteByFollowerIdAndFollowingId(UUID followerId, UUID followingId);
}