import type { NextConfig } from "next";

// Pages serves static TSX pages only. Vercel also runs the POST route.
const isGithubPages = process.env.GITHUB_PAGES === "true";
const repoName = "Gargantua";

const basePath = isGithubPages ? `/${repoName}` : "";

const nextConfig: NextConfig = {
  ...(isGithubPages ? { output: "export" as const, pageExtensions: ["tsx"] } : {}),
  // The VPS image (see Dockerfile) runs the self-contained server.
  ...(process.env.STANDALONE === "true" ? { output: "standalone" as const } : {}),
  // Keep the admin area and raw API data out of search results. Static export
  // has no server to send headers, and no admin API either.
  ...(isGithubPages
    ? {}
    : {
        headers: async () =>
          ["/admin/:path*", "/api/:path*"].map((source) => ({
            source,
            headers: [{ key: "X-Robots-Tag", value: "noindex, nofollow" }],
          })),
      }),
  trailingSlash: true,
  images: { unoptimized: true },
  basePath,
  assetPrefix: isGithubPages ? `/${repoName}/` : undefined,
  // Exposed so client-side asset URLs (e.g. the black hole FBX in /public) can
  // be prefixed with the same base path on GitHub Pages.
  env: { NEXT_PUBLIC_BASE_PATH: basePath },
};

export default nextConfig;
