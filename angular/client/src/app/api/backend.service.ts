import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpErrorResponse, HttpHeaders } from '@angular/common/http';
import { Router } from '@angular/router';
import { firstValueFrom } from 'rxjs';

import { environment } from '../../environments/environment';
import { BackendError, type DemoUser, type ErrorBody, type LoginResponse } from './backend.types';
import { SessionService } from './session.service';

/** Every call the app makes to its own backend. */
@Injectable({ providedIn: 'root' })
export class BackendService {
  private readonly http = inject(HttpClient);
  private readonly session = inject(SessionService);
  private readonly router = inject(Router);

  /** The demo login: no password. Keeps the session token for the calls below. */
  async login(email: string, name: string): Promise<DemoUser> {
    const body = { email, name };
    const result = await this.send<LoginResponse>('POST', '/api/auth/login', body);
    this.session.start(result.session_token, result.user);
    return result.user;
  }

  async me(): Promise<DemoUser> {
    const result = await this.sendSigned<{ user: DemoUser }>('GET', '/api/me');
    return result.user;
  }

  /** Signs out here even if the server call fails: the session is ours to drop. */
  async logout(): Promise<void> {
    const token = this.session.token();
    this.session.clear();
    if (!token) return;
    try {
      await this.send<void>('POST', '/api/auth/logout', undefined, token);
    } catch {
      // The server may already have forgotten the session (e.g. it restarted).
    }
  }

  /** A call that needs the session. A 401 means it is gone: back to sign-in. */
  private async sendSigned<T>(method: 'GET' | 'POST', path: string, body?: object): Promise<T> {
    try {
      return await this.send<T>(method, path, body, this.session.token() ?? '');
    } catch (error) {
      if (error instanceof BackendError && error.status === 401) {
        this.session.clear();
        void this.router.navigate(['/signup'], { queryParams: { reason: 'session-ended' } });
      }
      throw error;
    }
  }

  private async send<T>(
    method: 'GET' | 'POST',
    path: string,
    body?: object,
    sessionToken?: string,
  ): Promise<T> {
    const headers =
      sessionToken === undefined
        ? new HttpHeaders()
        : new HttpHeaders({ Authorization: `Bearer ${sessionToken}` });
    try {
      return await firstValueFrom(
        this.http.request<T>(method, `${environment.backendUrl}${path}`, { body, headers }),
      );
    } catch (error) {
      throw toBackendError(error);
    }
  }
}

function toBackendError(error: unknown): BackendError {
  if (!(error instanceof HttpErrorResponse)) {
    return new BackendError(error instanceof Error ? error.message : String(error), 0);
  }
  if (error.status === 0) {
    return new BackendError(
      `Can't reach the demo server at ${environment.backendUrl}. Is it running?`,
      0,
    );
  }
  const body: unknown = error.error;
  if (isErrorBody(body)) {
    return new BackendError(body.error, error.status);
  }
  return new BackendError(`The demo server answered ${error.status}.`, error.status);
}

function isErrorBody(value: unknown): value is ErrorBody {
  return (
    typeof value === 'object' &&
    value !== null &&
    'error' in value &&
    typeof value.error === 'string'
  );
}
