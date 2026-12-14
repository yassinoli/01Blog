import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { provideRouter } from '@angular/router';
import { Subject } from 'rxjs';
import { AppComponent } from './app';
import { AuthService } from './services/auth.service';
import { WebSocketService, WsCommentEvent, WsNotificationEvent } from './services/websocket.service';

class MockWebSocketService {
  notifications$ = new Subject<WsNotificationEvent>();
  comments$ = new Subject<WsCommentEvent>();
  connect = vi.fn();
  disconnect = vi.fn();
}

describe('AppComponent', () => {
  let httpMock: HttpTestingController;
  let authService: AuthService;
  let wsService: MockWebSocketService;

  beforeEach(async () => {
    localStorage.clear();
    wsService = new MockWebSocketService();
    await TestBed.configureTestingModule({
      imports: [AppComponent],
      providers: [
        provideRouter([]),
        provideHttpClient(),
        provideHttpClientTesting(),
        { provide: WebSocketService, useValue: wsService },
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
    expect(wsService.connect).toHaveBeenCalled();
    expect(compiled.textContent).toContain('Feed');
    expect(compiled.textContent).toContain('My Block');
    expect(compiled.textContent).toContain('Admin Dashboard');
    expect(compiled.textContent).toContain('Log out');

    authService.clearSession();
    await fixture.whenStable();

    expect(wsService.disconnect).toHaveBeenCalled();
    expect(compiled.textContent).toContain('Login');
    expect(compiled.textContent).not.toContain('Admin Dashboard');
  });
});
