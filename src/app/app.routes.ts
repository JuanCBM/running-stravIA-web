import { Routes } from '@angular/router';
export const routes:Routes=[
  {path:'',title:'Inicio · Running StravIA',loadComponent:()=>import('./pages/home.page').then(m=>m.HomePage)},
  {path:'progreso',title:'Progreso · Running StravIA',loadComponent:()=>import('./pages/progress.page').then(m=>m.ProgressPage)},
  {path:'entrenos',title:'Entrenos · Running StravIA',loadComponent:()=>import('./pages/activities.page').then(m=>m.ActivitiesPage)},
  {path:'entrenos/:id',title:'Entrenamiento · Running StravIA',loadComponent:()=>import('./pages/detail.page').then(m=>m.DetailPage)},
  {path:'carreras',title:'Carreras y marcas · Running StravIA',loadComponent:()=>import('./pages/races.page').then(m=>m.RacesPage)},
  {path:'plan',title:'Plan · Running StravIA',loadComponent:()=>import('./pages/plan.page').then(m=>m.PlanPage)},
  {path:'**',redirectTo:''}
];
