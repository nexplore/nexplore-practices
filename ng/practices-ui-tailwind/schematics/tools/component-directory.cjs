const path = require('node:path');

function componentDirectory(root, resolved, directories) {
    const [directory] = path.relative(root, resolved).split(path.sep);
    return directories.includes(directory) ? directory : undefined;
}

module.exports = { componentDirectory };
