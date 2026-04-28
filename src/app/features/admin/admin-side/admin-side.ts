import { Component } from '@angular/core';
import { Sidebar } from "../sidebar/sidebar";
import { RouterOutlet } from '@angular/router';

@Component({
  selector: 'app-admin-side',
  imports: [ Sidebar,RouterOutlet],
  templateUrl: './admin-side.html',
  styleUrl: './admin-side.css',
})
export class AdminSide {
  

 
}

