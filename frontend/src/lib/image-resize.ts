/**
 * Punguza picha kabla ya kuituma (mf. picha ya simu ya MB 5 -> JPEG ndogo ya ~50 KB).
 * Inakata katikati iwe mraba, ili ionekane vizuri kwenye duara la avatar.
 */
export async function resizeImageToDataUrl(file: File, size = 400, quality = 0.85): Promise<string> {
  const url = URL.createObjectURL(file)
  try {
    const image = await new Promise<HTMLImageElement>((resolve, reject) => {
      const element = new Image()
      element.onload = () => resolve(element)
      element.onerror = () => reject(new Error("invalid image"))
      element.src = url
    })
    const side = Math.min(image.naturalWidth, image.naturalHeight)
    const canvas = document.createElement("canvas")
    canvas.width = canvas.height = Math.min(size, side)
    const context = canvas.getContext("2d")
    if (!context) throw new Error("canvas unavailable")
    context.drawImage(
      image,
      (image.naturalWidth - side) / 2,
      (image.naturalHeight - side) / 2,
      side,
      side,
      0,
      0,
      canvas.width,
      canvas.height,
    )
    return canvas.toDataURL("image/jpeg", quality)
  } finally {
    URL.revokeObjectURL(url)
  }
}

/**
 * Punguza logo bila kuikata wala kubadilisha uwiano wake; PNG ili sehemu wazi (transparent) zibaki.
 */
export async function resizeLogoToDataUrl(file: File, maxSide = 320): Promise<string> {
  const url = URL.createObjectURL(file)
  try {
    const image = await new Promise<HTMLImageElement>((resolve, reject) => {
      const element = new Image()
      element.onload = () => resolve(element)
      element.onerror = () => reject(new Error("invalid image"))
      element.src = url
    })
    const scale = Math.min(1, maxSide / Math.max(image.naturalWidth, image.naturalHeight))
    const canvas = document.createElement("canvas")
    canvas.width = Math.max(1, Math.round(image.naturalWidth * scale))
    canvas.height = Math.max(1, Math.round(image.naturalHeight * scale))
    const context = canvas.getContext("2d")
    if (!context) throw new Error("canvas unavailable")
    context.imageSmoothingQuality = "high"
    context.drawImage(image, 0, 0, canvas.width, canvas.height)
    return canvas.toDataURL("image/png")
  } finally {
    URL.revokeObjectURL(url)
  }
}
