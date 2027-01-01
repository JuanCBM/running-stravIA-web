import {Component,inject,signal} from '@angular/core';
import {RouterLink,RouterLinkActive,RouterOutlet} from '@angular/router';
import {DataService} from './domain/data.service';
import {IconComponent} from './ui/icon.component';
@Component({
  selector:'app-root',standalone:true,imports:[RouterLink,RouterLinkActive,RouterOutlet,IconComponent],
  template:`
  <a class="skip" href="#main-content" (click)="skip($event)">Saltar al contenido</a>
  <header class="top">
    <a routerLink="/" class="wordmark" aria-label="Running StravIA, inicio">running<b>stravIA</b></a>
    <nav class="nav" aria-label="Navegación principal">
      @for(item of links;track item.path){
        <a [routerLink]="item.path" routerLinkActive="active" [routerLinkActiveOptions]="{exact:item.path==='/'}" ariaCurrentWhenActive="page"><rs-icon [name]="item.icon"/><span>{{item.label}}</span></a>
      }
    </nav>
    <button type="button" class="theme" (click)="toggleTheme()" [attr.aria-label]="dark()?'Activar modo claro':'Activar modo oscuro'"><rs-icon [name]="dark()?'sun':'moon'"/></button>
  </header>
  <main id="main-content" tabindex="-1">
    @if(store.loading()){<section class="state" aria-live="polite"><div class="loader" aria-hidden="true"></div><h1>Cargando entrenamientos…</h1></section>}
    @else if(store.error()){<section class="state"><h1>No se han podido cargar los datos</h1><p>Comprueba la conexión y vuelve a intentarlo.</p><button class="button" (click)="store.load()">Reintentar</button></section>}
    @else {<router-outlet/>}
  </main>`
})
export class AppComponent {
  readonly store=inject(DataService);
  readonly links=[{path:'/',label:'Inicio',icon:'home'},{path:'/progreso',label:'Progreso',icon:'progress'},{path:'/marcas',label:'Marcas',icon:'trophy'},{path:'/carreras',label:'Carreras',icon:'flag'},{path:'/entrenos',label:'Entrenos',icon:'activity'}];
  readonly dark=signal(document.documentElement.dataset['theme']==='dark');
  toggleTheme(){const t=this.dark()?'light':'dark';this.dark.set(t==='dark');document.documentElement.dataset['theme']=t;
    document.querySelector('meta[name=theme-color]')?.setAttribute('content',t==='dark'?'#141417':'#ffffff');try{localStorage.setItem('rs-theme',t);}catch{}}
  constructor(){void this.store.load();}
  skip(event:Event){event.preventDefault();document.getElementById('main-content')?.focus();}
}
