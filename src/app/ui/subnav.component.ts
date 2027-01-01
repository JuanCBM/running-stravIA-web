import {Component} from '@angular/core';
import {RouterLink,RouterLinkActive} from '@angular/router';
@Component({selector:'rs-subnav',standalone:true,imports:[RouterLink,RouterLinkActive],template:`
<nav class="tabs" aria-label="Vistas de entrenos">
  <a routerLink="/entrenos" routerLinkActive="active" [routerLinkActiveOptions]="{paths:'exact',queryParams:'ignored',fragment:'ignored',matrixParams:'ignored'}" ariaCurrentWhenActive="page">Lista</a>
  <a routerLink="/entrenos/calendario" routerLinkActive="active" ariaCurrentWhenActive="page">Calendario</a>
  <a routerLink="/entrenos/plan" routerLinkActive="active" ariaCurrentWhenActive="page">Plan</a>
</nav>`})
export class SubnavComponent{}
