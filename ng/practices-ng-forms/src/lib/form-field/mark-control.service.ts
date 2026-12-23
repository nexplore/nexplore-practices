import { Injectable, OnDestroy } from '@angular/core';
import { Observable, Subject } from 'rxjs';

@Injectable()
export class PuiMarkControlService implements OnDestroy {
    private _touchedSubject = new Subject<void>();

    public get touched$(): Observable<void> {
        return this._touchedSubject.asObservable();
    }

    public markAsTouched() {
        this._touchedSubject.next();
    }

    public ngOnDestroy() {
        this._touchedSubject.complete();
    }
}
