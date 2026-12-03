import { Component, inject, OnInit } from '@angular/core';
import { ProfileService, Profile } from './profile.service';
import { Router, RouterLink, ActivatedRoute } from '@angular/router';
@Component({
  selector: 'app-profile',
  standalone: true,
  imports: [RouterLink],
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
  posts: { id: string; text: string; createdAt: string }[] = [];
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
    const saved = localStorage.getItem('currentUser');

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

    this.profileService.getProfile(id).subscribe({
      next: (res) => {
        this.profile = res;
        this.postsCount = this.posts.length;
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
    if (!this.isOwner) {
      const currentUserId = this.profileService.getCurrentUserId();
      if (currentUserId) {
        this.profileService.isFollowing(currentUserId, id).subscribe({
          next: (res) => (this.isFollowing = res.following),
        });
      }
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

}

export { ProfileComponent as Profile };