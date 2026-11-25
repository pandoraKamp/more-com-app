import { Platform } from 'react-native';

export const IS_ANDROID = Platform.OS === 'android';

/** Clip starts here, and loops back here when the video ends. */
export const START_SECONDS = 15;

/**
 * Vertical crop shared by both platforms: the player is shifted up past its top band and
 * extended below the banner.
 */
export const CROP_TOP = 60;
export const CROP_BOTTOM = 100;

/** Messages posted from the injected script to React Native. */
export const TRAILER_MESSAGE = {
  /** YouTube's player API is up (Android) — slow buffering after this is not a failure. */
  READY: 'ready',
  /** Frames are actually playing — safe to reveal the video. */
  PLAYING: 'playing',
} as const;

/**
 * Desktop UAs make YouTube serve its desktop player, which picks a higher resolution than the
 * mobile web player. Each must match the real engine (Safari/WebKit on iOS, Chrome/Chromium on
 * Android). On Android a desktop UA would also make YouTube choose AV1 — see ANDROID_BLOCK_AV1_JS.
 */
export const DESKTOP_USER_AGENT = Platform.select({
  ios: 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Safari/605.1.15',
  default:
    'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0.0.0 Safari/537.36',
});

/** YouTube rejects embeds loaded without a Referer (error 153). */
const EMBED_REFERER = 'https://www.more.com/';

export function getYoutubeId(url: string): string | null {
  const m = url.match(/(?:embed\/|watch\?v=|youtu\.be\/)([A-Za-z0-9_-]{11})/);
  return m ? m[1] : null;
}

/** WebView source for the YouTube embed page (loaded directly, not inside an iframe). */
export function buildEmbedSource(videoId: string) {
  const params = [
    'autoplay=1',
    'mute=1',
    'controls=0',
    'playsinline=1',
    'rel=0',
    'modestbranding=1',
    'iv_load_policy=3',
    'cc_load_policy=0',
    'disablekb=1',
    'fs=0',
    `start=${START_SECONDS}`,
  ].join('&');
  return {
    uri: `https://www.youtube.com/embed/${videoId}?${params}`,
    headers: { Referer: EMBED_REFERER },
  };
}

/**
 * Android: an exact 16:9 box covering the (vertically extended) banner, centred horizontally.
 * YouTube fills it edge to edge and the banner clips the sides — no resizing inside the page.
 */
export function getAndroidVideoFrame(bannerHeight: number, screenWidth: number, insetTop: number) {
  const height = bannerHeight + insetTop + CROP_TOP + CROP_BOTTOM;
  const width = Math.max(screenWidth, (height * 16) / 9);
  return {
    position: 'absolute' as const,
    top: -insetTop - CROP_TOP,
    left: (screenWidth - width) / 2,
    width,
    height,
  };
}

/*
 * ─── Injected scripts ──────────────────────────────────────────────────────────────────────
 * The same script is injected twice: before content loads and after load. On iOS the early
 * injection is reliable (WKUserScript). On Android react-native-webview runs it on page start,
 * which is racy: it can run before <html> exists, in the previous blank document, or after
 * YouTube's scripts. Everything below is written to be idempotent and to never throw.
 */

/** Single, idempotent "playing" reporter shared by every detection path. */
const SEND_PLAYING_JS = `
window.__rnSendPlaying = window.__rnSendPlaying || function() {
  if (window.__rnPlayingSent) return;
  window.__rnPlayingSent = true;
  window.ReactNativeWebView && window.ReactNativeWebView.postMessage('${TRAILER_MESSAGE.PLAYING}');
};
`;

/**
 * Android: report AV1 as unsupported so YouTube uses VP9/H.264, which Android devices decode in
 * hardware (AV1 is often software-decoded → slow-motion playback). VP9 must stay allowed: for
 * many videos it's the only other format offered. Records whether the patch landed before
 * YouTube's scripts, so the kick script knows if the video must be reloaded.
 */
const ANDROID_BLOCK_AV1_JS = `
(function() {
  var blocked = /av01/i;
  if (window.MediaSource && !MediaSource.__rnNoAv1) {
    var isSupported = MediaSource.isTypeSupported.bind(MediaSource);
    MediaSource.isTypeSupported = function(t) { return blocked.test(t) ? false : isSupported(t); };
    MediaSource.__rnNoAv1 = true;
    window.__rnNoAv1Early =
      document.readyState === 'loading' && location.hostname.indexOf('youtube') !== -1;
  }
  if (window.HTMLMediaElement && !HTMLMediaElement.prototype.__rnNoAv1) {
    var canPlay = HTMLMediaElement.prototype.canPlayType;
    HTMLMediaElement.prototype.canPlayType = function(t) { return blocked.test(t) ? '' : canPlay.call(this, t); };
    HTMLMediaElement.prototype.__rnNoAv1 = true;
  }
})();
`;

/**
 * Android, after load (always the live YouTube document): start playback through YouTube's
 * player API instead of relying on the racy early script. If the AV1 block came too late,
 * reload the video so YouTube picks its format again.
 */
