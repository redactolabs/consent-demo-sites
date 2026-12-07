import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';

@Component({
  selector: 'app-home-page',
  imports: [RouterLink],
  template: `
    <h1>Sign up, see your account, log out.</h1>
    <p class="lead">This sample app stands in for a Redacto customer's product.</p>
    <a class="button" routerLink="/signup">Sign up</a>
    <p class="muted">Sign up with any name and email: there is no password.</p>
  `,
})
export class HomePage {}
