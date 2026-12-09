import { Component, HostListener, OnDestroy, OnInit, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { PostCardComponent } from '../../components/post-card/post-card.component';
import { ReportModalComponent } from '../../components/report-modal/report-modal.component';
import { AuthService } from '../../services/auth.service';
import { Post, Profile, ProfileService } from '../profile/profile.service';

@Component({
  selector: 'app-home',
  standalone: true,
  imports: [FormsModule, RouterLink, PostCardComponent, ReportModalComponent],
  templateUrl: './home.component.html',
  styleUrls: ['./home.component.css'],
})
export class HomeComponent implements OnInit, OnDestroy {
  private profileService = inject(ProfileService);
  private authService = inject(AuthService);

  feedMode: 'feed' | 'explore' = 'feed';
  posts: Post[] = [];
  loading = true;
  loadingMore = false;
  hasMore = true;
  private page = 0;
  private readonly pageSize = 10;

  newPostTitle = '';
  newPostContent = '';
  selectedMedia: File | null = null;
  mediaPreviewUrl: string | null = null;
  mediaPreviewType: 'IMAGE' | 'VIDEO' = 'IMAGE';
  creatingPost = false;
  postError = '';

  userSearchQuery = '';
  discoveredUsers: Profile[] = [];

  reportModalOpen = false;
  reportTargetUserId = '';
  reportTargetUsername = '';
  reportPostId: string | null = null;
  reportPostTitle: string | null = null;

  ngOnInit() {
    this.loadPosts(true);
    this.loadUsers();
  }

  ngOnDestroy() {
    if (this.mediaPreviewUrl) {
      URL.revokeObjectURL(this.mediaPreviewUrl);
    }
  }

  switchFeed(mode: 'feed' | 'explore') {
    if (this.feedMode === mode) return;
    this.feedMode = mode;
    this.loadPosts(true);
  }

  loadPosts(reset = false) {
    if (reset) {
      this.page = 0;
      this.hasMore = true;
      this.posts = [];
      this.loading = true;
    } else {
      if (this.loadingMore || !this.hasMore) return;
      this.loadingMore = true;
    }

    const request$ =
      this.feedMode === 'feed'
        ? this.profileService.getFeedPosts(this.page, this.pageSize)
        : this.profileService.getAllPosts(this.page, this.pageSize);

    request$.subscribe({
      next: (incoming) => {
        if (incoming.length < this.pageSize) {
          this.hasMore = false;
        }
        const existingIds = new Set(this.posts.map((p) => p.id));
        const unique = incoming.filter((p) => !existingIds.has(p.id));
        this.posts = [...this.posts, ...unique];
        this.page += 1;
        this.loading = false;
        this.loadingMore = false;
      },
      error: () => {
        this.loading = false;
        this.loadingMore = false;
      },
    });
  }

  @HostListener('window:scroll')
  onWindowScroll() {
    if (this.loading || this.loadingMore || !this.hasMore) return;
    const scrollPos = window.innerHeight + window.scrollY;
    const threshold = document.documentElement.scrollHeight - 250;
    if (scrollPos >= threshold) {
      this.loadPosts(false);
    }
  }

  onMediaSelected(event: Event) {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    if (!file) return;
    this.clearMediaPreview();
    this.selectedMedia = file;
    this.mediaPreviewType = file.type.startsWith('video/') ? 'VIDEO' : 'IMAGE';
    this.mediaPreviewUrl = URL.createObjectURL(file);
  }

  clearMediaPreview() {
    if (this.mediaPreviewUrl) {
      URL.revokeObjectURL(this.mediaPreviewUrl);
    }
    this.selectedMedia = null;
    this.mediaPreviewUrl = null;
  }

  createPost() {
    const title = this.newPostTitle.trim();
    const content = this.newPostContent.trim();
    if (!title || !content) return;

    this.creatingPost = true;
    this.postError = '';
    this.profileService.createPost(title, content, this.selectedMedia).subscribe({
      next: (post) => {
        this.posts = [post, ...this.posts];
        this.newPostTitle = '';
        this.newPostContent = '';
        this.clearMediaPreview();
        this.creatingPost = false;
      },
      error: (err) => {
        this.creatingPost = false;
        this.postError = err.error?.message || 'Could not publish post. Check media type and size (max 50MB).';
      },
    });
  }

  onPostDeleted(postId: string) {
    this.posts = this.posts.filter((p) => p.id !== postId);
  }

  openReportForPost(post: Post) {
    this.reportTargetUserId = post.authorId;
    this.reportTargetUsername = post.authorUsername;
    this.reportPostId = post.id;
    this.reportPostTitle = post.title;
    this.reportModalOpen = true;
  }

  loadUsers() {
    const currentId = this.authService.getCurrentUserId();
    this.profileService.searchUsers(this.userSearchQuery).subscribe({
      next: (users) => {
        this.discoveredUsers = users.filter((u) => u.id !== currentId).slice(0, 8);
      },
    });
  }

  getAvatarUrl(path?: string | null): string | null {
    return this.profileService.getImageUrl(path);
  }
}

export { HomeComponent as Home };
