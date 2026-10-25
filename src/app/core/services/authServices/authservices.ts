import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';

@Injectable({
  providedIn: 'root',
})
export class Authservices {

  private API_URL = 'http://localhost:9000/api/auth';
  constructor(private http: HttpClient) { }

  register(data: { name: string, email: string; password: string }) {
    return this.http.post(`${this.API_URL}/register`, data);
  }
  login(data: { email: string, password: string }) {
    return this.http.post(`${this.API_URL}/login`, data);
  }
  refreshToken(refreshToken: string) {
    return this.http.post(`${this.API_URL}/refresh`, { refreshToken });
  }
  logout(refreshToken: string) {
    return this.http.post(`${this.API_URL}/logout`, { refreshToken });
  }

  isLoggedIn(): boolean {
    if (typeof window !== 'undefined' && typeof localStorage !== 'undefined') {
      return !!localStorage.getItem('accessToken');
    }
    return false;
  }


  isAdmin(){
    //check role

  }
}
