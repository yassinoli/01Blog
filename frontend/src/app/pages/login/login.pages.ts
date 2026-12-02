import { Component } from '@angular/core';
import { FormsModule , NgForm } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { inject } from '@angular/core';
import { Router } from '@angular/router';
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
        password: this.password
      };
      this.loginService.loginUser(loginData).subscribe({
        next: (response) => {
          console.log('Login successful:', response);
          // Backend returns the user, no JWT yet. Save the user id as a
          // simple session flag so auth.guard can allow /home.
          localStorage.setItem('auth_token', response.id ?? 'logged-in');
          localStorage.setItem('currentUser', JSON.stringify(response));
          this.router.navigate(['/home']);
        },
        error: (error) => {
          console.error('Login failed:', error);
          if (error.status === 401) {
            this.errorMessage = 'Invalid email/username or password.';
          } else {
            this.errorMessage = 'Login failed. Is the backend running on http://localhost:8080?';
          }
        }
      });
    }
  }
}
export { LoginComponent as Login };
