'use strict';
const { build, Platform, Arch } = require('electron-builder');
const path = require('node:path');

const testBuild = require('../package.json').version.includes('-test.');
build({
  projectDir: path.resolve(__dirname, '..'),
  targets: Platform.WINDOWS.createTarget(['nsis'], Arch.x64),
  publish: 'never',
  config: {
    ...(process.platform === "linux" ? { toolsets: { wine: "1.0.1" } } : {}),
    ...(testBuild ? {
      appId: 'de.registerwerk.test',
      productName: 'Registerwerk Test',
      nsis: { shortcutName: 'Registerwerk Test', artifactName: 'Registerwerk-Test-Setup-${version}-${arch}.${ext}' },
    } : {}),
    forceCodeSigning: false,
    cscLink: null,
    win: {
      target: [{ target: 'nsis', arch: ['x64'] }],
      verifyUpdateCodeSignature: false,
      signAndEditExecutable: true,
    },
  },
}).catch(error => {
  console.error(error.message);
  // Builder cleanup can reset exitCode. A failed build must stop the CI job.
  process.exit(1);
});
