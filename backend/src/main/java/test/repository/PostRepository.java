package test.repository;

import org.springframework.data.jpa.repository.JpaRepository;
import test.entity.Post;

import java.util.List;
import java.util.UUID;

public interface PostRepository extends JpaRepository<Post, UUID> {
  List<Post> findByAuthorIdOrderByCreatedAtDesc(UUID authorId);
  List<Post> findAllByOrderByCreatedAtDesc();

  List<Post> findByAuthorIdInOrderByCreatedAtDesc(List<UUID> authorIds);
}