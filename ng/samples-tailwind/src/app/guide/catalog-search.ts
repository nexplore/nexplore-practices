import { componentInventory, searchAliases, variants } from './component-index';
import { catalog, FeatureName, matchesFeature } from './features';
import { guidance } from './guidance';

export type GuideFeature = (typeof catalog)[number];

const compact = (value: string) => value.toLowerCase().replace(/[^a-z0-9]/g, '');
const words = (value: string) =>
    value
        .replace(/([a-z0-9])([A-Z])/g, '$1 $2')
        .toLowerCase()
        .match(/[a-z0-9]+/g) ?? [];
const normalize = (value: string) => words(value).join(' ');
const variantOf = new Map<string, FeatureName>(Object.entries(variants));
export const guideByName = new Map<string, GuideFeature>(catalog.map((feature) => [feature.name, feature]));
export const guideByRoute = new Map(catalog.map((feature) => [feature.route, feature]));

// Additional search vocabulary never authorizes a bookmark or navigation.
const topics: Partial<Record<FeatureName, string[]>> = {
    Combobox: [
        'searchable dropdown',
        'search dropdown',
        'searchable select',
        'autocomplete',
        'typeahead',
        'search a list',
    ],
    'Multiselect combobox': ['select multiple items', 'multiple selection', 'multi select'],
    'Date input': ['date picker', 'select date', 'choose date'],
    'Native table': ['table', 'data table', 'data grid', 'list of data', 'columns'],
    'Text input': ['text field'],
    'Skip link': ['accessibility', 'keyboard navigation'],
    'Choosing a control': ['choose a control', 'selection guide'],
    'Agent chat': ['chat api', 'chat tools', 'chat model', 'chat controller', 'chat sidebar', 'chatbot'],
    'MCP app': ['mcp tools', 'mcp server', 'mcp bridge'],
};

const entries = catalog.map((feature) => {
    const { name, group, family, description, parts } = feature;
    const component = variantOf.get(name) ?? name;
    const symbols = componentInventory.filter((item) => item.name === component).map((item) => item.key);
    const aliases = [name, feature.route.slice(1), ...(searchAliases.get(name) ?? [])];
    if (name.endsWith('s')) aliases.push(name.replace(/(x|ch|sh)es$|s$/, '$1'));
    const terms = [...aliases, ...(parts ?? [])].map(normalize);
    return {
        feature,
        symbols,
        terms,
        keys: new Set(aliases.map(compact)),
        categories: [group, family].filter((item): item is string => !!item).map(compact),
        description: normalize(description + ' ' + guidance[name].use),
    };
});

/** Only complete, unambiguous guide names, public symbols and known routes can cause navigation. */
export function exactFeature(query: string): GuideFeature | undefined {
    const term = query.trim();
    const named = guideByName.get(term);
    if (named) return named;
    const route = guideByRoute.get(term);
    if (route) return route;
    if (!/^[\w .-]+$/.test(term)) return;
    const key = compact(term);
    const items = entries.filter(({ keys }) => keys.has(key));
    return items.length === 1 ? items[0].feature : undefined;
}

export function symbolsFor(feature: GuideFeature) {
    return entries.find((entry) => entry.feature === feature)?.symbols ?? [];
}

function section(term: string) {
    const key = compact(term);
    return entries.filter(({ categories }) => categories.includes(key)).map(({ feature }) => feature);
}

function splitNames(text: string) {
    const comparison = text
        .trim()
        .replace(/^compare\s+/i, '')
        .split(/\s+v(?:s\.?|ersus)\s+/i);
    if (comparison.length > 1) return comparison;
    return text
        .trim()
        .split(/\s*(?:,|\b(?:and|or)\b)\s*/i)
        .filter(Boolean);
}

/** A save request is exact or explicitly names a collection. Never turn a fuzzy hit into a write. */
export function bookmarkTargets(query: string): GuideFeature[] {
    const item = exactFeature(query);
    if (item) return [item];
    const collection = section(query);
    if (collection.length) return collection;
    const results = new Set<GuideFeature>();
    for (const part of splitNames(query)) {
        const feature = exactFeature(part);
        if (!feature) return [];
        results.add(feature);
    }
    return [...results];
}

const filler = new Set(
    'a an and are as at can choose compare component components could do does example examples find for from how i in is it library list me of on or please practices show should the to ui use using vs what when where which with you'.split(
        ' '
    )
);

