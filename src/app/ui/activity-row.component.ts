import {Component,input} from '@angular/core';
import {RouterLink} from '@angular/router';
import {Activity,SPORTS} from '../domain/model';
import {recordedPace} from '../domain/metrics';
import * as f from '../domain/format';
import {IconComponent} from './icon.component';
@Component({
  selector:'rs-activity-row',standalone:true,imports:[RouterLink,IconComponent],
  template:`
  <a [class]="'activity-row t-'+activity().type" [routerLink]="['/entrenos',activity().id]" queryParamsHandling="preserve">
    <time class="activity-date" [attr.datetime]="activity().date"><strong>{{activity().date.slice(-2)}}</strong><span>{{f.shortDate(activity().date).split(' ').slice(1).join(' ')}}</span><span>{{activity().date.slice(0,4)}}</span></time>
    <div class="activity-name"><strong>{{activity().name}}</strong><span>{{sports[activity().type]}} @if(activity().race){<b class="race-tag">Carrera oficial</b>}</span></div>
    <div class="activity-measure">@if(activity().distanceKm!==null){<strong>{{f.number(activity().distanceKm)}}<small> km</small></strong><span>{{activity().type==='running'&&recordedPace(activity())!==null?f.pace(recordedPace(activity()))+' /km':f.duration(activity().durationSec)}}</span>}@else{<strong>{{f.duration(activity().durationSec)}}</strong>}</div>
    <rs-icon name="right"/>
  </a>`
})
export class ActivityRowComponent{readonly activity=input.required<Activity>();readonly f=f;readonly sports=SPORTS;readonly recordedPace=recordedPace;}
