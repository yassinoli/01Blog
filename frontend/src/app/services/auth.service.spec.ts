import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { AuthService } from './auth.service';
import { AuthResponse, LoginRequest, RegisterRequest, User } from '../models/auth.models';

describe('AuthService', () => {
  let service: AuthService;
  let httpMock: HttpTestingController;

  const mockResponse: AuthResponse = {
    token: 'jwt-header.jwt-payload.jwt-signature',
    tokenType: 'Bearer',
    id: 10,
    username: 'alex',
    email: 'alex@example.com',
    fullName: 'Alex Smith',
    role: 'ROLE_USER',
    message: 'Success'
  };

  beforeEach(() => {
    localStorage.clear();

    TestBed.configureTestingModule({
      providers: [
        AuthService,
        provideHttpClient(),
        provideHttpClientTesting()
      ]
    });

    service = TestBed.inject(AuthService);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpMock.verify();
    localStorage.clear();
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
    expect(service.isAuthenticated()).toBe(false);
  });

  it('should authenticate user and store data on login', () => {
    const loginRequest: LoginRequest = {
      usernameOrEmail: 'alex',
      password: 'password123'
    };

    service.login(loginRequest).subscribe((res) => {
      expect(res).toEqual(mockResponse);
      expect(service.isAuthenticated()).toBe(true);
      expect(service.currentUser()?.username).toBe('alex');
      expect(service.token()).toBe(mockResponse.token);
      expect(localStorage.getItem('token')).toBe(mockResponse.token);
    });

    const req = httpMock.expectOne('http://localhost:8080/api/auth/login');
    expect(req.request.method).toBe('POST');
    expect(req.request.body).toEqual(loginRequest);
    req.flush(mockResponse);
  });

  it('should authenticate user and store data on register', () => {
    const registerRequest: RegisterRequest = {
      username: 'alex',
      email: 'alex@example.com',
      password: 'password123'
    };

    service.register(registerRequest).subscribe((res) => {
      expect(res).toEqual(mockResponse);
      expect(service.isAuthenticated()).toBe(true);
      expect(service.token()).toBe(mockResponse.token);
      expect(localStorage.getItem('token')).toBe(mockResponse.token);
    });

    const req = httpMock.expectOne('http://localhost:8080/api/auth/register');
    expect(req.request.method).toBe('POST');
    req.flush(mockResponse);
  });

  it('should fetch current user and update signal', () => {
    const userDto: User = {
      id: 10,
      username: 'alex',
      email: 'alex@example.com',
      fullName: 'Alex Smith',
      role: 'ROLE_USER',
      bio: 'Coding fullstack'
    };

    service.getCurrentUser().subscribe((user) => {
      expect(user).toEqual(userDto);
      expect(service.currentUser()?.bio).toBe('Coding fullstack');
    });

    const req = httpMock.expectOne('http://localhost:8080/api/auth/me');
    expect(req.request.method).toBe('GET');
    req.flush(userDto);
  });

  it('should clear stored session on logout', () => {
    localStorage.setItem('token', 'sample-token');
    service.token.set('sample-token');
    service.currentUser.set({
      id: 1,
      username: 'alex',
      email: 'alex@test.com',
      role: 'ROLE_USER'
    });

    expect(service.isAuthenticated()).toBe(true);

    service.logout();

    expect(service.isAuthenticated()).toBe(false);
    expect(service.token()).toBeNull();
    expect(service.currentUser()).toBeNull();
    expect(localStorage.getItem('token')).toBeNull();
    expect(localStorage.getItem('user')).toBeNull();
  });

  it('should detect admin role correctly', () => {
    service.currentUser.set({
      id: 1,
      username: 'admin',
      email: 'admin@test.com',
      role: 'ROLE_ADMIN'
    });
    expect(service.isAdmin()).toBe(true);

    service.currentUser.set({
      id: 2,
      username: 'student',
      email: 'student@test.com',
      role: 'ROLE_USER'
    });
    expect(service.isAdmin()).toBe(false);
  });
});