/** Resolve API follow-ups using a known guide entry. Never infer an action target this way. */
export function guideQuery(query: string, subject?: GuideFeature) {
    if (!subject || exactFeature(query)) return query;
    if (/^(?:(?:current|this|active) )?page$/i.test(query.trim())) return subject.name;
    const wordsOfInterest = words(query).filter(
        (word) =>
            !filler.has(word) &&
            !['this', 'these', 'its', 'that', 'have', 'has', 'here', 'current', 'page'].includes(word)
    );
    const section = wordsOfInterest.join(' ');
    if (
        !/^(?:(?:angular |public )?api|inputs?|outputs?|bindings?|slots?|selector|import|example code|code|template|styles?|variants?|(?:css )?tokens?|css|alternatives?)$/.test(
            section
        )
    )
        return query;
    return subject.name + ' ' + section;
}

/** Allow a single insertion, deletion, swap or substitution for a read-only name search. */
function nearName(query: string, name: string) {
    if (Math.abs(query.length - name.length) > 1 || Math.min(query.length, name.length) < 5) return false;
    let i = 0;
    while (i < query.length && query[i] === name[i]) i++;
    if (query.length !== name.length)
        return query.length > name.length ? query.slice(i + 1) === name.slice(i) : query.slice(i) === name.slice(i + 1);
    return (
        query.slice(i + 1) === name.slice(i + 1) ||
        (query[i] === name[i + 1] && query[i + 1] === name[i] && query.slice(i + 2) === name.slice(i + 2))
    );
}

function ranked(query: string) {
    const exact = exactFeature(query);
    if (exact) return [exact];
    const collection = section(query);
    if (collection.length) return collection;
    const tokens = words(query).filter((word) => !filler.has(word));
    if (!tokens.length) return [];
    const phrase = tokens.join(' ');
    const compactPhrase = compact(phrase);
    const score = (entry: (typeof entries)[number]) => {
        const { feature, terms, keys, description } = entry;
        if (keys.has(compactPhrase)) return 120;
        if (topics[feature.name]?.some((alias) => (' ' + phrase + ' ').includes(' ' + alias + ' '))) return 115;
        if (terms.some((term) => term.length >= 3 && (' ' + phrase + ' ').includes(' ' + term + ' ')))
            return 80 + Math.min(30, feature.name.length);
        if (terms.some((term) => (' ' + term + ' ').includes(' ' + phrase + ' '))) return 75;
        if (matchesFeature(feature, phrase)) return 70;
        if (terms.some((term) => term.includes(phrase))) return 60;
        if (tokens.length < 2) return 0;
        const hits = tokens.map((word) =>
            terms.some((term) => term.split(' ').includes(word)) ? 8 : description.split(' ').includes(word) ? 1 : 0
        );
        return hits.filter((n) => n > 0).length >= 2 && hits.includes(8)
            ? hits.reduce<number>((sum, n) => sum + n, 0)
            : 0;
    };
    const matches = entries
        .map((entry) => ({ feature: entry.feature, score: score(entry) }))
        .filter((item) => item.score > 0)
        .sort((a, b) => b.score - a.score);
    const highest = matches[0]?.score ?? 0;
    if (!highest)
        return entries
            .filter((entry) => [...entry.keys].some((key) => nearName(compactPhrase, key)))
            .map((entry) => entry.feature);
    return matches
        .filter((item) => item.score >= (highest >= 115 ? highest : Math.min(80, highest * 0.65)))
        .map((item) => item.feature);
}

/** Package setup and general orientation are different from a particular component's API. */
export function libraryQuestion(query: string) {
    const text = normalize(query);
    const install = text.match(/^(?:how (?:do i|can i|to) )?(?:install|set up|add) (?:a |the )?(.+?)(?: component)?$/);
    if (install && exactFeature(install[1])) return false;
    if (
        /\b(?:ng add|add component|install\w*|set up|setup|getting started|get started|requirements?|peer dependencies|(?:angular|tailwind(?: css)?) versions?|version of (?:angular|tailwind))\b/.test(
            text
        )
    )
        return true;
    return /^(?:(?:what is|what s|in|about|show me|explain|explore|list|all|the|this|which|what|available|how many) )*(?:nexplore )?(?:practices ui(?: tailwind)?|component library|library|components|guide|app)(?: (?:are available|are there|overview|examples|components|library))?$/.test(
        text
    );
}

/** Match names, selectors, exported types, collections and short questions in the order asked. */
export function searchGuide(query: string) {
    const term = query.trim();
    if (!term || libraryQuestion(term)) return [];
    const exact = exactFeature(term);
    if (exact) return [exact];
    const collection = section(term);
    if (collection.length) return collection;
    return [...new Set(splitNames(term).flatMap(ranked))];
}
