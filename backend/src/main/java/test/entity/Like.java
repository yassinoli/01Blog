package test.entity;

import jakarta.persistence.*;
import lombok.Data;

import java.time.Instant;
import java.util.UUID;

@Entity
@Table(name = "likes", uniqueConstraints = @UniqueConstraint(columnNames = {"user_id", "post_id"}))
public class Like {

  @Id
  @GeneratedValue
  private UUID id;

  @ManyToOne
  @JoinColumn(name = "user_id", nullable = false)
  private Users user;

  @ManyToOne
  @JoinColumn(name = "post_id", nullable = false)
  private Post post;

  private Instant createdAt;

  
  public Like() {}

  public Like(Users user, Post post) {
    this.user = user;
    this.post = post;
  }

  @PrePersist
  protected void onCreate() {
    createdAt = Instant.now();
  }

  public UUID getId() { return id; }
  public Users getUser() { return user; }
  public Post getPost() { return post; }
}