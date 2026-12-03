const slug: string = import.meta.env.PUBLIC_ATLAS_REPOSITORY;
export const repositoryUrl = `https://github.com/${slug}`;

// Last verified GitHub response for offline builds or API rate limits.
const snapshots: Record<string, number> = {
  'demographics-atlas/demographic-atlas': 1,
  'sgm1018/demographic-atlas': 0,
};

async function readRepositoryStars() {
  try {
    const response = await fetch(`https://api.github.com/repos/${slug}`, {
      headers: { Accept: 'application/vnd.github+json', 'User-Agent': 'demographic-atlas-build' },
      signal: AbortSignal.timeout(2500),
    });
    if (response.ok) {
      const { stargazers_count: stars } = await response.json();
      if (Number.isSafeInteger(stars) && stars >= 0) {
        return { stars, asOf: new Date().toISOString().slice(0, 10) };
      }
    }
  } catch {
    // The static site can also be generated without GitHub access.
  }
  return { stars: snapshots[slug.toLowerCase()] ?? null, asOf: '2026-12-03' };
}

// Shared by all prerendered pages, so readers never call the GitHub API.
export const repositoryStars = readRepositoryStars();
