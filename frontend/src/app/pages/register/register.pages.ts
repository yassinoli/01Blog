import { Component, inject } from '@angular/core';
import { FormsModule, NgForm } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { RegisterService, RegisterData } from './register.service';

@Component({
  selector: 'app-register',
  standalone: true,
  imports: [FormsModule, RouterLink],
  templateUrl: './register.pages.html',
  styleUrls: ['./register.pages.css'],
})
export class RegisterComponent {
  private registerService = inject(RegisterService);
  private router = inject(Router);

  firstName = '';
  lastName = '';
  email = '';
  password = '';
  bio = '';
  username = '';

  selectedFile?: File;
  previewUrl: string | null = null;
  errorMessage = '';

  submitted = false;

  onFileSelected(event: Event) {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    if (!file) return;
    this.selectedFile = file;
    this.previewUrl = URL.createObjectURL(file);
  }

  register(form: NgForm) {
    this.submitted = true;
    this.errorMessage = '';

    if (form.invalid) {
      form.control.markAllAsTouched();
      return;
    }

    const userData: RegisterData = {
      firstName: this.firstName.trim(),
      lastName: this.lastName.trim(),
      email: this.email.trim(),
      password: this.password,
      bio: this.bio.trim(),
      username: this.username.trim(),
    };

    this.registerService.registerUser(userData, this.selectedFile).subscribe({
      next: (res) => {
        console.log('Success:', res);
        this.router.navigate(['/login']);
      },
      error: (err) => {
        console.error('Error:', err);
        if (err.status === 409) {
          this.errorMessage = 'Email or username already exists.';
        } else if (err.status === 400) {
          this.errorMessage = 'Check your details — password must be at least 8 characters.';
        } else {
          this.errorMessage = 'Registration failed. Is the backend running on http://localhost:8080?';
        }
      },
    });
  }
}

export { RegisterComponent as Register };
