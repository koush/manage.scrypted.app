// Generates the tree shaken FontAwesome SVG icon modules in src/plugins/font-awesome.
// Run scripts/fa-used.sh, which writes the fa-*-used.txt lists and then invokes this.

const fs = require('fs');
const path = require('path');

const root = path.resolve(__dirname, '..');
const readList = (file) => {
    const p = path.resolve(__dirname, file);
    if (!fs.existsSync(p))
        return [];
    return fs.readFileSync(p, 'utf8').split('\n').map(l => l.trim()).filter(Boolean);
};

const unique = (list) => [...new Set(list)].filter(Boolean).sort();
const camel = (name) => name.replace(/-(\w)/g, (_, c) => c.toUpperCase()).replace(/-/g, '');

const proLightPkg = '@fortawesome/pro-light-svg-icons';
const proSolidPkg = '@fortawesome/pro-solid-svg-icons';
const proRegularPkg = '@fortawesome/pro-regular-svg-icons';
const freeSolidPkg = '@fortawesome/free-solid-svg-icons';
const freeRegularPkg = '@fortawesome/free-regular-svg-icons';
const brandsPkg = '@fortawesome/free-brands-svg-icons';

// FontAwesome renames icons between major versions and keeps the old names as
// aliases inside the definition (icon[2]). Resolve a requested name to the
// actual named export so the generated imports typecheck.
const packages = {};
const loadPackage = (pkg) => {
    if (packages[pkg])
        return packages[pkg];
    const exports = require(path.resolve(root, 'node_modules', pkg));
    const aliases = new Map();
    for (const [key, definition] of Object.entries(exports)) {
        if (!definition || !Array.isArray(definition.icon))
            continue;
        for (const alias of definition.icon[2] || [])
            if (!aliases.has(alias))
                aliases.set(alias, key);
    }
    return packages[pkg] = { exports, aliases };
};
const resolve = (pkg, name) => {
    const { exports, aliases } = loadPackage(pkg);
    const direct = camel(name);
    if (direct in exports)
        return direct;
    return aliases.get(name.replace(/^fa-/, '')) || null;
};
const build = (pkg, names) => {
    const resolved = new Set();
    const missing = [];
    for (const name of unique(names)) {
        const exportName = resolve(pkg, name);
        if (exportName)
            resolved.add(exportName);
        else
            missing.push(name);
    }
    return {
        names: [...resolved].sort(),
        missing,
    };
};

// device-icons.ts returns bare names; getFaPrefix turns them into the app's
// style prefix at runtime, so a static scan cannot see them.
const deviceIcons = [
    ...fs.readFileSync(path.resolve(root, 'src/common/device-icons.ts'), 'utf8')
        .matchAll(/return\s+"(fa-[a-z0-9-]+)"/g),
].map(m => m[1]);

// fa-prefix.ts remaps these names when running with the free icon set.
const freeRemaps = [
    ...fs.readFileSync(path.resolve(root, 'src/common/fa-prefix.ts'), 'utf8')
        .matchAll(/icon\s*=\s*'(fa-[a-z0-9-]+)'/g),
].map(m => m[1]);

// vuetify components (select, checkbox, alert, data table, ...) use these aliases
// internally; they never appear in app source.
const { aliases } = require(path.resolve(root, 'node_modules/vuetify/lib/iconsets/fa.js'));
// vuetify's alias map still uses some FA5 names that were removed outright.
const aliasFixes = {
    'fa-fullscreen': 'fa-maximize',
};
const aliasSolid = [];
const aliasRegular = [];
for (const value of Object.values(aliases)) {
    const match = /^fa(s|r) (fa-[a-z0-9-]+)$/.exec(value);
    if (!match)
        continue;
    (match[1] === 's' ? aliasSolid : aliasRegular).push(aliasFixes[match[2]] || match[2]);
}

// bare names take the app prefix at runtime: light in pro mode, solid in free mode.
const prefixTokens = new Set(['fa-light', 'fa-solid', 'fa-regular', 'fa-brands', 'fa-unset']);
const bare = {
    light: [],
    solid: [],
    regular: [],
    brands: [],
    missing: [],
};
for (const name of readList('fa-bare-used.txt')) {
    if (prefixTokens.has(name))
        continue;
    if (resolve(proLightPkg, name))
        bare.light.push(name);
    else if (resolve(proSolidPkg, name))
        bare.solid.push(name);
    else if (resolve(proRegularPkg, name))
        bare.regular.push(name);
    else if (resolve(brandsPkg, name))
        bare.brands.push(name);
    else
        bare.missing.push(name);
}

const light = build(proLightPkg, [...readList('fa-light-used.txt'), ...bare.light, ...deviceIcons]);
const solid = build(proSolidPkg, [...readList('fa-solid-used.txt'), ...bare.solid, ...aliasSolid, ...freeRemaps]);
const regular = build(proRegularPkg, [...readList('fa-regular-used.txt'), ...bare.regular, ...aliasRegular]);
const brands = build(brandsPkg, [...readList('fa-brands-used.txt'), ...bare.brands]);

const fileFor = (pkg, names, set) => {
    if (!names.length)
        return;
    const contents = [
        '// @ts-nocheck',
        `import { ${names.join(', ')} } from '${pkg}';`,
        "import { library } from '@fortawesome/fontawesome-svg-core';",
        '',
        `library.add(${names.join(', ')});`,
        '',
    ].join('\n');
    fs.writeFileSync(path.resolve(root, 'src/plugins/font-awesome', `font-awesome-${set}.ts`), contents);
};

fs.mkdirSync(path.resolve(root, 'src/plugins/font-awesome'), { recursive: true });

fileFor(proLightPkg, light.names, 'light');
fileFor(proSolidPkg, solid.names, 'solid');
fileFor(proRegularPkg, regular.names, 'regular');
fileFor(brandsPkg, brands.names, 'brands');

// free mode renders every bare name as fa-solid: include the light and regular
// lists too. Names absent from the free packages simply render nothing, which
// matches the old webfont behavior.
const freeSolid = build(freeSolidPkg, [...readList('fa-light-used.txt'), ...readList('fa-solid-used.txt'),
    ...readList('fa-regular-used.txt'), ...readList('fa-bare-used.txt').filter(n => !prefixTokens.has(n)),
    ...aliasSolid, ...aliasRegular, ...freeRemaps]);
const freeRegular = build(freeRegularPkg, [...readList('fa-regular-used.txt'), ...aliasRegular]);
const freeBrands = build(brandsPkg, [...readList('fa-brands-used.txt')]);

fileFor(freeSolidPkg, freeSolid.names, 'free-solid');
fileFor(freeRegularPkg, freeRegular.names, 'free-regular');
fileFor(brandsPkg, freeBrands.names, 'free-brands');

const report = (label, result) => {
    console.log(`${label}: ${result.names.length} icons${result.missing.length ? `, not available: ${result.missing.join(', ')}` : ''}`);
};
report('pro light', light);
report('pro solid', solid);
report('pro regular', regular);
report('brands', brands);
report('bare names not found in any icon package', { names: [], missing: bare.missing });
report('free solid', freeSolid);
report('free regular', freeRegular);
report('free brands', freeBrands);
