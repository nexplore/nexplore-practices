/**
 * Safely accesses a property from an object that may be null or undefined.
 *
 * @param value The object from which to retrieve the property.
 * @param key The property key to access.
 * @returns The value of the property, or undefined if the object is null or undefined.
 */
// eslint-disable-next-line @typescript-eslint/no-explicit-any -- public API: parameter type of an exported function, see #161
export function tryGetUntyped<T>(value: any, key: string): T | undefined {
    return value?.[key] as T;
}
