import { ApplicationConfig, provideExperimentalZonelessChangeDetection } from '@angular/core';
import { provideRouter, withHashLocation, withInMemoryScrolling, withComponentInputBinding } from '@angular/router';
import { routes } from './app.routes';
export const appConfig:ApplicationConfig={providers:[
  provideExperimentalZonelessChangeDetection(),
  provideRouter(routes,withHashLocation(),withComponentInputBinding(),withInMemoryScrolling({scrollPositionRestoration:'top',anchorScrolling:'enabled'}))
]};
