import path from 'node:path';
import { loadAndParseConfig } from '@cloudflare/config';
import {
  cleanBuildOutputDir,
  readBuildOutput,
  writeAssets,
  writeRootConfig,
  writeWorkerConfig,
} from '@cloudflare/build-output-utils';

const root = process.cwd();
const { result } = await loadAndParseConfig(path.join(root, 'cloudflare.config.ts'), {
  isPreview: false,
  mode: undefined,
});
if (!result.success) {
  throw new Error(`Invalid cloudflare.config.ts:\n${result.error.message}`);
}

const { worker, containers: _containers, ...settings } = result.data;
if (!worker) {
  throw new Error('cloudflare.config.ts must define a worker configuration');
}

await cleanBuildOutputDir(root);
await writeRootConfig(root, settings, { isPreview: false });
await writeWorkerConfig({ root, config: worker });
await writeAssets({ root, sourceDirectory: path.join(root, 'dist') });

const verified = await readBuildOutput(root);
console.log(
  `Prepared Cloudflare Build Output (${verified.version}) for worker "${verified.workers.default.config.name}"`,
);
