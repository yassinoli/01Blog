package test.repository;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import test.entity.Like;
import test.entity.Post;
import java.util.List;
import java.util.UUID;

public interface LikeRepository extends JpaRepository<Like, UUID> {
    boolean existsByUserIdAndPostId(UUID userId, UUID postId);

    long countByPostId(UUID postId);

    void deleteByUserIdAndPostId(UUID userId, UUID postId);

    void deleteByPostId(UUID postId);

    void deleteByUserId(UUID userId);

    @Query("SELECT l.post FROM Like l WHERE l.user.id = :userId AND l.post.hidden = false AND l.post.author.banned = false ORDER BY l.createdAt DESC")
    List<Post> findLikedPostsByUserId(@Param("userId") UUID userId);
}
