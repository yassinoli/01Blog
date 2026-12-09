package test.repository;

import org.springframework.data.jpa.repository.JpaRepository;
import test.entity.Comment;
import java.util.List;
import java.util.UUID;

public interface CommentRepository extends JpaRepository<Comment, UUID> {
    List<Comment> findByPostIdOrderByCreatedAtAsc(UUID postId);

    long countByPostId(UUID postId);

    void deleteByPostId(UUID postId);

    void deleteByAuthorId(UUID authorId);
}
