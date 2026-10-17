import { Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { AbstractControl, FormBuilder, FormGroup, ReactiveFormsModule, ValidationErrors, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { AuthService } from '../../services/auth.service';
import { RegisterRequest } from '../../models/auth.models';

function passwordMatchValidator(control: AbstractControl): ValidationErrors | null {
  const password = control.get('password');
  const confirmPassword = control.get('confirmPassword');

  if (password && confirmPassword && password.value !== confirmPassword.value) {
    confirmPassword.setErrors({ passwordMismatch: true });
    return { passwordMismatch: true };
  }
  return null;
}

@Component({
  selector: 'app-register',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, RouterLink],
  templateUrl: './register.component.html',
  styleUrl: './register.component.css'
})
export class RegisterComponent {
  private fb = inject(FormBuilder);
  private authService = inject(AuthService);
  private router = inject(Router);

  registerForm: FormGroup = this.fb.group(
    {
      username: [
        '',
        [
          Validators.required,
          Validators.minLength(3),
          Validators.maxLength(50),
          Validators.pattern(/^[a-zA-Z0-9_.-]+$/)
        ]
      ],
      email: ['', [Validators.required, Validators.email]],
      fullName: ['', [Validators.maxLength(100)]],
      password: ['', [Validators.required, Validators.minLength(6), Validators.maxLength(100)]],
      confirmPassword: ['', [Validators.required]],
      bio: ['', [Validators.maxLength(500)]]
    },
    { validators: passwordMatchValidator }
  );

  isLoading = false;
  errorMessage: string | null = null;
  fieldErrors: Record<string, string> = {};
  successMessage: string | null = null;
  showPassword = false;
  showConfirmPassword = false;

  get f() {
    return this.registerForm.controls;
  }

  togglePasswordVisibility(): void {
    this.showPassword = !this.showPassword;
  }

  toggleConfirmPasswordVisibility(): void {
    this.showConfirmPassword = !this.showConfirmPassword;
  }

  onSubmit(): void {
    this.errorMessage = null;
    this.fieldErrors = {};
    this.successMessage = null;

    if (this.registerForm.invalid) {
      this.registerForm.markAllAsTouched();
      return;
    }

    this.isLoading = true;

    const formValue = this.registerForm.value;
    const request: RegisterRequest = {
      username: formValue.username.trim(),
      email: formValue.email.trim(),
      password: formValue.password,
      fullName: formValue.fullName ? formValue.fullName.trim() : undefined,
      bio: formValue.bio ? formValue.bio.trim() : undefined
    };

    this.authService.register(request).subscribe({
      next: (response) => {
        this.isLoading = false;
        this.successMessage = `Registration successful! Welcome to 01Blog, ${response.username}. Redirecting...`;
        this.registerForm.reset();
        setTimeout(() => {
          this.router.navigate(['/home']);
        }, 800);
      },
      error: (err) => {
        this.isLoading = false;
        if (err.error) {
          if (err.error.validationErrors) {
            this.fieldErrors = err.error.validationErrors;
          }
          this.errorMessage = err.error.message || 'Registration failed. Please check the form.';
        } else {
          this.errorMessage = 'Connection to server failed. Please ensure the backend is running.';
        }
      }
    });
  }
}
