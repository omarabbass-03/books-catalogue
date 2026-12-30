// Starts Vitest from the real path of the project.
//
// On Windows, VS Code often opens a project as "d:\" instead of "D:\". Node then loads Vitest twice,
// and every test file fails with "Vitest failed to find the runner". Other systems are not affected.
import { realpathSync } from 'node:fs';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';

const root = realpathSync.native(join(import.meta.dirname, '..'));
process.chdir(root);
await import(pathToFileURL(join(root, 'node_modules/vitest/vitest.mjs')));
