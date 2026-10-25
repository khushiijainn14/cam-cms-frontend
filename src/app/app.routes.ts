import { Routes } from '@angular/router';
import { LandingPage } from './features/auth/landing-page/landing-page';
import { Login } from './features/auth/login/login';
import { Register } from './features/auth/register/register';
import { AdminSide } from './features/admin/admin-side/admin-side';
import { CreateTemplate } from './features/admin/create-template/create-template';
import { Templategallery } from './features/admin/templategallery/templategallery';
import { UsersDetail } from './features/admin/users-detail/users-detail';
import { UserSide } from './features/users/user-side/user-side';

export const routes: Routes = [
  { path: '', component: LandingPage },
  { path: 'login', component: Login },
  { path: 'register', component: Register },
  { 
    path: 'adminSide', 
    component: AdminSide,
    children: [
      { path: 'createTemplate', component: CreateTemplate },
      { path: 'templateGallery', component: Templategallery },
      { path: 'usersDetail', component: UsersDetail },
      { path: '', redirectTo: 'templateGallery', pathMatch: 'full' }
    ]
  },
  { 
    path: 'userSide', 
    component: UserSide
  },
  {
    path: 'template/:id',
    loadComponent: () => import('./features/users/template-preview/template-preview').then(m => m.TemplatePreview)
  },
  {
    path: 'builder/:id',
    loadComponent: () => import('./features/users/user-builder/user-builder').then(m => m.UserBuilder)
  },

  { path: '**', redirectTo: '' }
];

