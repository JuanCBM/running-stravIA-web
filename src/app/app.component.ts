import {Component,computed,effect,inject,signal} from '@angular/core';
import {RouterLink,RouterLinkActive,RouterOutlet} from '@angular/router';
import {DataService} from './domain/data.service';
import {IconComponent} from './ui/icon.component';
@Component({
  selector:'app-root',standalone:true,imports:[RouterLink,RouterLinkActive,RouterOutlet,IconComponent],
  template:`
  <a class="skip" href="#main-content" (click)="skip($event)">Saltar al contenido</a>
  <div class="shell">
    <aside class="sidebar">
      <a routerLink="/" class="wordmark" aria-label="Running StravIA, inicio"><span class="brand-mark" aria-hidden="true">///</span><span>RUNNING<span class="brand-accent">STRAVIA</span></span></a>
      <nav class="nav" aria-label="Navegación principal">
        @for(item of links;track item.path){
          <a [routerLink]="item.path" routerLinkActive="active" [routerLinkActiveOptions]="{exact:item.path==='/'}" ariaCurrentWhenActive="page">
            <rs-icon [name]="item.icon"/><span>{{item.label}}</span>
          </a>
        }
      </nav>
      <button class="theme-button" (click)="toggleTheme()" [attr.aria-label]="dark()?'Cambiar a modo claro':'Cambiar a modo oscuro'"><rs-icon [name]="dark()?'sun':'moon'"/><span>{{dark()?'Modo claro':'Modo oscuro'}}</span></button>
      <div class="sidebar-foot">Cuaderno de rendimiento<br><span>Datos deportivos seleccionados.</span></div>
    </aside>
    <div class="main-shell">
      <header class="mobile-header">
        <a routerLink="/" class="wordmark" aria-label="Running StravIA, inicio"><span class="brand-mark" aria-hidden="true">///</span><span>RUNNING<span class="brand-accent">STRAVIA</span></span></a>
        <button class="icon-button" (click)="toggleTheme()" [attr.aria-label]="dark()?'Cambiar a modo claro':'Cambiar a modo oscuro'"><rs-icon [name]="dark()?'sun':'moon'"/></button>
      </header>
      <main id="main-content" tabindex="-1">
        @if(store.loading()){<section class="state" aria-live="polite"><div class="loader" aria-hidden="true"></div><h1>Cargando entrenamientos…</h1></section>}
        @else if(store.error()){<section class="state"><h1>No se han podido cargar los datos</h1><p>El histórico no está disponible en este momento.</p><button class="button" (click)="store.load()">Reintentar</button></section>}
        @else {<router-outlet/>}
      </main>
      <footer class="content-footer">Running StravIA <span>·</span> Semanas de lunes a domingo · Europe/Madrid</footer>
    </div>
    <nav class="mobile-nav" aria-label="Navegación móvil">
      @for(item of links;track item.path){
        <a [routerLink]="item.path" routerLinkActive="active" [routerLinkActiveOptions]="{exact:item.path==='/'}" ariaCurrentWhenActive="page">
          <rs-icon [name]="item.icon"/><span>{{item.label}}</span>
        </a>
      }
    </nav>
  </div>`
})
export class AppComponent {
  readonly store=inject(DataService);
  readonly links=[{path:'/',label:'Inicio',icon:'home'},{path:'/progreso',label:'Progreso',icon:'progress'},{path:'/entrenos',label:'Entrenos',icon:'activity'},{path:'/carreras',label:'Carreras',icon:'trophy'},{path:'/plan',label:'Plan',icon:'plan'}];
  private readonly media=window.matchMedia('(prefers-color-scheme: dark)');
  private readonly pref=signal<'light'|'dark'|'system'>('system');
  private readonly systemDark=signal(this.media.matches);
  readonly dark=computed(()=>this.pref()==='system'?this.systemDark():this.pref()==='dark');
  constructor(){
    try{const t=localStorage.getItem('rs-theme');if(t==='light'||t==='dark')this.pref.set(t);}catch{}
    this.media.addEventListener('change',e=>this.systemDark.set(e.matches));
    effect(()=>{document.documentElement.dataset['theme']=this.dark()?'dark':'light';});
    void this.store.load();
  }
  toggleTheme(){const next=this.dark()?'light':'dark';this.pref.set(next);try{localStorage.setItem('rs-theme',next);}catch{}}
  skip(event:Event){event.preventDefault();document.getElementById('main-content')?.focus();}
}
