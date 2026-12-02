/**
 * Mengecilkan foto di peramban sebelum disimpan ke localStorage.
 * Hasilnya data URL JPEG, jadi tidak ada berkas yang dikirim ke server.
 */
export async function compressImage(
  file: File,
  maxEdge = 360,
  quality = 0.82,
): Promise<string> {
  if (!file.type.startsWith("image/")) {
    throw new Error("Pilih berkas berupa gambar.");
  }
  if (file.size > 12 * 1024 * 1024) {
    throw new Error("Ukuran foto maksimal 12 MB.");
  }

  const url = URL.createObjectURL(file);
  try {
    const img = new Image();
    img.decoding = "async";
    await new Promise<void>((resolve, reject) => {
      img.onload = () => resolve();
      img.onerror = () => reject(new Error("Gambar tidak bisa dibaca."));
      img.src = url;
    });

    const sourceW = img.naturalWidth || 1;
    const sourceH = img.naturalHeight || 1;
    const scale = Math.min(1, maxEdge / Math.max(sourceW, sourceH));
    const width = Math.max(1, Math.round(sourceW * scale));
    const height = Math.max(1, Math.round(sourceH * scale));

    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("Peramban tidak mendukung pengolahan foto.");
    ctx.fillStyle = "#f5f1e9";
    ctx.fillRect(0, 0, width, height);
    ctx.drawImage(img, 0, 0, width, height);
    return canvas.toDataURL("image/jpeg", quality);
  } finally {
    URL.revokeObjectURL(url);
  }
}
