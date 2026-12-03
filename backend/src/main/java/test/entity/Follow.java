package test.entity;

import jakarta.persistence.*;
import java.time.LocalDateTime;
import java.util.UUID;

@Entity
@Table(
  name = "follows",
  uniqueConstraints = @UniqueConstraint(columnNames = {"follower_id", "following_id"})
)
public class Follow {

  @Id
  @GeneratedValue
  private UUID id;

  @ManyToOne(fetch = FetchType.LAZY)
  @JoinColumn(name = "follower_id", nullable = false)
  private Users follower;

  @ManyToOne(fetch = FetchType.LAZY)
  @JoinColumn(name = "following_id", nullable = false)
  private Users following;

  @Column(nullable = false)
  private LocalDateTime createdAt;

  public Follow() {}

  public Follow(Users follower, Users following) {
    this.follower = follower;
    this.following = following;
  }

  @PrePersist
  public void prePersist() {
    if (createdAt == null) createdAt = LocalDateTime.now();
  }

  public UUID getId() { return id; }
  public Users getFollower() { return follower; }
  public void setFollower(Users follower) { this.follower = follower; }
  public Users getFollowing() { return following; }
  public void setFollowing(Users following) { this.following = following; }
  public LocalDateTime getCreatedAt() { return createdAt; }
}