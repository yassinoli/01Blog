import { Component, DestroyRef, HostListener, OnDestroy, OnInit, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { Subject, catchError, debounceTime, distinctUntilChanged, of, switchMap } from 'rxjs';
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
  private destroyRef = inject(DestroyRef);

  feedMode = signal<'feed' | 'explore'>('feed');
  posts = signal<Post[]>([]);
  loading = signal(true);
  feedError = signal('');
  loadingMore = signal(false);
  hasMore = signal(true);
  private page = 0;
  private readonly pageSize = 10;
  private feedRequestSeq = 0;

  newPostTitle = signal('');
  newPostContent = signal('');
  selectedMedia = signal<File | null>(null);
  mediaPreviewUrl = signal<string | null>(null);
  mediaPreviewType = signal<'IMAGE' | 'VIDEO'>('IMAGE');
  creatingPost = signal(false);
  postError = signal('');

  userSearchQuery = signal('');
  discoveredUsers = signal<Profile[]>([]);
  loadingUsers = signal(false);
  private searchTerms$ = new Subject<string>();

  reportModalOpen = signal(false);
  reportTargetUserId = signal('');
  reportTargetUsername = signal('');
  reportPostId = signal<string | null>(null);
  reportPostTitle = signal<string | null>(null);

  constructor() {
    this.searchTerms$
      .pipe(
        debounceTime(250),
        distinctUntilChanged(),
        switchMap((query) => {
          this.loadingUsers.set(true);
          return this.profileService.searchUsers(query).pipe(catchError(() => of([] as Profile[])));
        }),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe((users) => {
        const currentId = this.authService.getCurrentUserId();
        this.discoveredUsers.set(users.filter((u) => u.id !== currentId).slice(0, 8));
        this.loadingUsers.set(false);
      });
  }

  ngOnInit() {
    this.loadPosts(true);
    this.loadUsers('');
  }

  ngOnDestroy() {
    this.revokePreviewUrl();
  }

  switchFeed(mode: 'feed' | 'explore') {
    if (this.feedMode() === mode) return;
    this.feedMode.set(mode);
    this.loadPosts(true);
  }

  loadPosts(reset = false) {
    if (reset) {
      this.page = 0;
      this.hasMore.set(true);
      this.posts.set([]);
      this.loading.set(true);
      this.loadingMore.set(false);
      this.feedError.set('');
    } else {
      if (this.loadingMore() || !this.hasMore()) return;
      this.loadingMore.set(true);
    }

    const requestSeq = ++this.feedRequestSeq;
    const mode = this.feedMode();
    const request$ =
      mode === 'feed'
        ? this.profileService.getFeedPosts(this.page, this.pageSize)
        : this.profileService.getAllPosts(this.page, this.pageSize);

    request$.pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: (incoming) => {
        if (requestSeq !== this.feedRequestSeq) return;
        if (incoming.length < this.pageSize) {
          this.hasMore.set(false);
        }
        const existingIds = new Set(this.posts().map((p) => p.id));
        const unique = incoming.filter((p) => !existingIds.has(p.id));
        this.posts.update((curr) => [...curr, ...unique]);
        this.page += 1;
        this.loading.set(false);
        this.loadingMore.set(false);
      },
      error: () => {
        if (requestSeq !== this.feedRequestSeq) return;
        this.loading.set(false);
        this.loadingMore.set(false);
        if (reset) {
          this.feedError.set('Could not load posts. Please try again.');
        }
      },
    });
  }

  @HostListener('window:scroll')
  onWindowScroll() {
    if (this.loading() || this.loadingMore() || !this.hasMore()) return;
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
    this.clearMediaPreview(input);
    this.selectedMedia.set(file);
    this.mediaPreviewType.set(file.type.startsWith('video/') ? 'VIDEO' : 'IMAGE');
    this.mediaPreviewUrl.set(URL.createObjectURL(file));
  }

  clearMediaPreview(input?: HTMLInputElement) {
    this.revokePreviewUrl();
    this.selectedMedia.set(null);
    if (input) {
      input.value = '';
    }
  }

  createPost(fileInput?: HTMLInputElement) {
    const title = this.newPostTitle().trim();
    const content = this.newPostContent().trim();
    if (!title || !content || this.creatingPost()) return;

    this.creatingPost.set(true);
    this.postError.set('');
    this.profileService.createPost(title, content, this.selectedMedia()).subscribe({
      next: (post) => {
        this.posts.update((curr) => [post, ...curr]);
        this.newPostTitle.set('');
        this.newPostContent.set('');
        this.clearMediaPreview(fileInput);
        this.creatingPost.set(false);
      },
      error: (err) => {
        this.creatingPost.set(false);
        this.postError.set(err.error?.message || 'Could not publish post. Check media type and size (max 50MB).');
      },
    });
  }

  onPostDeleted(postId: string) {
    this.posts.update((curr) => curr.filter((p) => p.id !== postId));
  }

  onPostUpdated(updated: Post) {
    this.posts.update((curr) => curr.map((p) => (p.id === updated.id ? updated : p)));
  }

  openReportForPost(post: Post) {
    this.reportTargetUserId.set(post.authorId);
    this.reportTargetUsername.set(post.authorUsername);
    this.reportPostId.set(post.id);
    this.reportPostTitle.set(post.title);
    this.reportModalOpen.set(true);
  }

  onUserSearchChange(query: string) {
    this.userSearchQuery.set(query);
    this.searchTerms$.next(query);
  }

  loadUsers(query = this.userSearchQuery()) {
    this.loadingUsers.set(true);
    const currentId = this.authService.getCurrentUserId();
    this.profileService
      .searchUsers(query)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (users) => {
          this.discoveredUsers.set(users.filter((u) => u.id !== currentId).slice(0, 8));
          this.loadingUsers.set(false);
        },
        error: () => {
          this.loadingUsers.set(false);
        },
      });
  }

  getAvatarUrl(path?: string | null): string | null {
    return this.profileService.getImageUrl(path);
  }

  getInitials(user: Profile): string {
    const first = user.firstName?.[0] ?? '';
    const last = user.lastName?.[0] ?? '';
    return (first + last || user.username?.[0] || '?').toUpperCase();
  }

  private revokePreviewUrl() {
    const url = this.mediaPreviewUrl();
    if (url) {
      URL.revokeObjectURL(url);
      this.mediaPreviewUrl.set(null);
    }
  }
}

export { HomeComponent as Home };
