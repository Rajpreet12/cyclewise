// Bundles the coach and its local imports into one file for Lambda.
// SAM's own npm build step is not used, so the function zip needs no package.json.
import { build } from 'esbuild'

await build({
  entryPoints: ['backend/src/coach/index.mjs'],
  outfile: 'backend/src/handlers/coach.mjs',
  bundle: true,
  platform: 'node',
  target: 'node24',
  format: 'esm',
  // The Lambda Node.js runtime already includes the AWS SDK.
  external: ['@aws-sdk/*'],
  // Lets bundled CommonJS code call require() from inside an ES module.
  banner: { js: "import { createRequire } from 'node:module'; const require = createRequire(import.meta.url);" },
  logLevel: 'info',
})
