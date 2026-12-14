import { Component, OnDestroy, inject, signal } from '@angular/core';
import { FormsModule, NgForm } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { RegisterData, RegisterService } from './register.service';

@Component({
  selector: 'app-register',
  standalone: true,
  imports: [FormsModule, RouterLink],
  templateUrl: './register.pages.html',
  styleUrls: ['./register.pages.css'],
})
export class RegisterComponent implements OnDestroy {
  private registerService = inject(RegisterService);
  private router = inject(Router);

  firstName = signal('');
  lastName = signal('');
  email = signal('');
  password = signal('');
  bio = signal('');
  username = signal('');

  selectedFile = signal<File | undefined>(undefined);
  previewUrl = signal<string | null>(null);
  errorMessage = signal('');

  submitted = signal(false);
  submitting = signal(false);

  ngOnDestroy() {
    this.revokePreview();
  }

  onFileSelected(event: Event) {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    if (!file) return;
    this.revokePreview();
    this.selectedFile.set(file);
    this.previewUrl.set(URL.createObjectURL(file));
  }

  register(form: NgForm) {
    this.submitted.set(true);
    this.errorMessage.set('');

    if (form.invalid || this.submitting()) {
      form.control.markAllAsTouched();
      return;
    }

    const userData: RegisterData = {
      firstName: this.firstName().trim(),
      lastName: this.lastName().trim(),
      email: this.email().trim(),
      password: this.password(),
      bio: this.bio().trim(),
      username: this.username().trim(),
    };

    this.submitting.set(true);
    this.registerService.registerUser(userData, this.selectedFile()).subscribe({
      next: () => {
        this.submitting.set(false);
        this.router.navigate(['/login'], { queryParams: { registered: '1' } });
      },
      error: (err) => {
        this.submitting.set(false);
        if (err.status === 409) {
          this.errorMessage.set(err.error?.message || 'Email or username already exists.');
        } else if (err.status === 400) {
          this.errorMessage.set(err.error?.message || 'Check your details — password must be at least 8 characters.');
        } else {
          this.errorMessage.set('Registration failed. Is the backend running on http://localhost:8080?');
        }
      },
    });
  }

  private revokePreview() {
    const url = this.previewUrl();
    if (url) {
      URL.revokeObjectURL(url);
      this.previewUrl.set(null);
    }
  }
}

export { RegisterComponent as Register };
