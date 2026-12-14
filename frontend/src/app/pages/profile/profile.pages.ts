import { Component, DestroyRef, OnDestroy, OnInit, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { EMPTY, catchError, forkJoin, of, switchMap } from 'rxjs';
import { PostCardComponent } from '../../components/post-card/post-card.component';
import { ReportModalComponent } from '../../components/report-modal/report-modal.component';
import { AuthService } from '../../services/auth.service';
import { Post, Profile, ProfileService } from './profile.service';

@Component({
  selector: 'app-profile',
  standalone: true,
  imports: [RouterLink, FormsModule, PostCardComponent, ReportModalComponent],
  templateUrl: './profile.pages.html',
  styleUrls: ['./profile.pages.css'],
})
export class ProfileComponent implements OnInit, OnDestroy {
  private profileService = inject(ProfileService);
  private authService = inject(AuthService);
  private router = inject(Router);
  private route = inject(ActivatedRoute);
  private destroyRef = inject(DestroyRef);

  profile = signal<Profile | null>(null);
  imageUrl = computed(() => this.profileService.getImageUrl(this.profile()?.profileImageUrl));
  profileInitials = computed(() => {
    const p = this.profile();
    if (!p) return '';
    const first = p.firstName?.[0] ?? '';
    const last = p.lastName?.[0] ?? '';
    return (first + last || p.username?.[0] || '?').toUpperCase();
  });

  loading = signal(true);
  errorMessage = signal('');
  isOwner = signal(true);
  isFollowing = signal(false);
  followLoading = signal(false);
  postsCount = signal(0);
  followersCount = signal(0);
  followingCount = signal(0);

  activeTab = signal<'posts' | 'media' | 'likes'>('posts');
  posts = signal<Post[]>([]);
  likedPosts = signal<Post[]>([]);
  loadingLikes = signal(false);
  loadingPosts = signal(false);

  displayedPosts = computed(() => {
    const tab = this.activeTab();
    if (tab === 'media') {
      return this.posts().filter((p) => !!p.imageUrl);
    }
    if (tab === 'likes') {
      return this.likedPosts();
    }
    return this.posts();
  });

  // Create Post on personal block
  newPostTitle = signal('');
  newPostContent = signal('');
  selectedMedia = signal<File | null>(null);
  mediaPreviewUrl = signal<string | null>(null);
  mediaPreviewType = signal<'IMAGE' | 'VIDEO'>('IMAGE');
  creatingPost = signal(false);
  postError = signal('');

  // Edit Profile
  editingProfile = signal(false);
  editFirstName = signal('');
  editLastName = signal('');
  editBio = signal('');
  editAvatarFile = signal<File | null>(null);
  editAvatarPreview = signal<string | null>(null);
  savingProfile = signal(false);
  profileSaveError = signal('');

  // Report Modal
  reportModalOpen = signal(false);
  reportTargetUserId = signal('');
  reportTargetUsername = signal('');
  reportPostId = signal<string | null>(null);
  reportPostTitle = signal<string | null>(null);

  ngOnInit() {
    this.route.paramMap
      .pipe(
        switchMap((params) => {
          const routeId = params.get('id');
          const currentUserId = this.authService.getCurrentUserId();
          const id = routeId ?? currentUserId;
          if (!id) {
            this.router.navigate(['/login']);
            return EMPTY;
          }

          const owner = id === currentUserId;
          this.isOwner.set(owner);
          this.activeTab.set('posts');
          this.editingProfile.set(false);
          this.errorMessage.set('');
          this.likedPosts.set([]);
          this.loadingLikes.set(false);
          this.loadingPosts.set(true);

          if (owner) {
            const saved = this.authService.getCurrentUser();
            if (saved) {
              this.profile.set({
                id: saved.id,
                firstName: saved.firstName,
                lastName: saved.lastName,
                username: saved.username,
                email: saved.email,
                bio: saved.bio,
                profileImageUrl: saved.profileImageUrl,
                role: saved.role,
              });
              this.loading.set(false);
            } else {
              this.loading.set(true);
              this.profile.set(null);
            }
          } else {
            this.loading.set(true);
            this.profile.set(null);
          }

          return forkJoin({
            profile: this.profileService.getProfile(id).pipe(catchError(() => of(null))),
            posts: this.profileService.getPostsByUser(id).pipe(catchError(() => of([] as Post[]))),
            followers: this.profileService.followersCount(id).pipe(catchError(() => of({ count: 0 }))),
            following: this.profileService.followingCount(id).pipe(catchError(() => of({ count: 0 }))),
            followState:
              !owner && currentUserId
                ? this.profileService.isFollowing(currentUserId, id).pipe(catchError(() => of({ following: false })))
                : of({ following: false }),
          });
        }),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe(({ profile, posts, followers, following, followState }) => {
        if (profile) {
          this.profile.set(profile);
        } else if (!this.profile()) {
          this.errorMessage.set('Could not load user block.');
        }
        this.posts.set(posts);
        this.postsCount.set(posts.length);
        this.followersCount.set(followers.count);
        this.followingCount.set(following.count);
        this.isFollowing.set(followState.following);
        this.loading.set(false);
        this.loadingPosts.set(false);
      });
  }

  ngOnDestroy() {
    this.revokeMediaPreview();
    this.revokeAvatarPreview();
  }

  switchTab(tab: 'posts' | 'media' | 'likes') {
    this.activeTab.set(tab);
    const p = this.profile();
    if (tab === 'likes' && p) {
      this.loadingLikes.set(true);
      this.profileService
        .getLikedPosts(p.id)
        .pipe(takeUntilDestroyed(this.destroyRef))
        .subscribe({
          next: (posts) => {
            this.likedPosts.set(posts);
            this.loadingLikes.set(false);
          },
          error: () => {
            this.loadingLikes.set(false);
          },
        });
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
    this.revokeMediaPreview();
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
        this.postsCount.set(this.posts().length);
        this.newPostTitle.set('');
        this.newPostContent.set('');
        this.clearMediaPreview(fileInput);
        this.creatingPost.set(false);
      },
      error: (err) => {
        this.creatingPost.set(false);
        this.postError.set(err.error?.message || 'Failed to publish post.');
      },
    });
  }

  onPostDeleted(postId: string) {
    this.posts.update((curr) => curr.filter((p) => p.id !== postId));
    this.likedPosts.update((curr) => curr.filter((p) => p.id !== postId));
    this.postsCount.set(this.posts().length);
  }

  onPostUpdated(updated: Post) {
    this.posts.update((curr) => curr.map((p) => (p.id === updated.id ? updated : p)));
    this.likedPosts.update((curr) => curr.map((p) => (p.id === updated.id ? updated : p)));
  }

  startEdit() {
    const p = this.profile();
    if (!p) return;
    this.editingProfile.set(true);
    this.editFirstName.set(p.firstName);
    this.editLastName.set(p.lastName);
    this.editBio.set(p.bio || '');
    this.editAvatarFile.set(null);
    this.revokeAvatarPreview();
    this.profileSaveError.set('');
  }

  cancelEditProfile() {
    this.editingProfile.set(false);
    this.editAvatarFile.set(null);
    this.revokeAvatarPreview();
  }

  onAvatarSelected(event: Event) {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    if (!file) return;
    this.revokeAvatarPreview();
    this.editAvatarFile.set(file);
    this.editAvatarPreview.set(URL.createObjectURL(file));
    input.value = '';
  }

  saveProfile() {
    const p = this.profile();
    const firstName = this.editFirstName().trim();
    const lastName = this.editLastName().trim();
    if (!p || !firstName || !lastName || this.savingProfile()) return;

    this.savingProfile.set(true);
    this.profileSaveError.set('');
    this.profileService
      .updateProfile(
        p.id,
        {
          firstName,
          lastName,
          bio: this.editBio().trim(),
        },
        this.editAvatarFile()
      )
      .subscribe({
        next: (updated) => {
          this.profile.set(updated);
          if (this.isOwner()) {
            this.authService.updateStoredUser({
              firstName: updated.firstName,
              lastName: updated.lastName,
              bio: updated.bio,
              profileImageUrl: updated.profileImageUrl,
            });
          }
          this.savingProfile.set(false);
          this.cancelEditProfile();
        },
        error: (err) => {
          this.savingProfile.set(false);
          this.profileSaveError.set(err.error?.message || 'Failed to update profile.');
        },
      });
  }

  toggleFollow() {
    const currentUserId = this.authService.getCurrentUserId();
    const p = this.profile();
    if (!currentUserId || !p || this.followLoading()) return;

    this.followLoading.set(true);
    if (this.isFollowing()) {
      this.profileService.unfollow(currentUserId, p.id).subscribe({
        next: (res) => {
          this.isFollowing.set(res.following);
          this.followersCount.update((c) => Math.max(0, c - 1));
          this.followLoading.set(false);
        },
        error: () => {
          this.followLoading.set(false);
        },
      });
    } else {
      this.profileService.follow(currentUserId, p.id).subscribe({
        next: (res) => {
          this.isFollowing.set(res.following);
          this.followersCount.update((c) => c + 1);
          this.followLoading.set(false);
        },
        error: () => {
          this.followLoading.set(false);
        },
      });
    }
  }

  openReportUser() {
    const p = this.profile();
    if (!p) return;
    this.reportTargetUserId.set(p.id);
    this.reportTargetUsername.set(p.username);
    this.reportPostId.set(null);
    this.reportPostTitle.set(null);
    this.reportModalOpen.set(true);
  }

  openReportPost(post: Post) {
    this.reportTargetUserId.set(post.authorId);
    this.reportTargetUsername.set(post.authorUsername);
    this.reportPostId.set(post.id);
    this.reportPostTitle.set(post.title);
    this.reportModalOpen.set(true);
  }

  private revokeMediaPreview() {
    const url = this.mediaPreviewUrl();
    if (url) {
      URL.revokeObjectURL(url);
      this.mediaPreviewUrl.set(null);
    }
  }

  private revokeAvatarPreview() {
    const url = this.editAvatarPreview();
    if (url) {
      URL.revokeObjectURL(url);
      this.editAvatarPreview.set(null);
    }
  }
}

export { ProfileComponent as Profile };
