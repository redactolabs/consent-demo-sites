import { Injectable, PLATFORM_ID, computed, inject, signal } from '@angular/core';
import { isPlatformBrowser } from '@angular/common';

import type { DemoUser } from './backend.types';

interface Session {
  token: string;
  user: DemoUser;
}

const STORAGE_KEY = 'demo-app.session';

/**
 * The signed-in user and the demo server's session token.
 *
 * Kept in sessionStorage so a page reload keeps you signed in, and closing the
 * tab signs you out. During server rendering there is no storage and no user.
 */
@Injectable({ providedIn: 'root' })
export class SessionService {
  private readonly storage = isPlatformBrowser(inject(PLATFORM_ID)) ? sessionStorage : null;
  private readonly session = signal<Session | null>(this.read());

  readonly user = computed(() => this.session()?.user ?? null);

  token(): string | null {
    return this.session()?.token ?? null;
  }

  start(token: string, user: DemoUser): void {
    const session: Session = { token, user };
    this.storage?.setItem(STORAGE_KEY, JSON.stringify(session));
    this.session.set(session);
  }

  clear(): void {
    this.storage?.removeItem(STORAGE_KEY);
    this.session.set(null);
  }

  private read(): Session | null {
    const raw = this.storage?.getItem(STORAGE_KEY);
    if (!raw) return null;
    try {
      const value: unknown = JSON.parse(raw);
      return isSession(value) ? value : null;
    } catch {
      return null;
    }
  }
}

function isSession(value: unknown): value is Session {
  if (typeof value !== 'object' || value === null) return false;
  if (!('token' in value) || typeof value.token !== 'string') return false;
  if (!('user' in value) || typeof value.user !== 'object' || value.user === null) return false;
  const user = value.user;
  return (
    'id' in user &&
    typeof user.id === 'string' &&
    'email' in user &&
    typeof user.email === 'string' &&
    'name' in user &&
    typeof user.name === 'string'
  );
}
