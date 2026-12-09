import { describe, expect, it } from '@jest/globals';
import { PageService } from './page.service';

describe('PageService', () => {
    it('computes the last page and the item range from the size and the total items', () => {
        const page = new PageService();
        expect(page.last()).toBe(1);

        page.setSize(10);
        page.setTotalItems(45);
        expect(page.last()).toBe(5);
        expect(page.firstItem()).toBe(0);
        expect(page.lastItem()).toBe(9);

        page.setCurrent(5);
        expect(page.firstItem()).toBe(40);
        expect(page.lastItem()).toBe(44);

        page.setLast(3);
        expect(page.last()).toBe(3);
    });

    it('navigates within the bounds of the pages', () => {
        const page = new PageService();
        page.setSize(10);
        page.setTotalItems(25);

        page.previous();
        expect(page.current()).toBe(1);

        page.next();
        page.next();
        page.next();
        expect(page.current()).toBe(3);
    });

    it('keeps the first item displayed when the size changes and clamps the current page to the last page', () => {
        const page = new PageService();
        page.setSize(10);
        page.setTotalItems(100);
        page.setCurrent(3); // first item 20

        page.setSize(5);
        expect(page.current()).toBe(5); // first item 20

        page.setTotalItems(12);
        expect(page.current()).toBe(3);

        page.resetPageSize();
        expect(page.size()).toBe(0);
        expect(page.current()).toBe(1);
    });

    it('reports no items displayed when the total is 0', () => {
        const page = new PageService();
        page.setSize(10);
        page.setTotalItems(0);
        expect(page.firstItem()).toBe(-1);
        expect(page.lastItem()).toBe(-1);
    });
});
