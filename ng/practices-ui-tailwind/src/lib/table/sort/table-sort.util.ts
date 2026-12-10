import { OrderDirection } from '@nexplore/practices-ui';
import { TranslateService } from '@ngx-translate/core';
import { IconDirection } from '../../icons/icon.interface';
import { TableColumnItem } from '../table-view-source';

export function firstCharToUpper(str: string): string {
    return str.slice(0, 1).toUpperCase() + str.slice(1);
}

export function combineTranslationPrefixAndKey(
    prefix: string | null | undefined,
    key: string | null | undefined,
): string | null {
    if (prefix && key) {
        return prefix + firstCharToUpper(key);
    }
    return null;
}

export function sortDirToIconDir(sortDir: OrderDirection | null | undefined): IconDirection | null {
    switch (sortDir) {
        case OrderDirection.Asc:
            return IconDirection.UP;
        case OrderDirection.Desc:
            return IconDirection.DOWN;
        default:
            return null;
    }
}

export function sortDirToAriaSort(sortDir: OrderDirection | null | undefined): 'ascending' | 'descending' | null {
    switch (sortDir) {
        case OrderDirection.Asc:
            return 'ascending';
        case OrderDirection.Desc:
            return 'descending';
        default:
            return null;
    }
}

export function sortDirToLabelKey(sortDir: OrderDirection | null | undefined): string | null {
    switch (sortDir) {
        case OrderDirection.Asc:
            return 'Practices.Labels_Table_Ascending';
        case OrderDirection.Desc:
            return 'Practices.Labels_Table_Descending';
        default:
            return null;
    }
}

export function translateTableColumnLabel(
    column: TableColumnItem<any>,
    translate: TranslateService,
    prefix?: string | null,
): string | undefined {
    if (column.columnLabel) {
        return column.columnLabel;
    }

    if (column.columnLabelKey) {
        return translate.instant(column.columnLabelKey, column.columnLabelKeyParams);
    }

    const fieldName = column.fieldName as string | undefined;
    const key = combineTranslationPrefixAndKey(prefix, fieldName);
    return key ? translate.instant(key) : fieldName;
}
