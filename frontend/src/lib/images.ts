// Google Drive share links do not embed as images; their thumbnail endpoint does.
export function embeddableImageUrl(url: string | null | undefined) {
  if (!url) return null
  try {
    const parsed = new URL(url)
    if (parsed.hostname === 'drive.google.com') {
      const id = parsed.pathname.match(/\/d\/([^/]+)/)?.[1] ?? parsed.searchParams.get('id')
      if (id) return `https://drive.google.com/thumbnail?id=${id}&sz=w1600`
    }
    return url
  } catch {
    return null
  }
}
