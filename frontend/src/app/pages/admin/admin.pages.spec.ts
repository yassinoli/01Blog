import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { provideRouter } from '@angular/router';
import { AdminComponent } from './admin.pages';
import { AuthService } from '../../services/auth.service';

describe('AdminComponent', () => {
  let httpMock: HttpTestingController;

  beforeEach(async () => {
    localStorage.clear();
    await TestBed.configureTestingModule({
      imports: [AdminComponent],
      providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()],
    }).compileComponents();

    httpMock = TestBed.inject(HttpTestingController);
    const authService = TestBed.inject(AuthService);
    authService.setSession({
      token: 'tok',
      id: 'admin1',
      username: 'admin',
      firstName: 'Admin',
      lastName: 'User',
      email: 'admin@01blog.com',
      bio: '',
      role: 'ADMIN',
    });
  });

  afterEach(() => {
    httpMock.verify();
  });

  it('should render stats and reports after async forkJoin load', async () => {
    const fixture = TestBed.createComponent(AdminComponent);
    await fixture.whenStable();

    httpMock.expectOne('http://localhost:8080/api/admin/stats').flush({
      totalUsers: 12,
      bannedUsers: 1,
      totalPosts: 34,
      hiddenPosts: 2,
      pendingReports: 1,
      totalReports: 3,
    });
    httpMock.expectOne('http://localhost:8080/api/admin/reports').flush([
      {
        id: 'r1',
        reporterId: 'u2',
        reporterUsername: 'bob',
        reportedUserId: 'u3',
        reportedUsername: 'charlie',
        reportedUserBanned: false,
        reportedPostId: 'p1',
        reportedPostTitle: 'Spam Post',
        reportedPostHidden: false,
        reason: 'Off-topic spam',
        status: 'PENDING',
        createdAt: '2026-12-14T10:00:00Z',
      },
    ]);
    httpMock.expectOne('http://localhost:8080/api/admin/users').flush([]);
    httpMock.expectOne('http://localhost:8080/api/admin/posts').flush([]);

    await fixture.whenStable();

    const compiled = fixture.nativeElement as HTMLElement;
    expect(compiled.textContent).toContain('Total Users');
    expect(compiled.textContent).toContain('34');
    expect(compiled.textContent).toContain('Off-topic spam');
    expect(compiled.textContent).toContain('@charlie');
  });
});
