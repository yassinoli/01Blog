import { Component, inject, OnInit } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { ProfileService, Profile } from './profile.service';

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

  profile: Profile | null = null;
  imageUrl: string | null = null;
  loading = true;
  errorMessage = '';
ngOnInit() {
  const id = this.profileService.getCurrentUserId();
  if (!id) {
    this.router.navigate(['/login']);
    return;
  }

  // Show the saved user immediately, so the page never stays on Loading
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

  this.profileService.getProfile(id).subscribe({
    next: (res) => {
      console.log('profile res:', res);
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
}
}

export { ProfileComponent as Profile };