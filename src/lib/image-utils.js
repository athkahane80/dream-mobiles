export const DEFAULT_PRODUCT_IMAGE = "/dream-mobiles-brand.jpeg";

function safeParseUrl(value) {
  try {
    return new URL(value);
  } catch {
    return null;
  }
}

function extractGoogleDriveFileId(url) {
  const parts = url.pathname.split("/").filter(Boolean);
  const driveIdIndex = parts.indexOf("d");

  if (driveIdIndex !== -1 && parts[driveIdIndex + 1]) {
    return parts[driveIdIndex + 1];
  }

  return url.searchParams.get("id");
}

function normalizeDropboxUrl(url) {
  const nextUrl = new URL(url.toString());

  if (nextUrl.hostname === "www.dropbox.com" || nextUrl.hostname === "dropbox.com") {
    nextUrl.hostname = "dl.dropboxusercontent.com";
  }

  nextUrl.searchParams.delete("dl");
  nextUrl.searchParams.delete("raw");

  return nextUrl.toString();
}

export function normalizeImageUrl(value) {
  const raw = String(value || "").trim();

  if (!raw) {
    return DEFAULT_PRODUCT_IMAGE;
  }

  if (raw.startsWith("/")) {
    return raw;
  }

  const url = safeParseUrl(raw);

  if (!url) {
    return raw;
  }

  if (url.hostname === "drive.google.com") {
    const fileId = extractGoogleDriveFileId(url);

    if (fileId) {
      return `https://drive.google.com/uc?export=view&id=${fileId}`;
    }
  }

  if (
    url.hostname === "www.dropbox.com" ||
    url.hostname === "dropbox.com" ||
    url.hostname === "dl.dropboxusercontent.com"
  ) {
    return normalizeDropboxUrl(url);
  }

  return url.toString();
}

export function splitImageUrls(value) {
  if (Array.isArray(value)) {
    return value.flatMap((entry) => splitImageUrls(entry));
  }

  return String(value || "")
    .split(/\r?\n/)
    .map((entry) => entry.trim())
    .filter(Boolean);
}

export function normalizeImageUrls(value) {
  const normalized = splitImageUrls(value).map((entry) => normalizeImageUrl(entry));
  return [...new Set(normalized.filter(Boolean))];
}

export function getPrimaryImageUrl(imageUrls, fallback = "") {
  const normalizedList = normalizeImageUrls(imageUrls);

  if (normalizedList.length) {
    return normalizedList[0];
  }

  if (String(fallback || "").trim()) {
    return normalizeImageUrl(fallback);
  }

  return DEFAULT_PRODUCT_IMAGE;
}

export function normalizeInventoryImages(item = {}) {
  const normalizedList = normalizeImageUrls(item.image_urls);
  const coverImage = getPrimaryImageUrl(normalizedList, item.image_url);

  return {
    ...item,
    image_url: coverImage,
    image_urls: normalizedList.length
      ? normalizedList
      : coverImage === DEFAULT_PRODUCT_IMAGE
        ? []
        : [coverImage],
  };
}

export function getImageUrlHint(value) {
  const raw = String(value || "").trim();

  if (!raw) {
    return "Paste a direct image URL, Supabase Storage public URL, Google Drive link, or Dropbox link.";
  }

  const url = safeParseUrl(raw);

  if (!url) {
    return "The link format looks incomplete. A fallback image will be used until the link is valid.";
  }

  if (url.hostname.endsWith("supabase.co") && !url.pathname.includes("/storage/v1/object/")) {
    return "Paste the full public file URL from Supabase Storage, not only the Supabase project URL.";
  }

  if (url.hostname === "drive.google.com") {
    return "Google Drive link detected. It will be converted for image preview if the file is public.";
  }

  if (
    url.hostname === "www.dropbox.com" ||
    url.hostname === "dropbox.com" ||
    url.hostname === "dl.dropboxusercontent.com"
  ) {
    return "Dropbox link detected. It will be converted for image preview automatically.";
  }

  return "Image link looks ready. The product preview will use it directly.";
}

export function getImageUrlsHint(value) {
  const rawUrls = splitImageUrls(value);

  if (!rawUrls.length) {
    return "Paste one public image link per line. The first image becomes the cover image on the website.";
  }

  const firstWarning = rawUrls
    .map((url) => getImageUrlHint(url))
    .find((message) =>
      message.includes("Paste the full public file URL") || message.includes("incomplete"),
    );

  if (firstWarning) {
    return `${firstWarning} Add one image link per line.`;
  }

  const normalizedCount = normalizeImageUrls(rawUrls).length;
  return `${normalizedCount} image${normalizedCount === 1 ? "" : "s"} detected. The first link will be used as the cover image.`;
}
