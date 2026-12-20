let cachedAsset = null;

function uint8ToBase64(bytes) {
  if (typeof Buffer !== 'undefined') {
    return Buffer.from(bytes).toString('base64');
  }
  let binary = '';
  const chunk = 0x8000;
  for (let i = 0; i < bytes.length; i += chunk) {
    binary += String.fromCharCode.apply(null, bytes.subarray(i, i + chunk));
  }
  return btoa(binary);
}

export async function getCjitsLogoAsset() {
  if (cachedAsset) return cachedAsset;

  const assetUrl = new URL('./cjits-logo.jpg', import.meta.url).href;

  try {
    let bytes = null;
    if (typeof window !== 'undefined' && typeof fetch === 'function') {
      const res = await fetch(assetUrl);
      if (res.ok) {
        const buf = await res.arrayBuffer();
        bytes = new Uint8Array(buf);
      }
    } else {
      const fsMod = 'node:' + 'fs/promises';
      const urlMod = 'node:' + 'url';
      const fs = await import(/* @vite-ignore */ fsMod);
      const { fileURLToPath } = await import(/* @vite-ignore */ urlMod);
      const filePath = fileURLToPath(assetUrl);
      const buf = await fs.readFile(filePath);
      bytes = new Uint8Array(buf);
    }

    if (!bytes || bytes.length === 0) return null;

    const dataUrl = `data:image/jpeg;base64,${uint8ToBase64(bytes)}`;
    cachedAsset = { bytes, dataUrl, mime: 'jpeg' };
    return cachedAsset;
  } catch {
    return null;
  }
}

export async function getCjitsLogoPngDataUrl() {
  const asset = await getCjitsLogoAsset();
  return asset ? asset.dataUrl : null;
}
