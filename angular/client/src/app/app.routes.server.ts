import { RenderMode, ServerRoute } from '@angular/ssr';

// The public pages are prerendered at build time. Pages behind sign-in render
// in the browser only: the session lives in the browser's sessionStorage.
export const serverRoutes: ServerRoute[] = [
  { path: '', renderMode: RenderMode.Prerender },
  { path: 'signup', renderMode: RenderMode.Prerender },
  { path: '**', renderMode: RenderMode.Client },
];
