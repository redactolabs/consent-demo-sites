import { Component, inject, input, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';

import { BackendService } from '../api/backend.service';
import { ErrorPanelComponent } from '../error-panel.component';

@Component({
  selector: 'app-signup-page',
  imports: [FormsModule, ErrorPanelComponent],
  template: `
    <h1>Create your account</h1>
    @if (reason() === 'session-ended') {
      <p class="panel" role="status">Your session ended. Sign in again to continue.</p>
    }
    <form (ngSubmit)="submit()">
      <label for="name">Name</label>
      <input id="name" name="name" autocomplete="name" [(ngModel)]="name" />
      <label for="email">Email</label>
      <input
        id="email"
        name="email"
        type="email"
        autocomplete="email"
        placeholder="you@example.com"
        required
        [(ngModel)]="email"
      />
      <button type="submit" [disabled]="busy()">{{ busy() ? 'Signing up…' : 'Sign up' }}</button>
    </form>
    @if (error(); as error) {
      <app-error-panel [error]="error" />
    }
  `,
})
export class SignupPage {
  private readonly backend = inject(BackendService);
  private readonly router = inject(Router);

  /** From the URL (?reason=session-ended) when a 401 sent the user here. */
  readonly reason = input<string>();

  protected name = '';
  protected email = '';
  protected readonly busy = signal(false);
  protected readonly error = signal<Error | null>(null);

  async submit(): Promise<void> {
    const email = this.email.trim();
    if (!email) {
      this.error.set(new Error('Enter your email address.'));
      return;
    }
    this.busy.set(true);
    this.error.set(null);
    try {
      await this.backend.login(email, this.name.trim());
      await this.router.navigate(['/dashboard']);
    } catch (error) {
      this.error.set(error instanceof Error ? error : new Error(String(error)));
    } finally {
      this.busy.set(false);
    }
  }
}
