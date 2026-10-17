import { Component, inject, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { AuthService } from '../../services/auth.service';

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, RouterLink],
  templateUrl: './login.component.html',
  styleUrl: './login.component.css'
})
export class LoginComponent implements OnInit {
  private fb = inject(FormBuilder);
  private authService = inject(AuthService);
  private router = inject(Router);
  private route = inject(ActivatedRoute);

  loginForm: FormGroup = this.fb.group({
    usernameOrEmail: ['', [Validators.required]],
    password: ['', [Validators.required]]
  });

  isLoading = false;
  errorMessage: string | null = null;
  successMessage: string | null = null;
  infoMessage: string | null = null;
  showPassword = false;
  returnUrl = '/home';

  ngOnInit(): void {
    if (this.authService.isAuthenticated()) {
      this.router.navigate(['/home']);
      return;
    }

    this.returnUrl = this.route.snapshot.queryParams['returnUrl'] || '/home';

    if (this.route.snapshot.queryParams['registered'] === 'true') {
      this.infoMessage = 'Registration successful! You can now log in with your credentials.';
    }
  }

  get f() {
    return this.loginForm.controls;
  }

  togglePasswordVisibility(): void {
    this.showPassword = !this.showPassword;
  }

  onSubmit(): void {
    this.errorMessage = null;
    this.successMessage = null;

    if (this.loginForm.invalid) {
      this.loginForm.markAllAsTouched();
      return;
    }

    this.isLoading = true;

    this.authService.login({
      usernameOrEmail: this.loginForm.value.usernameOrEmail.trim(),
      password: this.loginForm.value.password
    }).subscribe({
      next: (res) => {
        this.isLoading = false;
        const displayName = res.fullName || res.username;
        this.successMessage = `Welcome back, ${displayName}! Redirecting...`;
        
        // Navigate to returnUrl
        setTimeout(() => {
          this.router.navigateByUrl(this.returnUrl);
        }, 500);
      },
      error: (err) => {
        this.isLoading = false;
        if (err.status === 401) {
          this.errorMessage = err.error?.message || 'Invalid username/email or password.';
        } else if (err.status === 403) {
          this.errorMessage = err.error?.message || 'Your account has been locked or banned. Please contact administration.';
        } else if (err.status === 0) {
          this.errorMessage = 'Unable to connect to the server. Please verify the backend is running.';
        } else if (err.error?.message) {
          this.errorMessage = err.error.message;
        } else {
          this.errorMessage = 'An unexpected error occurred during login. Please try again.';
        }
      }
    });
  }
}
