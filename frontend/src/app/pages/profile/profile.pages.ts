import { Component, OnDestroy, OnInit, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { Subscription } from 'rxjs';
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

  private routeSub?: Subscription;

  profile: Profile | null = null;
  imageUrl: string | null = null;
  loading = true;
  errorMessage = '';
  isOwner = true;
  isFollowing = false;
  postsCount = 0;
  followersCount = 0;
  followingCount = 0;

  activeTab: 'posts' | 'media' | 'likes' = 'posts';
  posts: Post[] = [];
  likedPosts: Post[] = [];
  loadingLikes = false;

  // Create Post on personal block
  newPostTitle = '';
  newPostContent = '';
  selectedMedia: File | null = null;
  mediaPreviewUrl: string | null = null;
  mediaPreviewType: 'IMAGE' | 'VIDEO' = 'IMAGE';
  creatingPost = false;
  postError = '';

  // Edit Profile
  editingProfile = false;
  editFirstName = '';
  editLastName = '';
  editBio = '';
  editAvatarFile: File | null = null;
  editAvatarPreview: string | null = null;
  savingProfile = false;
  profileSaveError = '';

  // Report Modal
  reportModalOpen = false;
  reportPostId: string | null = null;
  reportPostTitle: string | null = null;

  ngOnInit() {
    this.routeSub = this.route.paramMap.subscribe((params) => {
      const routeId = params.get('id');
      const currentUserId = this.profileService.getCurrentUserId();
      const id = routeId ?? currentUserId;
      if (!id) {
        this.router.navigate(['/login']);
        return;
      }
      this.loadProfilePage(id, currentUserId);
    });
  }

  ngOnDestroy() {
    this.routeSub?.unsubscribe();
    this.clearMediaPreview();
    if (this.editAvatarPreview) {
      URL.revokeObjectURL(this.editAvatarPreview);
    }
  }

  private loadProfilePage(id: string, currentUserId: string | null) {
    this.isOwner = id === currentUserId;
    this.activeTab = 'posts';
    this.editingProfile = false;
    this.errorMessage = '';
    this.likedPosts = [];

    if (this.isOwner) {
      const saved = this.authService.getCurrentUser();
      if (saved) {
        this.profile = {
          id: saved.id,
          firstName: saved.firstName,
          lastName: saved.lastName,
          username: saved.username,
          email: saved.email,
          bio: saved.bio,
          profileImageUrl: saved.profileImageUrl,
          role: saved.role,
        };
        this.imageUrl = this.profileService.getImageUrl(saved.profileImageUrl);
        this.loading = false;
      }
    } else {
      this.loading = true;
      this.profile = null;
      this.imageUrl = null;
    }

    this.profileService.getProfile(id).subscribe({
      next: (res) => {
        this.profile = res;
        this.imageUrl = this.profileService.getImageUrl(res.profileImageUrl);
        this.loading = false;
      },
      error: () => {
        if (!this.profile) {
          this.errorMessage = 'Could not load user block.';
        }
        this.loading = false;
      },
    });

    this.profileService.getPostsByUser(id).subscribe({
      next: (posts) => {
        this.posts = posts;
        this.postsCount = posts.length;
      },
      error: () => {
        this.posts = [];
      },
    });

    this.profileService.followersCount(id).subscribe({
      next: (res) => (this.followersCount = res.count),
    });
    this.profileService.followingCount(id).subscribe({
      next: (res) => (this.followingCount = res.count),
    });

    if (!this.isOwner && currentUserId) {
      this.profileService.isFollowing(currentUserId, id).subscribe({
        next: (res) => (this.isFollowing = res.following),
      });
    }
  }

  get displayedPosts(): Post[] {
    if (this.activeTab === 'media') {
      return this.posts.filter((p) => !!p.imageUrl);
    }
    if (this.activeTab === 'likes') {
      return this.likedPosts;
    }
    return this.posts;
  }

  switchTab(tab: 'posts' | 'media' | 'likes') {
    this.activeTab = tab;
    if (tab === 'likes' && this.profile && this.likedPosts.length === 0) {
      this.loadingLikes = true;
      this.profileService.getLikedPosts(this.profile.id).subscribe({
        next: (posts) => {
          this.likedPosts = posts;
          this.loadingLikes = false;
        },
        error: () => {
          this.loadingLikes = false;
        },
      });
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
        this.postsCount = this.posts.length;
        this.newPostTitle = '';
        this.newPostContent = '';
        this.clearMediaPreview();
        this.creatingPost = false;
      },
      error: (err) => {
        this.creatingPost = false;
        this.postError = err.error?.message || 'Failed to publish post.';
      },
    });
  }

  onPostDeleted(postId: string) {
    this.posts = this.posts.filter((p) => p.id !== postId);
    this.likedPosts = this.likedPosts.filter((p) => p.id !== postId);
    this.postsCount = this.posts.length;
  }

  startEdit() {
    if (!this.profile) return;
    this.editingProfile = true;
    this.editFirstName = this.profile.firstName;
    this.editLastName = this.profile.lastName;
    this.editBio = this.profile.bio || '';
    this.editAvatarFile = null;
    this.editAvatarPreview = null;
    this.profileSaveError = '';
  }

  cancelEditProfile() {
    this.editingProfile = false;
    if (this.editAvatarPreview) {
      URL.revokeObjectURL(this.editAvatarPreview);
      this.editAvatarPreview = null;
    }
  }

  onAvatarSelected(event: Event) {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    if (!file) return;
    if (this.editAvatarPreview) {
      URL.revokeObjectURL(this.editAvatarPreview);
    }
    this.editAvatarFile = file;
    this.editAvatarPreview = URL.createObjectURL(file);
  }

  saveProfile() {
    if (!this.profile || !this.editFirstName.trim() || !this.editLastName.trim()) return;
    this.savingProfile = true;
    this.profileSaveError = '';
    this.profileService
      .updateProfile(
        this.profile.id,
        {
          firstName: this.editFirstName.trim(),
          lastName: this.editLastName.trim(),
          bio: this.editBio.trim(),
        },
        this.editAvatarFile
      )
      .subscribe({
        next: (updated) => {
          this.profile = updated;
          this.imageUrl = this.profileService.getImageUrl(updated.profileImageUrl);
          this.authService.updateStoredUser({
            firstName: updated.firstName,
            lastName: updated.lastName,
            bio: updated.bio,
            profileImageUrl: updated.profileImageUrl,
          });
          this.savingProfile = false;
          this.cancelEditProfile();
        },
        error: (err) => {
          this.savingProfile = false;
          this.profileSaveError = err.error?.message || 'Failed to update profile.';
        },
      });
  }

  toggleFollow() {
    const currentUserId = this.profileService.getCurrentUserId();
    if (!currentUserId || !this.profile) return;

    if (this.isFollowing) {
      this.profileService.unfollow(currentUserId, this.profile.id).subscribe({
        next: (res) => {
          this.isFollowing = res.following;
          this.followersCount = Math.max(0, this.followersCount - 1);
        },
      });
    } else {
      this.profileService.follow(currentUserId, this.profile.id).subscribe({
        next: (res) => {
          this.isFollowing = res.following;
          this.followersCount += 1;
        },
      });
    }
  }

  openReportUser() {
    this.reportPostId = null;
    this.reportPostTitle = null;
    this.reportModalOpen = true;
  }

  openReportPost(post: Post) {
    this.reportPostId = post.id;
    this.reportPostTitle = post.title;
    this.reportModalOpen = true;
  }
}

export { ProfileComponent as Profile };
