import { Component, inject, OnInit } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ProfileService, Profile, Post, AppComment } from './profile.service';
import { Router, RouterLink, ActivatedRoute } from '@angular/router';

@Component({
  selector: 'app-profile',
  standalone: true,
  imports: [RouterLink, FormsModule],
  templateUrl: './profile.pages.html',
  styleUrls: ['./profile.pages.css'],
})
export class ProfileComponent implements OnInit {
  private profileService = inject(ProfileService);
  private router = inject(Router);
  private route = inject(ActivatedRoute);

  profile: Profile | null = null;
  imageUrl: string | null = null;
  loading = true;
  errorMessage = '';
  isOwner = true;
  isFollowing = false;
  postsCount = 0;
  followersCount = 0;
  followingCount = 0;
  posts: Post[] = [];
  newPostText = '';

  loadPosts(id: string) {
    this.profileService.getPostsByUser(id).subscribe({
      next: (posts) => {
        this.posts = posts;
        this.postsCount = posts.length;
        this.posts.forEach(post => { this.loadLikes(post); this.loadComments(post); });
      },
      error: () => {
        this.posts = [];
      },
    });
  }

  createPost() {
    const text = this.newPostText.trim();
    const authorId = this.profileService.getCurrentUserId();
    if (!text || !authorId) return;
    this.profileService.createPost(text.slice(0, 50), text).subscribe({
      next: (post) => {
        this.posts = [post, ...this.posts];
        this.postsCount = this.posts.length;
        this.newPostText = '';
      },
    });
  }

  deletePost(postId: string) {
    this.profileService.deletePost(postId).subscribe({
      next: () => {
        this.posts = this.posts.filter((p) => p.id !== postId);
        this.postsCount = this.posts.length;
      },
    });
  }

  ngOnInit() {
    const routeId = this.route.snapshot.paramMap.get('id');
    const currentUserId = this.profileService.getCurrentUserId();
    const id = routeId ?? currentUserId;
    if (!id) {
      this.router.navigate(['/login']);
      return;
    }

    this.isOwner = id === currentUserId;

    // Show the saved user immediately, so the page never stays on Loading
    // (only on your own profile — never on someone else's)
    if (this.isOwner) {
      const saved = localStorage.getItem('currentUser');
      if (saved) {
        try {
          const local = JSON.parse(saved);
          this.profile = local;
          this.imageUrl = this.profileService.getImageUrl(local.profileImageUrl);
          this.loading = false;
        } catch {
          // ignore, backend will fill it in below
        }
      }
    }

    this.loadPosts(id);

    this.profileService.getProfile(id).subscribe({
      next: (res) => {
        this.profile = res;
        this.imageUrl = this.profileService.getImageUrl(res.profileImageUrl);
        this.loading = false;
      },
      error: (err) => {
        console.error(err);
        // Keep the saved data if we have it, only show an error if we have nothing
        if (!this.profile) {
          this.errorMessage = 'Could not load profile. Is the backend running on http://localhost:8080?';
        }
        this.loading = false;
      },
    });

    // Real counts for this profile
    this.profileService.followersCount(id).subscribe({
      next: (res) => (this.followersCount = res.count),
    });
    this.profileService.followingCount(id).subscribe({
      next: (res) => (this.followingCount = res.count),
    });

    // Are you already following this person?
    if (!this.isOwner && currentUserId) {
      this.profileService.isFollowing(currentUserId, id).subscribe({
        next: (res) => (this.isFollowing = res.following),
      });
    }
  }

  startEdit() {
    // Edit form comes next — for now just a placeholder
    console.log('Edit profile clicked');
  }

  toggleFollow() {
    const currentUserId = this.profileService.getCurrentUserId();
    if (!currentUserId || !this.profile) return;

    if (this.isFollowing) {
      this.profileService.unfollow(currentUserId, this.profile.id).subscribe({
        next: (res) => {
          this.isFollowing = res.following;
          this.followersCount -= 1;
        },
        error: (err) => console.error(err),
      });
    } else {
      this.profileService.follow(currentUserId, this.profile.id).subscribe({
        next: (res) => {
          this.isFollowing = res.following;
          this.followersCount += 1;
        },
        error: (err) => console.error(err),
      });
    }
  }


  loadLikes(post: Post) {
    this.profileService.likeCount(post.id).subscribe({
      next: (res) => post.likesCount = res.count
    });
    this.profileService.isLiked(post.id).subscribe({
      next: (res) => post.likedByMe = res.liked
    });
  }

  toggleLike(post: Post) {
    if (post.likedByMe) {
      this.profileService.unlikePost(post.id).subscribe({
        next: () => {
          post.likedByMe = false;
          post.likesCount = (post.likesCount ?? 1) - 1;
        },
        error: (err) => console.error('Unlike failed', err)
      });
    } else {
      this.profileService.likePost(post.id).subscribe({
        next: () => {
          post.likedByMe = true;
          post.likesCount = (post.likesCount ?? 0) + 1;
        },
        error: (err) => console.error('Like failed', err)
      });
    }
  }

  loadComments(post: Post) {
    this.profileService.getComments(post.id).subscribe({
      next: (comments) => post.comments = comments
    });
  }

  toggleComments(post: Post) {
    post.showComments = !post.showComments;
  }

  addComment(post: Post) {
    const content = (post.newCommentText ?? '').trim();
    if (!content) return;
    this.profileService.addComment(post.id, content).subscribe({
      next: (created) => {
        post.comments = [...(post.comments ?? []), created];
        post.newCommentText = '';
      },
      error: (err) => console.error('Add comment failed', err)
    });
  }

  deleteComment(post: Post, comment: AppComment) {
    this.profileService.deleteComment(comment.id).subscribe({
      next: () => post.comments = (post.comments ?? []).filter(c => c.id !== comment.id),
      error: (err) => console.error('Delete comment failed', err)
    });
  }

  isMyComment(comment: AppComment) {
    return comment.authorId === this.profileService.getCurrentUserId();
  }
}

export { ProfileComponent as Profile };
