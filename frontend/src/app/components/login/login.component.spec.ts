import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { provideRouter, Router } from '@angular/router';
import { of, throwError } from 'rxjs';
import { vi, describe, it, expect, beforeEach } from 'vitest';
import { LoginComponent } from './login.component';
import { AuthService } from '../../services/auth.service';
import { AuthResponse } from '../../models/auth.models';

describe('LoginComponent', () => {
  let component: LoginComponent;
  let fixture: ComponentFixture<LoginComponent>;
  let authService: AuthService;
  let router: Router;

  const mockAuthResponse: AuthResponse = {
    token: 'fake-jwt-token',
    tokenType: 'Bearer',
    id: 1,
    username: 'testuser',
    email: 'test@example.com',
    fullName: 'Test User',
    role: 'ROLE_USER',
    message: 'Login successful.'
  };

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [LoginComponent],
      providers: [
        provideHttpClient(),
        provideRouter([])
      ]
    }).compileComponents();

    fixture = TestBed.createComponent(LoginComponent);
    component = fixture.componentInstance;
    authService = TestBed.inject(AuthService);
    router = TestBed.inject(Router);
    fixture.detectChanges();
  });

  it('should create the login component', () => {
    expect(component).toBeTruthy();
  });

  it('should initialize loginForm with empty fields and invalid state', () => {
    expect(component.loginForm.valid).toBe(false);
    expect(component.loginForm.get('usernameOrEmail')?.value).toBe('');
    expect(component.loginForm.get('password')?.value).toBe('');
  });

  it('should validate required fields', () => {
    const usernameCtrl = component.loginForm.get('usernameOrEmail');
    const passwordCtrl = component.loginForm.get('password');

    expect(usernameCtrl?.valid).toBe(false);
    expect(passwordCtrl?.valid).toBe(false);

    usernameCtrl?.setValue('myusername');
    passwordCtrl?.setValue('mypassword123');

    expect(component.loginForm.valid).toBe(true);
  });

  it('should toggle password visibility flag', () => {
    expect(component.showPassword).toBe(false);
    component.togglePasswordVisibility();
    expect(component.showPassword).toBe(true);
    component.togglePasswordVisibility();
    expect(component.showPassword).toBe(false);
  });

  it('should not call authService.login if form is invalid', () => {
    const loginSpy = vi.spyOn(authService, 'login');
    component.onSubmit();
    expect(loginSpy).not.toHaveBeenCalled();
    expect(component.loginForm.touched).toBe(true);
  });

  it('should call authService.login and redirect on success', () => {
    vi.useFakeTimers();
    vi.spyOn(authService, 'login').mockReturnValue(of(mockAuthResponse));
    const navSpy = vi.spyOn(router, 'navigateByUrl');

    component.loginForm.setValue({
      usernameOrEmail: 'testuser',
      password: 'password123'
    });

    component.onSubmit();

    expect(authService.login).toHaveBeenCalledWith({
      usernameOrEmail: 'testuser',
      password: 'password123'
    });
    expect(component.successMessage).toContain('Welcome back, Test User!');

    vi.advanceTimersByTime(600);
    expect(navSpy).toHaveBeenCalledWith('/home');
    vi.useRealTimers();
  });

  it('should display error message on 401 unauthorized', () => {
    vi.spyOn(authService, 'login').mockReturnValue(
      throwError(() => ({ status: 401, error: { message: 'Invalid username/email or password.' } }))
    );

    component.loginForm.setValue({
      usernameOrEmail: 'wronguser',
      password: 'wrongpassword'
    });

    component.onSubmit();

    expect(component.isLoading).toBe(false);
    expect(component.errorMessage).toBe('Invalid username/email or password.');
  });

  it('should display error message on 403 forbidden / locked account', () => {
    vi.spyOn(authService, 'login').mockReturnValue(
      throwError(() => ({ status: 403, error: { message: 'Your account has been locked or banned.' } }))
    );

    component.loginForm.setValue({
      usernameOrEmail: 'banneduser',
      password: 'password123'
    });

    component.onSubmit();

    expect(component.isLoading).toBe(false);
    expect(component.errorMessage).toContain('banned');
  });
});
