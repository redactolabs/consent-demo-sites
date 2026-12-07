import { Component, computed, input } from '@angular/core';

import { BackendError } from './api/backend.types';

/** Shows a failure and, when the server answered, its HTTP status. Buttons go in as content. */
@Component({
  selector: 'app-error-panel',
  template: `
    <div class="panel panel-error" role="alert">
      <p class="panel-title">{{ error().message }}</p>
      @if (status()) {
        <p>HTTP {{ status() }}</p>
      }
      <ng-content />
    </div>
  `,
})
export class ErrorPanelComponent {
  readonly error = input.required<Error>();

  protected readonly status = computed(() => {
    const error = this.error();
    return error instanceof BackendError ? error.status : 0;
  });
}
