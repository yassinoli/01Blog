import { Component, inject } from '@angular/core';
import { FormsModule, NgForm } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { LoginService } from './login.service';

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [FormsModule, RouterLink],
  templateUrl: './login.pages.html',
  styleUrls: ['./login.pages.css'],
})
export class LoginComponent {
  private router = inject(Router);
  private loginService = inject(LoginService);

  identifier = '';
  password = '';

  submitted = false;
  errorMessage = '';

  login(form: NgForm) {
    this.submitted = true;
    this.errorMessage = '';
    if (form.valid) {
      const loginData = {
        identifier: this.identifier.trim(),
        password: this.password,
      };
      this.loginService.loginUser(loginData).subscribe({
        next: (response) => {
          localStorage.setItem('auth_token', response.token);
          localStorage.setItem('currentUser', JSON.stringify(response));
          this.router.navigate(['/home']);
        },
        error: (error) => {
          if (error.status === 401) {
            this.errorMessage = 'Invalid email/username or password.';
          } else if (error.status === 403) {
            this.errorMessage = error.error?.message || 'Your account has been banned.';
          } else {
            this.errorMessage = 'Login failed. Is the backend running on http://localhost:8080?';
          }
        },
      });
    }
  }
}

export { LoginComponent as Login };
