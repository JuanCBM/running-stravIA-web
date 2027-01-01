import { Routes } from '@angular/router';
const title=(t:string)=>t+' · Running StravIA';
export const routes:Routes=[
  {path:'',title:title('Inicio'),loadComponent:()=>import('./pages/home.page').then(m=>m.HomePage)},
  {path:'resumen',title:title('Tu año'),loadComponent:()=>import('./pages/summary.page').then(m=>m.SummaryPage)},
  {path:'progreso',title:title('Progreso'),loadComponent:()=>import('./pages/progress.page').then(m=>m.ProgressPage)},
  {path:'marcas',title:title('Marcas'),loadComponent:()=>import('./pages/records.page').then(m=>m.RecordsPage)},
  {path:'carreras',title:title('Carreras'),loadComponent:()=>import('./pages/races.page').then(m=>m.RacesPage)},
  {path:'carreras/:slug',title:title('Carrera'),loadComponent:()=>import('./pages/race.page').then(m=>m.RacePage)},
  {path:'entrenos',title:title('Entrenos'),loadComponent:()=>import('./pages/activities.page').then(m=>m.ActivitiesPage)},
  {path:'entrenos/calendario',title:title('Calendario'),loadComponent:()=>import('./pages/calendar.page').then(m=>m.CalendarPage)},
  {path:'entrenos/plan',redirectTo:'entrenos'},
  {path:'entrenos/:id',title:title('Entreno'),loadComponent:()=>import('./pages/detail.page').then(m=>m.DetailPage)},
  {path:'plan',redirectTo:'entrenos'},
  {path:'**',redirectTo:''}
];
