import { Routes } from '@angular/router';
import { authGuard } from './guards/auth.guard';
import { LoginComponent } from './pages/login/login.pages';
import { RegisterComponent } from './pages/register/register.pages';
import { HomeComponent } from './pages/home/home.component';
import { ProfileComponent } from './pages/profile/profile.pages';
import { guestGuard } from './guards/guest.guards';

export const routes: Routes = [
  {
    path: 'login',
    component: LoginComponent,
    canActivate: [guestGuard]
  },
  {
    path: 'register',
    component: RegisterComponent,
    canActivate: [guestGuard]
  },
  {
    path: 'profile',
    component: ProfileComponent,
    canActivate: [authGuard]
  },
  { path: 'profile/:id', 
    component: ProfileComponent, 
    canActivate: [authGuard] },
  {
    path: 'home',
    component: HomeComponent,
    canActivate: [authGuard]
  },
  {
    path: '',
    redirectTo: 'login', pathMatch: 'full'
  },
];
