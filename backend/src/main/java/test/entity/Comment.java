package test.entity;

import jakarta.persistence.*;
import java.time.Instant;
import java.util.UUID;

@Entity
@Table(name = "comments")
public class Comment {

  @Id
  @GeneratedValue
  private UUID id;

  @ManyToOne
  @JoinColumn(name = "author_id", nullable = false)
  private Users author;

  @ManyToOne
  @JoinColumn(name = "post_id", nullable = false)
  private Post post;

  @Column(length = 1000, nullable = false)
  private String content;

  private Instant createdAt;

  public Comment() {}

  public Comment(Users author, Post post, String content) {
    this.author = author;
    this.post = post;
    this.content = content;
  }

  @PrePersist
  protected void onCreate() {
    createdAt = Instant.now();
  }

  public UUID getId() { return id; }
  public Users getAuthor() { return author; }
  public Post getPost() { return post; }
  public String getContent() { return content; }
  public Instant getCreatedAt() { return createdAt; }
}