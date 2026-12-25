import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { provideRouter } from '@angular/router';
import { AppComponent } from './app';
import { AuthService } from './services/auth.service';

describe('AppComponent', () => {
  let httpMock: HttpTestingController;
  let authService: AuthService;

  beforeEach(async () => {
    localStorage.clear();
    await TestBed.configureTestingModule({
      imports: [AppComponent],
      providers: [
        provideRouter([]),
        provideHttpClient(),
        provideHttpClientTesting(),
      ],
    }).compileComponents();

    httpMock = TestBed.inject(HttpTestingController);
    authService = TestBed.inject(AuthService);
  });

  afterEach(() => {
    httpMock.verify();
  });

  it('should create the app', () => {
    const fixture = TestBed.createComponent(AppComponent);
    const app = fixture.componentInstance;
    expect(app).toBeTruthy();
  });

  it('should render brand logo and guest links when logged out', async () => {
    const fixture = TestBed.createComponent(AppComponent);
    await fixture.whenStable();
    const compiled = fixture.nativeElement as HTMLElement;
    expect(compiled.querySelector('.navbar-brand')?.textContent).toContain('01Blog');
    expect(compiled.textContent).toContain('Login');
    expect(compiled.textContent).toContain('Register');
    expect(compiled.textContent).not.toContain('Feed');
  });

  it('should reactively update navbar when session changes in zoneless mode', async () => {
    const fixture = TestBed.createComponent(AppComponent);
    await fixture.whenStable();

    authService.setSession({
      token: 'test-token',
      id: 'u1',
      username: 'alice',
      firstName: 'Alice',
      lastName: 'Smith',
      email: 'alice@01blog.com',
      bio: '',
      role: 'ADMIN',
    });

    await fixture.whenStable();

    const req = httpMock.expectOne('http://localhost:8080/api/notifications');
    req.flush([]);
    await fixture.whenStable();

    const compiled = fixture.nativeElement as HTMLElement;
    expect(compiled.textContent).toContain('Feed');
    expect(compiled.textContent).toContain('My Block');
    expect(compiled.textContent).toContain('Admin Dashboard');
    expect(compiled.textContent).toContain('Log out');

    authService.clearSession();
    await fixture.whenStable();

    expect(compiled.textContent).toContain('Login');
    expect(compiled.textContent).not.toContain('Admin Dashboard');
  });
});
