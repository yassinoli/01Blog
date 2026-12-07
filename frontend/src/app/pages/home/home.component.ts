import { Component, inject, OnInit } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { ProfileService, Post, AppComment } from '../profile/profile.service';

@Component({
  selector: 'app-home',
  standalone: true,
  imports: [FormsModule, RouterLink],
  templateUrl: './home.component.html',
  styleUrls: ['./home.component.css'],
})
export class HomeComponent implements OnInit {
  private profileService = inject(ProfileService);

  posts: Post[] = [];
  newPostTitle = '';
  newPostContent = '';
  editingPostId: string | null = null;
  editTitle = '';
  editContent = '';
  selectedImage: File | null = null;
  loading = true;

  ngOnInit() {
    this.profileService.getFeedPosts().subscribe({
      next: (posts) => {
        this.posts = posts;
        this.posts.forEach(post => { this.loadLikes(post); this.loadComments(post); });
        this.loading = false;
      },
      error: () => {
        this.loading = false;
      },
    });
  }



  createPost() {
    const title = this.newPostTitle.trim();
    const content = this.newPostContent.trim();
    const authorId = this.profileService.getCurrentUserId();
    if (!title || !content || !authorId) return;
    this.profileService.createPost(title, content, this.selectedImage).subscribe({
      next: (post) => {
        this.posts = [post, ...this.posts];
        this.newPostTitle = '';
        this.newPostContent = '';
        this.selectedImage = null;
        post.likesCount = 0;
        post.likedByMe = false;
      },
    });
  }

  onImageSelected(event: Event) {
    const input = event.target as HTMLInputElement;
    this.selectedImage = input.files?.[0] ?? null;
  }

  deletePost(postId: string) {
    this.profileService.deletePost(postId).subscribe({
      next: () => {
        this.posts = this.posts.filter((p) => p.id !== postId);
      },
    });
  }

  startEdit(post: Post) {
    this.editingPostId = post.id;
    this.editTitle = post.title;
    this.editContent = post.content;
  }

  cancelEdit() {
    this.editingPostId = null;
  }

  saveEdit(post: Post) {
    const title = this.editTitle.trim();
    const content = this.editContent.trim();
    if (!title || !content) return;
    this.profileService.updatePost(post.id, title, content).subscribe({
      next: (updated) => {
        post.title = updated.title;
        post.content = updated.content;
        this.editingPostId = null;
      },
      error: (err) => console.error('Update failed', err)
    });
  }

  isMyPost(post: Post): boolean {
    return post.authorId === this.profileService.getCurrentUserId();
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

export { HomeComponent as Home };
