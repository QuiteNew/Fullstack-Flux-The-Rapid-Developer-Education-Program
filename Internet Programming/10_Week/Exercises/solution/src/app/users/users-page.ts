import { Component, inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { toLoadState } from '../shared/load-state';
import { UserApi } from './user-api';

// Exercise 4: an observable from a service, shown through a signal.
// toSignal subscribes at once (it needs an injection context, so it sits in a field initializer)
// and unsubscribes when the component is destroyed. No subscribe(), no ngOnDestroy.
@Component({
  selector: 'uacs-users-page',
  templateUrl: './users-page.html',
})
export class UsersPage {
  private readonly api = inject(UserApi);

  // startWith gives the stream a value at once, so requireSync is safe and the signal is never
  // undefined: loading → loaded | error.
  protected readonly users = toSignal(this.api.getUsers(), { requireSync: true });
}
