const { getDefaultConfig } = require('expo/metro-config');
const path = require('path');

/** @type {import('expo/metro-config').MetroConfig} */
const config = getDefaultConfig(__dirname);

// Add .gguf extension for Llama.cpp models
config.resolver.assetExts.push('gguf');

// Web platform shims — replace native-only modules with no-op stubs
// so the app doesn't crash when bundled for web/Electron.
config.resolver.resolveRequest = (context, moduleName, platform) => {
  if (platform === 'web') {
    // Shim llama.rn (GGUF inference — native binary, not available on web)
    if (moduleName === 'llama.rn') {
      return {
        type: 'sourceFile',
        filePath: path.resolve(__dirname, 'src/shims/llama.rn.web.js'),
      };
    }
  }
  // Fall back to default resolution for everything else
  return context.resolveRequest(context, moduleName, platform);
};

module.exports = config;
