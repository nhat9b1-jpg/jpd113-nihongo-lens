export interface PreparedImage {
  base64: string;
  mimeType: string;
  previewUrl: string;
  originalName: string;
  width: number;
  height: number;
  sizeKB: number;
}

const MAX_EDGE_PX = 1600;
const ALLOWED_TYPES = ['image/png', 'image/jpeg', 'image/webp', 'image/gif'];

function loadImage(url: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('Không thể đọc dữ liệu ảnh.'));
    img.src = url;
  });
}

function readAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error('Lỗi khi đọc file ảnh.'));
    reader.readAsDataURL(file);
  });
}

/**
 * Kiểm tra định dạng ảnh và thu gọn nhẹ nếu quá lớn (> 1600px) để gửi Gemini nhanh & tiết kiệm token.
 */
export async function prepareImageForGemini(file: File): Promise<PreparedImage> {
  if (!ALLOWED_TYPES.includes(file.type)) {
    throw new Error('Định dạng ảnh chưa hỗ trợ. Vui lòng chọn PNG, JPG, WEBP hoặc GIF.');
  }

  const dataUrl = await readAsDataUrl(file);
  const img = await loadImage(dataUrl);

  const longest = Math.max(img.naturalWidth, img.naturalHeight);
  const shouldResize = longest > MAX_EDGE_PX;

  let finalDataUrl = dataUrl;
  let mimeType = file.type;
  let outW = img.naturalWidth;
  let outH = img.naturalHeight;

  if (shouldResize) {
    const scale = MAX_EDGE_PX / longest;
    outW = Math.round(img.naturalWidth * scale);
    outH = Math.round(img.naturalHeight * scale);

    const canvas = document.createElement('canvas');
    canvas.width = outW;
    canvas.height = outH;
    const ctx = canvas.getContext('2d');
    if (ctx) {
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(0, 0, outW, outH);
      ctx.drawImage(img, 0, 0, outW, outH);
      mimeType = 'image/jpeg';
      finalDataUrl = canvas.toDataURL('image/jpeg', 0.88);
    }
  }

  const commaIdx = finalDataUrl.indexOf(',');
  const base64 = commaIdx >= 0 ? finalDataUrl.slice(commaIdx + 1) : finalDataUrl;
  const sizeKB = Math.round((base64.length * 3) / 4 / 1024);

  return {
    base64,
    mimeType,
    previewUrl: finalDataUrl,
    originalName: file.name || 'clipboard-image.png',
    width: outW,
    height: outH,
    sizeKB,
  };
}
