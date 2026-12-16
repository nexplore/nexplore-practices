import { describe, expect, it } from '@jest/globals';
import * as path from 'node:path';

const { componentDirectory } = require('./component-directory.cjs');

describe('manifest component dependencies', () => {
    const root = path.resolve('src/lib');
    const directories = ['form', 'form-field', 'select', 'selection'];

    it('matches the complete directory even when a shorter name comes first', () => {
        expect(componentDirectory(root, path.join(root, 'form-field/form-field.service'), directories)).toBe(
            'form-field'
        );
        expect(componentDirectory(root, path.join(root, 'selection'), directories)).toBe('selection');
    });

    it('ignores sibling files and imports outside the component tree', () => {
        expect(componentDirectory(root, path.join(root, 'form.config'), directories)).toBeUndefined();
        expect(componentDirectory(root, path.join(root, '../form/index'), directories)).toBeUndefined();
    });
});
