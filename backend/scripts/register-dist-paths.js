// Registers compiled @/* -> dist/* path aliases for production Node execution without ts-node.
const path = require('node:path');
const tsconfigPaths = require('tsconfig-paths');

tsconfigPaths.register({
  baseUrl: path.resolve(__dirname, '..', 'dist'),
  paths: {
    '@/*': ['*'],
  },
});
