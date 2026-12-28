import { UTApi } from "uploadthing/server";

export class UploadThingConfigError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "UploadThingConfigError";
  }
}

function stripQuotes(value?: string): string {
  return value?.trim().replace(/^['"]|['"]$/g, "") ?? "";
}

function decodeToken(token: string): {
  apiKey?: string;
  appId?: string;
  regions?: string[];
} | null {
  try {
    return JSON.parse(Buffer.from(token, "base64").toString("utf8")) as {
      apiKey?: string;
      appId?: string;
      regions?: string[];
    };
  } catch {
    return null;
  }
}

function buildFallbackToken(
  token: string,
  secret: string
): string | null {
  const decoded = decodeToken(token);
  if (!decoded?.appId || !Array.isArray(decoded.regions) || !secret) {
    return null;
  }
  if (decoded.apiKey === secret) {
    return null;
  }
  return Buffer.from(
    JSON.stringify({
      apiKey: secret,
      appId: decoded.appId,
      regions: decoded.regions,
    }),
    "utf8"
  ).toString("base64");
}

function getCandidateTokens(): string[] {
  const primary = stripQuotes(process.env.UPLOADTHING_TOKEN);
  const secret = stripQuotes(process.env.UPLOADTHING_SECRET);

  if (!primary) {
    throw new UploadThingConfigError(
      "UPLOADTHING_TOKEN is not configured in .env.local."
    );
  }

  const tokens = [primary];
  const fallback = buildFallbackToken(primary, secret);
  if (fallback) {
    tokens.push(fallback);
  }
  return tokens;
}

export async function uploadImageToUploadThing(
  file: File
): Promise<{ url: string; key: string }> {
  const tokens = getCandidateTokens();
  let lastError = "UploadThing upload failed.";

  for (const token of tokens) {
    try {
      const utapi = new UTApi({ token });
      const result = await utapi.uploadFiles(file);
      if (!result.error && result.data) {
        const url = result.data.ufsUrl || result.data.url;
        return { url, key: result.data.key };
      }

      lastError = result.error?.message || lastError;
    } catch (error) {
      lastError = error instanceof Error ? error.message : lastError;
    }
  }

  throw new Error(lastError);
}

export async function deleteUploadThingFile(key?: string): Promise<void> {
  if (!key) return;
  try {
    const tokens = getCandidateTokens();
    for (const token of tokens) {
      const utapi = new UTApi({ token });
      const res = await utapi.deleteFiles(key);
      if (res.success) return;
    }
  } catch {
    // Best-effort cleanup; never block member updates/deletes
  }
}
