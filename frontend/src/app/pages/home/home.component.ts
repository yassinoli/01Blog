import { Component, inject, OnInit } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { ProfileService, Post } from '../profile/profile.service';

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
  selectedImage: File | null = null;
  loading = true;

  ngOnInit() {
    this.profileService.getAllPosts().subscribe({
      next: (posts) => {
        this.posts = posts;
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
    this.profileService.createPost(authorId, title, content).subscribe({
      next: (post) => {
        this.posts = [post, ...this.posts];
        this.newPostTitle = '';
        this.newPostContent = '';
        this.selectedImage = null;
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

  isMyPost(post: Post): boolean {
    return post.authorId === this.profileService.getCurrentUserId();
  }
}

export { HomeComponent as Home };
