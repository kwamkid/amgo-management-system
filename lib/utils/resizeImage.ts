// lib/utils/resizeImage.ts
//
// ย่อรูปก่อนอัปโหลด — กล้องมือถือให้มา 12–48 ล้านพิกเซล (3–8 MB ต่อรูป)
// รูปสต็อก/หน้าร้านถ่ายวันละหลายรูป × 11 คน × ทุกวัน เก็บเต็มขนาดไม่ไหว
// (เจ้าของสั่ง 4 ก.ย. 69: "ย่อรูปด้วย จะได้ไม่เปลืองที่")
//
// ด้านยาวสุด 1600px + JPEG 0.82 ≈ 200–350 KB — ยังซูมดูของบนชั้นได้ชัด
// ทำบนเครื่องผู้ใช้ก่อนส่ง จึงประหยัดทั้งที่เก็บและเน็ตตอนอัปโหลด

export async function resizeImage(
  source: Blob,
  /** reencode: always redraw, so EXIF (GPS location) is dropped even from small JPEGs — Amgo 3D photos */
  opts: { maxSide?: number; quality?: number; reencode?: boolean; /** png keeps a logo's transparent background */ format?: 'jpeg' | 'png' } = {}
): Promise<Blob> {
  // ค่าเริ่มต้น 1600/0.82 ≈ 300–500KB — รูปสต็อกใช้ 1280/0.72 ≈ 120–180KB (เจ้าของทัก 7 ก.ย. 69 ว่ายังใหญ่)
  const maxSide = opts.maxSide ?? 1600
  const quality = opts.quality ?? 0.82

  const bitmap = await decodeImage(source)
  const scale = Math.min(1, maxSide / Math.max(bitmap.width, bitmap.height))

  // เล็กอยู่แล้ว — ไม่ต้องแตะ (ย่อซ้ำมีแต่เสียคุณภาพ)
  if (scale === 1 && source.type === 'image/jpeg' && !opts.reencode && opts.format !== 'png') {
    bitmap.close()
    return source
  }

  const canvas = document.createElement('canvas')
  canvas.width = Math.round(bitmap.width * scale)
  canvas.height = Math.round(bitmap.height * scale)
  canvas.getContext('2d')!.drawImage(bitmap, 0, 0, canvas.width, canvas.height)
  bitmap.close()

  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => (blob ? resolve(blob) : reject(new Error('ย่อรูปไม่สำเร็จ'))),
      opts.format === 'png' ? 'image/png' : 'image/jpeg',
      quality
    )
  })
}

/** ไฟล์จาก iPhone (.heic/.heif) — type มักว่างหรือเป็น application/octet-stream เลยดูนามสกุลด้วย */
export function isHeicFile(file: Blob): boolean {
  if (/image\/hei[cf]/i.test(file.type)) return true
  return file instanceof File && /\.hei[cf]$/i.test(file.name)
}

/**
 * Safari อ่าน HEIC เองได้ · Chrome/Android/Windows อ่านไม่ได้ → ใช้ heic-to (libheif WASM)
 * โหลดตัวแปลงเฉพาะตอนเจอไฟล์ HEIC จริง (~1 MB) — ไม่ให้หน้าเว็บทั่วไปหนักขึ้น
 */
async function decodeImage(source: Blob): Promise<ImageBitmap> {
  try {
    return await createImageBitmap(source)
  } catch (err) {
    if (!isHeicFile(source)) throw err
    const { heicTo } = await import('heic-to/next')
    return heicTo({ blob: source, type: 'bitmap' })
  }
}
