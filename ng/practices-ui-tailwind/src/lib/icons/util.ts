import { IconDirection, IconDirectionInput } from './icon.interface';

export type IconRotation = '0' | '90' | '180' | '-90';

/** Reads item at index of array, however in a circular manner: `circularAccess(['a','b','c'], 3)` returns 'a' */
function circularAccess<T>(arr: Array<T>, i: number) {
    return arr[((i % arr.length) + arr.length) % arr.length];
}

export function resolveIconRotation(
    dir: IconDirectionInput | null | undefined,
    defaultDir: IconDirectionInput,
): IconRotation | null {
    if (!defaultDir || !dir) {
        return null;
    }

    const order = [IconDirection.RIGHT, IconDirection.DOWN, IconDirection.LEFT, IconDirection.UP];
    const start = order.indexOf(defaultDir as IconDirection);
    if (dir === circularAccess(order, start)) return '0';
    if (dir === circularAccess(order, start + 1)) return '90';
    if (dir === circularAccess(order, start + 2)) return '180';
    if (dir === circularAccess(order, start + 3)) return '-90';
    return null;
}
