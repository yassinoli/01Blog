package test.repository;

import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import test.entity.Post;

import java.util.List;
import java.util.UUID;

public interface PostRepository extends JpaRepository<Post, UUID> {
    List<Post> findByAuthorIdOrderByCreatedAtDesc(UUID authorId);

    List<Post> findByAuthorIdAndHiddenFalseOrderByCreatedAtDesc(UUID authorId);

    List<Post> findAllByOrderByCreatedAtDesc();

    List<Post> findByHiddenFalseAndAuthorBannedFalseOrderByCreatedAtDesc(Pageable pageable);

    List<Post> findByAuthorIdInAndHiddenFalseAndAuthorBannedFalseOrderByCreatedAtDesc(List<UUID> authorIds, Pageable pageable);

    List<Post> findByAuthorIdInOrderByCreatedAtDesc(List<UUID> authorIds);

    long countByAuthorId(UUID authorId);

    long countByAuthorIdAndHiddenFalse(UUID authorId);

    long countByHiddenTrue();

    void deleteByAuthorId(UUID authorId);

    @Query("SELECT p FROM Post p JOIN FETCH p.author WHERE p.author.id IN :authorIds AND p.hidden = false AND p.author.banned = false ORDER BY p.createdAt DESC")
    List<Post> findFeedPosts(@Param("authorIds") List<UUID> authorIds);
}
