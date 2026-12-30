export async function compressImageToDataUrl(
  file: File,
  size = 240,
  quality = 0.78,
): Promise<string> {
  if (!file.type.startsWith("image/")) {
    throw new Error("Please pick a photo file.");
  }

  const bitmap = await createImageBitmap(file);
  try {
    const canvas = document.createElement("canvas");
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext("2d");
    if (!ctx) {
      throw new Error("Could not prepare photo.");
    }

    const minSide = Math.min(bitmap.width, bitmap.height);
    const sx = (bitmap.width - minSide) / 2;
    const sy = (bitmap.height - minSide) / 2;
    ctx.drawImage(bitmap, sx, sy, minSide, minSide, 0, 0, size, size);

    const dataUrl = canvas.toDataURL("image/jpeg", quality);
    if (dataUrl.length > 110_000) {
      return canvas.toDataURL("image/jpeg", 0.55);
    }
    return dataUrl;
  } finally {
    bitmap.close();
  }
}
