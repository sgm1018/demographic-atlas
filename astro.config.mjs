import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';
import { execFileSync } from 'node:child_process';

function githubRepository() {
  if (process.env.GITHUB_REPOSITORY) return process.env.GITHUB_REPOSITORY;
  try {
    const origin = execFileSync('git', ['remote', 'get-url', 'origin'], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim();
    const match = /^(?:https:\/\/github\.com\/|git@github\.com:|ssh:\/\/git@github\.com\/)([\w.-]+\/[\w.-]+?)(?:\.git)?\/?$/i.exec(origin);
    if (match) return match[1];
  } catch {
    // Source archives can also be built without a Git checkout.
  }
  return 'Demographics-ATLAS/demographic-atlas';
}

const repository = githubRepository();
const [owner, name] = repository.toLowerCase().split('/');
const projectBase = name === owner + '.github.io' ? '/' : '/' + repository.split('/')[1] + '/';

export default defineConfig({
  site: process.env.SITE_URL || 'https://' + owner + '.github.io',
  base: process.env.BASE_PATH ?? (process.env.NODE_ENV === 'development' ? '/' : projectBase),
  trailingSlash: 'always',
  output: 'static',
  integrations: [sitemap()],
  server: { host: '127.0.0.1', port: 8765 },
  vite: {
    define: { 'import.meta.env.PUBLIC_ATLAS_REPOSITORY': JSON.stringify(repository) },
    server: { strictPort: true },
    build: { assetsInlineLimit: 8192 },
  },
  devToolbar: { enabled: false },
});
