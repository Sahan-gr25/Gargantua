import type { NextConfig } from "next";

/**
 * The site is fully static (output: "export") so it can be hosted anywhere.
 * When GITHUB_PAGES=true is set (see .github/workflows/deploy.yml) the base
 * path is switched to the repository name for GitHub Pages project sites.
 */
const isGithubPages = process.env.GITHUB_PAGES === "true";
const repoName = "Gargantua";

const basePath = isGithubPages ? `/${repoName}` : "";

const nextConfig: NextConfig = {
  output: "export",
  trailingSlash: true,
  images: { unoptimized: true },
  basePath,
  assetPrefix: isGithubPages ? `/${repoName}/` : undefined,
  // Exposed so client-side asset URLs (e.g. the black hole FBX in /public) can
  // be prefixed with the same base path on GitHub Pages.
  env: { NEXT_PUBLIC_BASE_PATH: basePath },
};

export default nextConfig;
