import { Component, OnInit, inject, signal } from '@angular/core';
import { FormsModule, NgForm } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { AuthService } from '../../services/auth.service';
import { LoginService } from './login.service';

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [FormsModule, RouterLink],
  templateUrl: './login.pages.html',
  styleUrls: ['./login.pages.css'],
})
export class LoginComponent implements OnInit {
  private router = inject(Router);
  private route = inject(ActivatedRoute);
  private loginService = inject(LoginService);
  private authService = inject(AuthService);

  identifier = signal('');
  password = signal('');

  submitted = signal(false);
  submitting = signal(false);
  errorMessage = signal('');
  registeredNotice = signal(false);

  ngOnInit() {
    this.registeredNotice.set(this.route.snapshot.queryParamMap.get('registered') === '1');
  }

  login(form: NgForm) {
    this.submitted.set(true);
    this.errorMessage.set('');
    if (form.invalid || this.submitting()) {
      form.control.markAllAsTouched();
      return;
    }

    const loginData = {
      identifier: this.identifier().trim(),
      password: this.password(),
    };

    this.submitting.set(true);
    this.loginService.loginUser(loginData).subscribe({
      next: (response) => {
        this.submitting.set(false);
        this.authService.setSession(response);
        this.router.navigate(['/home']);
      },
      error: (error) => {
        this.submitting.set(false);
        if (error.status === 401) {
          this.errorMessage.set('Invalid email/username or password.');
        } else if (error.status === 403) {
          this.errorMessage.set(error.error?.message || 'Your account has been banned.');
        } else {
          this.errorMessage.set('Login failed. Is the backend running on http://localhost:8080?');
        }
      },
    });
  }
}

export { LoginComponent as Login };
