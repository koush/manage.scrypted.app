const fs = require('fs');
const path = require('path');

// the pro icon packages are optionalDependencies; fall back to the free icon
// set when they are missing (builds without FontAwesome Pro credentials).
const proIcons = path.resolve(__dirname, '../node_modules/@fortawesome/pro-solid-svg-icons/package.json');
const indexTs = path.resolve(__dirname, '../src/plugins/font-awesome/index.ts');
fs.writeFileSync(indexTs, fs.existsSync(proIcons) ? 'import "./pro"' : 'import "./free"');
