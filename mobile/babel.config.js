module.exports = function (api) {
  api.cache(true);
  return {
    presets: ['babel-preset-expo'],
    plugins: [
      [
        'module-resolver',
        {
          root: ['./'],
          extensions: ['.ios.js', '.android.js', '.js', '.ts', '.tsx', '.json'],
          alias: {
            '@ui': './src/ui',
            '@features': './src/features',
            '@screens': './src/screens',
            '@navigation': './src/navigation',
            '@core': './src/core',
            '@assets': './assets',
          },
        },
      ],
    ],
  };
};
