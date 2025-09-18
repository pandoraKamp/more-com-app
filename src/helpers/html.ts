export const inlineEmojiImages = (html: string) => {
  if (!html) return html;
  // Replace any base64 <img ... alt="X"> with just the alt text (e.g., 💜)
  return html
    .replace(/<img\b[^>]*\balt=["']([^"']+)["'][^>]*\bsrc=["']data:image\/(?:png|gif|jpeg)[^"']*["'][^>]*\/?>/gi, '$1')
    .replace(/&nbsp;/g, ' ');
};
