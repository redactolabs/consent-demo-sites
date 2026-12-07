import { Component, OnInit, inject, signal } from '@angular/core';
import { Router } from '@angular/router';

import { BackendService } from '../api/backend.service';
import { BackendError } from '../api/backend.types';
import { SessionService } from '../api/session.service';
import { ErrorPanelComponent } from '../error-panel.component';

@Component({
  selector: 'app-dashboard-page',
  imports: [ErrorPanelComponent],
  template: `
    @if (session.user(); as user) {
      <h1>Welcome, {{ user.name }}</h1>
      <dl class="details">
        <dt>Name</dt>
        <dd>{{ user.name }}</dd>
        <dt>Email</dt>
        <dd>{{ user.email }}</dd>
        <dt>User ID</dt>
        <dd><code>{{ user.id }}</code></dd>
      </dl>
    }
    @if (checking()) {
      <p class="muted" role="status">Checking your session…</p>
    }
    @if (error(); as error) {
      <app-error-panel [error]="error" />
    }
    <div class="actions">
      <button type="button" class="secondary" (click)="logout()">Log out</button>
    </div>
  `,
})
export class DashboardPage implements OnInit {
  private readonly backend = inject(BackendService);
  private readonly router = inject(Router);
  protected readonly session = inject(SessionService);

  protected readonly checking = signal(true);
  protected readonly error = signal<Error | null>(null);

  // Checks the session is still alive on the server (it forgets sessions when it
  // restarts). A 401 sends the user back to sign-in, inside BackendService.
  async ngOnInit(): Promise<void> {
    try {
      await this.backend.me();
    } catch (error) {
      if (error instanceof BackendError && error.status === 401) return;
      this.error.set(error instanceof Error ? error : new Error(String(error)));
    } finally {
      this.checking.set(false);
    }
  }

  async logout(): Promise<void> {
    await this.backend.logout();
    await this.router.navigate(['/']);
  }
}
