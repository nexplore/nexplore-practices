import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { tap } from 'rxjs';
import { PUI_FEEDBACK_HTTP } from './sources';

export const feedbackHttpInterceptor: HttpInterceptorFn = (request, next) => {
    const buffer = inject(PUI_FEEDBACK_HTTP, { optional: true });
    if (!buffer) return next(request);
    const start = performance.now();
    return next(request).pipe(
        tap({
            error: (response: HttpErrorResponse) => {
                const path = request.url.split(/[?#]/)[0].replace(/\/\/[^/]*@/, '//');
                buffer.push(`${request.method} ${path} ${response.status} ${Math.round(performance.now() - start)}ms`);
            },
        }),
    );
};
