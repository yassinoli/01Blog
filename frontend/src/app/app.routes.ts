import { Routes } from '@angular/router';
import { adminGuard } from './guards/admin.guard';
import { authGuard } from './guards/auth.guard';
import { guestGuard } from './guards/guest.guards';

export const routes: Routes = [
  {
    path: 'login',
    title: 'Login — 01Blog',
    loadComponent: () => import('./pages/login/login.pages').then((m) => m.LoginComponent),
    canActivate: [guestGuard],
  },
  {
    path: 'register',
    title: 'Register — 01Blog',
    loadComponent: () => import('./pages/register/register.pages').then((m) => m.RegisterComponent),
    canActivate: [guestGuard],
  },
  {
    path: 'profile',
    title: 'My Block — 01Blog',
    loadComponent: () => import('./pages/profile/profile.pages').then((m) => m.ProfileComponent),
    canActivate: [authGuard],
  },
  {
    path: 'profile/:id',
    title: 'Student Block — 01Blog',
    loadComponent: () => import('./pages/profile/profile.pages').then((m) => m.ProfileComponent),
    canActivate: [authGuard],
  },
  {
    path: 'home',
    title: 'Feed — 01Blog',
    loadComponent: () => import('./pages/home/home.component').then((m) => m.HomeComponent),
    canActivate: [authGuard],
  },
  {
    path: 'admin',
    title: 'Admin Dashboard — 01Blog',
    loadComponent: () => import('./pages/admin/admin.pages').then((m) => m.AdminComponent),
    canActivate: [adminGuard],
  },
  {
    path: '',
    redirectTo: 'home',
    pathMatch: 'full',
  },
  {
    path: '**',
    redirectTo: 'home',
  },
];
