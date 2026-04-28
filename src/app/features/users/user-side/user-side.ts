import { Component } from '@angular/core';
import { Logout } from '../../auth/logout/logout';

@Component({
  selector: 'app-user-side',
  imports: [Logout],
  templateUrl: './user-side.html',
  styleUrl: './user-side.css',
})
export class UserSide {

}
