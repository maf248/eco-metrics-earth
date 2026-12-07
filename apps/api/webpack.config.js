const { NxAppWebpackPlugin } = require('@nx/webpack/app-plugin');
const { join } = require('path');

module.exports = {
  output: {
    path: join(__dirname, 'dist'),
    clean: true,
    ...(process.env.NODE_ENV !== 'production' && {
      devtoolModuleFilenameTemplate: '[absolute-resource-path]',
    }),
  },
  plugins: [
    new NxAppWebpackPlugin({
      target: 'node',
      compiler: 'tsc',
      main: './src/main.ts',
      tsConfig: './tsconfig.app.json',
      assets: [
        { input: './src/modules/water-footprint/data', output: 'data', glob: '**/*' },
        { input: './src/modules/waste-recycling/data', output: 'data', glob: '**/*' },
        { input: './src/modules/air-quality/data', output: 'data', glob: '**/*' },
        { input: './src/modules/glacier-melting/data', output: 'data', glob: '**/*' },
        { input: './src/modules/plastic-pollution/data', output: 'data', glob: '**/*' },
        { input: './src/modules/reforestation/data', output: 'data', glob: '**/*' },
      ],
      optimization: false,
      outputHashing: 'none',
      generatePackageJson: true,
      sourceMap: true,
    }),
  ],
};
