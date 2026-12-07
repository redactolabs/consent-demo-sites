import { inject } from '@angular/core';
import { CanActivateFn, Router, Routes } from '@angular/router';

import { SessionService } from './api/session.service';
import { DashboardPage } from './pages/dashboard.page';
import { HomePage } from './pages/home.page';
import { SignupPage } from './pages/signup.page';

const signedIn: CanActivateFn = () =>
  inject(SessionService).user() !== null || inject(Router).createUrlTree(['/signup']);

export const routes: Routes = [
  { path: '', component: HomePage, title: 'Demo App' },
  { path: 'signup', component: SignupPage, title: 'Sign up · Demo App' },
  {
    path: 'dashboard',
    component: DashboardPage,
    canActivate: [signedIn],
    title: 'Dashboard · Demo App',
  },
  { path: '**', redirectTo: '' },
];
