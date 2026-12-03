import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import test from 'node:test';

function readConfig(environment) {
  const env = { ...process.env };
  for (const key of ['ATLAS_DEPLOY_TARGET', 'BASE_PATH', 'SITE_URL', 'VERCEL_PROJECT_PRODUCTION_URL',
    'VERCEL_URL', 'VERCEL_GIT_PROVIDER', 'VERCEL_GIT_REPO_OWNER', 'VERCEL_GIT_REPO_SLUG']) {
    delete env[key];
  }
  const script = `
    import config from './astro.config.mjs';
    const repository = JSON.parse(config.vite.define['import.meta.env.PUBLIC_ATLAS_REPOSITORY']);
    console.log(JSON.stringify({ base: config.base, site: config.site, repository }));
  `;
  return JSON.parse(execFileSync(process.execPath, ['--input-type=module', '-e', script], {
    cwd: new URL('../', import.meta.url),
    env: { ...env, GITHUB_REPOSITORY: 'atlas/World-Atlas', ...environment },
    encoding: 'utf8',
  }));
}

test('ordinary static builds serve assets from the domain root', () => {
  assert.equal(readConfig({}).base, '/');
});

test('Vercel uses its production domain and the connected GitHub repository', () => {
  assert.deepEqual(readConfig({
    VERCEL_GIT_PROVIDER: 'github', VERCEL_GIT_REPO_OWNER: 'reader', VERCEL_GIT_REPO_SLUG: 'atlas',
    VERCEL_PROJECT_PRODUCTION_URL: 'atlas.example.org', VERCEL_URL: 'preview.example.org',
  }), { base: '/', site: 'https://atlas.example.org', repository: 'reader/atlas' });
});

test('GitHub Pages preserves the project prefix and hosts account sites at the root', () => {
  const pages = { ATLAS_DEPLOY_TARGET: 'github-pages' };
  assert.equal(readConfig(pages).base, '/World-Atlas/');
  assert.equal(readConfig({ ...pages, GITHUB_REPOSITORY: 'atlas/atlas.github.io' }).base, '/');
});

test('an explicit site and base override host defaults', () => {
  const config = readConfig({ ATLAS_DEPLOY_TARGET: 'github-pages', SITE_URL: 'https://maps.example.org', BASE_PATH: '/stats/' });
  assert.equal(config.site, 'https://maps.example.org');
  assert.equal(config.base, '/stats/');
});
