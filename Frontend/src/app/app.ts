import { Component } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { ConfirmationAdminComponent } from './shared/confirmation-admin.component';
import { NotificationsComponent } from './shared/notifications.component';

@Component({
  selector: 'app-root',
  imports: [RouterOutlet, NotificationsComponent, ConfirmationAdminComponent],
  template: `
    <router-outlet />
    <dc-notifications />
    <dc-confirmation-admin />
  `,
})
export class App {}
