import { Component, OnInit } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { jwtDecode } from 'jwt-decode';

@Component({
  selector: 'app-user-sidebar',
  standalone: true,
  imports: [RouterLink],
  templateUrl: './sidebar.html',
  styleUrl: './sidebar.css'
})

export class UserSidebar implements OnInit {
  userName: string = 'Khushi Jain';
  userRole: string = 'User';
  userInitial: string = 'K';

  constructor(private router: Router) {}

  ngOnInit(): void {
    if (typeof window !== 'undefined') {
      const token = localStorage.getItem('accessToken');
      if (token) {
        try {
          const decoded: any = jwtDecode(token);
          if (decoded.role) {
            this.userRole = decoded.role.charAt(0).toUpperCase() + decoded.role.slice(1);
          }
          if (decoded.name) {
            this.userName = decoded.name;
            this.userInitial = decoded.name.charAt(0).toUpperCase();
          }
        } catch (e) {}
      }
    }
  }

  logout(): void {
    if (typeof window !== 'undefined') {
      localStorage.removeItem('accessToken');
      localStorage.removeItem('refreshToken');
    }
    this.router.navigate(['/login']);
  }
}