function mergeRecursive(obj: Record<string, unknown>, newObj: object, visited: unknown[] = []): void {
    if (!obj || !newObj) {
        return;
    }

    if (visited.includes(newObj)) {
        return;
    }

    visited.push(newObj);
    Object.entries(newObj).forEach(([key, value]: [string, unknown]) => {
        if (typeof value === 'object' && value !== null) {
            if (!obj[key]) {
                obj[key] = value;
            } else {
                mergeRecursive(obj[key] as Record<string, unknown>, value, visited);
            }
        } else if (value !== undefined) {
            obj[key] = value;
        }
    });
}

type DeepPartial<T> =
    // eslint-disable-next-line @typescript-eslint/no-explicit-any -- public API: part of the signature of deepMerge; an interface is not assignable to Record<string, unknown>, see #161
    T extends Record<string, any>
        ? {
              [P in keyof T]?: DeepPartial<T[P]>;
          }
        : T;

// eslint-disable-next-line @typescript-eslint/no-explicit-any -- public API: an interface is not assignable to Record<string, unknown>, see #161
export function deepMerge<T extends Record<string, any>>(options?: T, newOptions?: DeepPartial<T>): T {
    const merged: Record<string, unknown> = {
        ...options,
    };

    if (newOptions) {
        mergeRecursive(merged, newOptions);
    }

    return merged as T;
}
