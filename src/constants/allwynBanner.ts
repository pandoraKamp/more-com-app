import { Easing } from 'react-native';

// Landing page the feelings open: one page, each feeling has its own section (#feel-<feeling>)
export const ALLWYN_LANDING_PATH = '/tickets/feel-it-all/';
export const ALLWYN_FEELING_KEYS = ['curiosity', 'anticipation', 'joy', 'surprise'];

// Analytics (banner_view / banner_click)
export const ALLWYN_SECTION_NAME = 'allwyn_banner';
export const ALLWYN_BANNER_NAME = 'Allwyn Home of all feelings';

export const ALLWYN_COLORS = {
  blue: '#00A1DD',
  blueTransparent: 'rgba(0,161,221,0)',
  teal: '#1D4757',
  pill: 'rgba(255,255,255,0.16)',
  pillBorder: 'rgba(255,255,255,0.4)',
  pillShadow: '#0D2832',
};

// The banner is designed on a 620-wide canvas and scaled to the screen width.
export const ALLWYN_DESIGN_WIDTH = 620;

// Reel geometry
export const REEL_FEELINGS = ALLWYN_FEELING_KEYS.length;
export const REEL_COPIES = 6; // copies of the feelings in the reel, so it can spin and scroll endlessly
export const REEL_HOME = 4 * REEL_FEELINGS; // reel index of the first feeling in the copy we rest on
export const REEL_ROW = 72; // pill height + vertical margins (design px)
export const REEL_BASE = 19; // offset of the selected row inside the window (design px)
export const REEL_WINDOW = 235; // visible window: three whole feelings, the third one softer
// While the reel moves, feelings fade in at the top and fade out at the bottom instead of being cut off
export const REEL_FADE_TOP = 16;
export const REEL_FADE_BOTTOM_START = 190;

// Reel animations
export const REEL_SNAP_DURATION = 420;
export const REEL_SNAP_EASING = Easing.bezier(0.22, 0.9, 0.25, 1);
export const REEL_SPIN_DURATION = 2100;
export const REEL_SPIN_EASING = Easing.bezier(0.12, 0.62, 0.18, 1);
export const REEL_SPIN_TURNS = 3; // full turns of the feelings before landing on the first one
export const REEL_TAP_FEEDBACK_DURATION = 160; // the tapped pill shrinks for this long before the landing page opens
export const REEL_DRAG_THRESHOLD = 4; // px of movement before a touch counts as a drag

// Spin when the banner comes into view
export const VISIBILITY_POLL_INTERVAL = 250;
export const VISIBILITY_SPIN_RATIO = 0.35;
// The banner only counts as gone (and spins again when it comes back) after this many checks in a row
// fully off screen, so a reading taken while Home's layout settles doesn't trigger a second spin
export const VISIBILITY_AWAY_POLLS = 3;

// Floating icon
export const ICON_BOB_DURATION = 1600;
export const ICON_BOB_DISTANCE = 7; // design px
