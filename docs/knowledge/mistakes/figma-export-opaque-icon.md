# Figma export opaque icon
> For the vending link-order success state, `assets/images/payment_3d.png` was first produced from the Figma MCP `download

## Figma node export of a 3D icon carried the frame background, so payment_3d.png shipped with an opaque grey square
<!-- meta: status=current confidence=verified scope=assets last-verified=2026-11-02 -->
For the vending link-order success state, `assets/images/payment_3d.png` was first produced from the Figma MCP `download_assets` **export** of node `7734:56551`. That export is a render of the whole frame, so it carried the frame's opaque light-grey fill (corner pixel RGBA 243,246,249,255). On device the card sat on a visible grey square, while every other `*_3d.png` icon (`orders_3d.png`, `profile_3d.png`) is transparent. Viewing the PNG with a file reader didn't catch it, because the grey looks like a neutral background; the device screenshot did. Fix: use the same call's `rawImages` entry (the original uploaded fill, transparent), resized to 252×252 to match the 3× convention for 84pt icons. How to avoid: for a 3D icon, take the `rawImages` source, not `export`, and check that the corner pixel has alpha 0 before committing.
