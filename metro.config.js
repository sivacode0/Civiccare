const { getDefaultConfig } = require("expo/metro-config");
const { withNativeWind } = require("nativewind/metro");
const { pathToFileURL } = require("url");

const config = getDefaultConfig(__dirname);

// Workaround for Windows ESM path issues in Metro and NativeWind
const projectRoot = process.platform === "win32" 
  ? pathToFileURL(__dirname).href 
  : __dirname;

module.exports = withNativeWind(config, { 
  input: "./global.css",
  projectRoot,
});
