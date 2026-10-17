import { TestBed } from '@angular/core/testing';
import { Router, ActivatedRouteSnapshot, RouterStateSnapshot } from '@angular/router';
import { vi, describe, it, expect, beforeEach } from 'vitest';
import { authGuard, guestGuard } from './auth.guard';
import { AuthService } from '../services/auth.service';

describe('Auth Guards', () => {
  let authService: AuthService;
  let router: Router;

  const mockRoute = {} as ActivatedRouteSnapshot;
  const mockState = { url: '/profile' } as RouterStateSnapshot;

  beforeEach(() => {
    localStorage.clear();

    TestBed.configureTestingModule({
      providers: [
        {
          provide: AuthService,
          useValue: {
            isAuthenticated: vi.fn()
          }
        },
        {
          provide: Router,
          useValue: {
            createUrlTree: vi.fn().mockReturnValue('/login')
          }
        }
      ]
    });

    authService = TestBed.inject(AuthService);
    router = TestBed.inject(Router);
  });

  describe('authGuard', () => {
    it('should allow access if authenticated', () => {
      vi.mocked(authService.isAuthenticated).mockReturnValue(true);
      const result = TestBed.runInInjectionContext(() => authGuard(mockRoute, mockState));
      expect(result).toBe(true);
    });

    it('should redirect to login if unauthenticated', () => {
      vi.mocked(authService.isAuthenticated).mockReturnValue(false);
      TestBed.runInInjectionContext(() => authGuard(mockRoute, mockState));
      expect(router.createUrlTree).toHaveBeenCalledWith(['/login'], {
        queryParams: { returnUrl: '/profile' }
      });
    });
  });

  describe('guestGuard', () => {
    it('should allow access to guests if unauthenticated', () => {
      vi.mocked(authService.isAuthenticated).mockReturnValue(false);
      const result = TestBed.runInInjectionContext(() => guestGuard(mockRoute, mockState));
      expect(result).toBe(true);
    });

    it('should redirect authenticated users to home', () => {
      vi.mocked(authService.isAuthenticated).mockReturnValue(true);
      TestBed.runInInjectionContext(() => guestGuard(mockRoute, mockState));
      expect(router.createUrlTree).toHaveBeenCalledWith(['/home']);
    });
  });
});
