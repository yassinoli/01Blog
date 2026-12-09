package test.entity;

import jakarta.persistence.*;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.Instant;
import java.util.UUID;

@Entity
@Table(name = "posts")
@Data
@NoArgsConstructor
public class Post {

  @Id
  @GeneratedValue(strategy = GenerationType.UUID)
  private UUID id;

  @ManyToOne
  @JoinColumn(name = "author_id", nullable = false)
  private Users author;

  @Column (nullable = false)
  private String title;

  @Column(length = 1000, nullable = false)
  private String content;

  private String imageUrl;

  @Column(length = 20)
  private String mediaType;

  @Column(nullable = false, columnDefinition = "boolean default false")
  private boolean hidden = false;

  private Instant createdAt;

  public Post(Users author, String content , String title) {
    this.author = author;
    this.content = content;
    this.title = title;
  }

  @PrePersist
  void onCreate() {
    createdAt = Instant.now();
  }
}