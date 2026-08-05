const DEFAULT_REGION = "us-east-1";
const regionCache = new Map();

// Accepts:
//   s3://bucket/key/with/slashes.csv
//   bucket/key/with/slashes.csv                (bare, no scheme)
//   https://bucket.s3.amazonaws.com/key
//   https://bucket.s3.us-east-1.amazonaws.com/key
//   https://s3.amazonaws.com/bucket/key
//   https://s3.us-east-1.amazonaws.com/bucket/key
function parseS3Input(raw) {
  const input = raw.trim();

  const virtualHosted = input.match(
    /^https?:\/\/([^./]+)\.s3(?:[.-]([a-z0-9-]+))?\.amazonaws\.com\/(.+)$/i
  );
  if (virtualHosted) {
    const [, bucket, region, key] = virtualHosted;
    return { bucket, key: decodeURIComponent(key), region: region || null };
  }

  const pathStyle = input.match(
    /^https?:\/\/s3(?:[.-]([a-z0-9-]+))?\.amazonaws\.com\/([^/]+)\/(.+)$/i
  );
  if (pathStyle) {
    const [, region, bucket, key] = pathStyle;
    return { bucket, key: decodeURIComponent(key), region: region || null };
  }

  const withoutScheme = input.replace(/^s3:\/\//i, "");
  const bare = withoutScheme.match(/^([^/]+)\/(.+)$/);
  if (bare) {
    const [, bucket, key] = bare;
    return { bucket, key, region: null };
  }

  return null;
}

// AWS returns the x-amz-bucket-region header even on a 403/anonymous HEAD,
// so this works for private buckets without needing any credentials.
async function detectRegion(bucket) {
  if (regionCache.has(bucket)) return regionCache.get(bucket);
  try {
    const res = await fetch(`https://${bucket}.s3.amazonaws.com/`, { method: "HEAD" });
    const region = res.headers.get("x-amz-bucket-region") || DEFAULT_REGION;
    regionCache.set(bucket, region);
    return region;
  } catch (e) {
    return DEFAULT_REGION;
  }
}

function buildConsoleUrl(bucket, key, region) {
  const encodedKey = key.split("/").map(encodeURIComponent).join("/");
  const isFolder = key.endsWith("/");
  const path = isFolder ? `s3/buckets/${bucket}` : `s3/object/${bucket}`;
  return `https://s3.console.aws.amazon.com/${path}?region=${region}&prefix=${encodedKey}`;
}

chrome.omnibox.setDefaultSuggestion({
  description: "Paste an s3:// URI or S3 URL to open it in the AWS console",
});

chrome.omnibox.onInputChanged.addListener((text, suggest) => {
  const parsed = parseS3Input(text);
  if (!parsed) return;
  suggest([
    {
      content: text,
      description: `Open s3://${parsed.bucket}/${parsed.key} in the S3 console`,
    },
  ]);
});

chrome.omnibox.onInputEntered.addListener(async (text, disposition) => {
  const parsed = parseS3Input(text);
  if (!parsed) return;

  const region = parsed.region || (await detectRegion(parsed.bucket));
  const url = buildConsoleUrl(parsed.bucket, parsed.key, region);

  if (disposition === "currentTab") {
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
    chrome.tabs.update(tab.id, { url });
  } else if (disposition === "newForegroundTab") {
    chrome.tabs.create({ url });
  } else {
    chrome.tabs.create({ url, active: false });
  }
});