function buildAndroidKickJs(videoId: string): string {
  return `
(function() {
  if (window.__rnKick || document.readyState === 'loading') return;
  window.__rnKick = true;
  var reloadForCodec = !window.__rnNoAv1Early;
  var tries = 0;
  function kick() {
    var mp = document.getElementById('movie_player');
    if (!mp || typeof mp.playVideo !== 'function') {
      if (++tries < 100) setTimeout(kick, 100);
      return;
    }
    try { mp.mute(); } catch (e) {}
    try { mp.setPlaybackQualityRange && mp.setPlaybackQualityRange('hd1080', 'hd1080'); } catch (e) {}
    window.ReactNativeWebView && window.ReactNativeWebView.postMessage('${TRAILER_MESSAGE.READY}');
    // The <video> 'playing' event may have fired before any listener was attached
    try {
      mp.addEventListener('onStateChange', function(s) {
        if ((s && s.data !== undefined ? s.data : s) === 1) window.__rnSendPlaying();
      });
    } catch (e) {}
    if (reloadForCodec) {
      // Reported via onStateChange once the reloaded video plays (avoids reveal → restart)
      try { mp.loadVideoById({ videoId: '${videoId}', startSeconds: ${START_SECONDS} }); return; } catch (e) {}
    }
    try {
      if (mp.getPlayerState && mp.getPlayerState() === 1) window.__rnSendPlaying();
      else mp.playVideo();
    } catch (e) {}
  }
  kick();
})();
`;
}

/**
 * Both platforms:
 * - hides everything on the page except the <video> (YouTube's controls, title bar, watermark,
 *   and the browser's native media controls)
 * - reports to RN as soon as frames are playing
 * - loops back to START_SECONDS when the video ends
 */
const PLAYER_SETUP_JS = `
(function() {
  if (window.__rnTrailerInit) return;
  window.__rnTrailerInit = true;
  // visibility is inherited, but a child can opt back in → only the <video> stays visible
  var css =
    'html, body, body * { visibility: hidden !important; background: #000 !important; }' +
    'video { visibility: visible !important; pointer-events: none !important; }' +
    'video::-webkit-media-controls, video::-webkit-media-controls-panel,' +
    'video::-webkit-media-controls-play-button,' +
    'video::-webkit-media-controls-start-playback-button,' +
    'video::-webkit-media-controls-overlay-play-button,' +
    'video::-webkit-media-controls-enclosure { display: none !important; -webkit-appearance: none; }';
  function ensureStyle() {
    try {
      var root = document.head || document.documentElement;
      if (!root) return; // too early — the observer / interval retry
      if (document.getElementById('__rn_hide_ui')) return;
      var style = document.createElement('style');
      style.id = '__rn_hide_ui';
      style.textContent = css;
      root.appendChild(style);
    } catch (e) {}
  }
  ensureStyle();
  try {
    new MutationObserver(ensureStyle).observe(document, { childList: true, subtree: true });
  } catch (e) {}
  setInterval(function() {
    ensureStyle();
    try {
      var vids = document.querySelectorAll('video');
      for (var i = 0; i < vids.length; i++) {
        if (vids[i].controls) vids[i].controls = false;
        if (!vids[i].disableRemotePlayback) vids[i].disableRemotePlayback = true;
      }
    } catch (e) {}
  }, 300);

  // Media events don't bubble, but capture-phase listeners on document still see them,
  // even if YouTube swaps the <video> element during start-up.
  document.addEventListener('playing', function(e) {
    if (e.target && e.target.tagName === 'VIDEO') window.__rnSendPlaying();
  }, true);
  document.addEventListener('ended', function(e) {
    var v = e.target;
    if (!v || v.tagName !== 'VIDEO') return;
    v.currentTime = ${START_SECONDS};
    v.play();
  }, true);

  // Autoplay fallback. play()/playVideo() are idempotent; the play button toggles, so it's
  // pressed at most once, and only if the stream never initialised.
  var clicked = false;
  var tries = 0;
  function hook() {
    if (window.__rnPlayingSent) return;
    var v = document.querySelector('video');
    if (!v) { setTimeout(hook, 100); return; }
    v.muted = true;
    v.setAttribute('playsinline', '');
    if (!v.paused && v.readyState > 2) { window.__rnSendPlaying(); return; }
    tries++;
    if (v.paused) {
      var mp = document.getElementById('movie_player');
      if (mp && typeof mp.playVideo === 'function') { try { mp.playVideo(); } catch (e) {} }
      v.play().catch(function() {});
      if (!clicked && tries >= 4 && v.readyState === 0) {
        var btn = document.querySelector('.ytp-large-play-button, .ytp-cued-thumbnail-overlay');
        if (btn) { clicked = true; btn.click(); }
      }
    }
    setTimeout(hook, 500);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', hook);
  else hook();
})();
`;

/** Script injected into the YouTube embed page (both before and after content load). */
export function buildInjectedJs(videoId: string): string {
  const androidJs = IS_ANDROID ? ANDROID_BLOCK_AV1_JS + buildAndroidKickJs(videoId) : '';
  return `${SEND_PLAYING_JS}${androidJs}${PLAYER_SETUP_JS}\ntrue;`;
}
