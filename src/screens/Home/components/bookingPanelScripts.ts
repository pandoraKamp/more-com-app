const ISOLATION_CSS =
  '#EventPage{display:none!important}' +
  '#ArtistsWidget{display:none!important}' +
  '#eventContainer>*:not(#workspace){display:none!important}' +
  '#workspace{display:block!important;margin:0!important;padding:0!important}' +
  '#ui-page>*:not(.fwr-md-down){display:none!important}' +
  '#ui-wrap,#ui-page,.fwr-md-down,#main-wrapper,#main,#eventContainer{' +
  'padding:0!important;margin:0!important;min-height:0!important;background:#fff!important}';

/**
 * Injected before content loads.
 * 1. Intercepts document.querySelector so event-page.js / artists-widget.js get
 *    null mount targets and never render.
 * 2. Injects isolation CSS as early as possible (belt-and-suspenders).
 */
export const ISOLATION_SCRIPT = `
(function(){
  var _qs = Document.prototype.querySelector;
  var BLOCKED = ['#EventPage','#ArtistsWidget'];
  Document.prototype.querySelector = function(sel) {
    if (BLOCKED.indexOf(sel) !== -1) return null;
    return _qs.call(this, sel);
  };
  var s = document.createElement('style');
  s.id = '__bps__';
  s.textContent = '${ISOLATION_CSS}';
  (document.head || document.documentElement).appendChild(s);
  document.addEventListener('DOMContentLoaded', function() {
    if (!document.getElementById('__bps__')) document.head.appendChild(s);
  });
  true;
})();`;

/** MutationObserver safety net: re-hides if anything shows #EventPage / #ArtistsWidget. */
export const MUTATION_OBSERVER_SCRIPT = `
(function(){
  var obs = new MutationObserver(function() {
    var ep = document.getElementById('EventPage');
    if (ep && ep.style.display !== 'none') ep.style.setProperty('display','none','important');
    var aw = document.getElementById('ArtistsWidget');
    if (aw && aw.style.display !== 'none') aw.style.setProperty('display','none','important');
  });
  function start() {
    obs.observe(document.documentElement, {
      childList: true, subtree: true, attributes: true, attributeFilter: ['style','class']
    });
  }
  if (document.body) start();
  else document.addEventListener('DOMContentLoaded', start);
  true;
})();`;

/**
 * Fallback isolation for pages that don't have the #workspace/#eventContainer
 * structure. Finds .bookingpanelcontainer and hides all its ancestor siblings
 * so only the booking panel remains visible.
 */
export const FALLBACK_ISOLATION_SCRIPT = `
(function(){
  function log(msg) {
    try { window.ReactNativeWebView.postMessage(JSON.stringify({ type: 'log', value: msg })); } catch(e) {}
  }
  function applyFallbackIsolation() {
    var hasWorkspace = !!document.getElementById('workspace');
    var hasBPC = !!document.querySelector('.bookingpanelcontainer');
    log('[BookingPanel] DOM check — #workspace: ' + hasWorkspace + ', .bookingpanelcontainer: ' + hasBPC
      + ', body.id: ' + (document.body ? document.body.id : 'no-body')
      + ', readyState: ' + document.readyState
      + ', url: ' + window.location.href);
    if (hasWorkspace) {
      var ws = document.getElementById('workspace');
      var el = ws;
      var depth = 0;
      while (el && el !== document.body) {
        var parent = el.parentElement;
        if (parent) {
          for (var i = 0; i < parent.children.length; i++) {
            var child = parent.children[i];
            if (child !== el) child.style.setProperty('display','none','important');
          }
        }
        el = parent;
        depth++;
      }
      if (ws) ws.style.removeProperty('display');
      log('[BookingPanel] #workspace isolation applied (' + depth + ' levels)');
      return;
    }
    var target = document.querySelector('.bookingpanelcontainer');
    if (!target) {
      log('[BookingPanel] FALLBACK: .bookingpanelcontainer not found — dumping top-level body children ids/classes: '
        + Array.prototype.slice.call(document.body ? document.body.children : []).map(function(c){ return (c.id||'') + '.' + c.className.split(' ').join('.'); }).join(', '));
      return;
    }
    log('[BookingPanel] FALLBACK: applying .bookingpanelcontainer isolation');
    var el = target;
    var depth = 0;
    while (el && el !== document.body) {
      var parent = el.parentElement;
      if (parent) {
        var hidden = [];
        for (var i = 0; i < parent.children.length; i++) {
          var child = parent.children[i];
          if (child !== el) {
            child.style.setProperty('display','none','important');
            hidden.push((child.id||'') + '.' + child.className.split(' ')[0]);
          }
        }
        if (hidden.length) log('[BookingPanel] FALLBACK depth ' + depth + ': hid siblings: ' + hidden.join(', '));
      }
      el = parent;
      depth++;
    }
    target.style.removeProperty('display');
    log('[BookingPanel] FALLBACK: isolation complete');
  }
  if (document.readyState === 'complete') applyFallbackIsolation();
  else window.addEventListener('load', applyFallbackIsolation);
  true;
})();`;

/**
 * Reports the rendered height of #workspace (or .bookingpanelcontainer as
 * fallback) via ResizeObserver so the container shrinks and grows accurately
 * as the booking flow changes steps.
 */
export const HEIGHT_REPORTER_SCRIPT = `
(function(){
  function observe() {
    var el = document.getElementById('workspace') || document.querySelector('.bookingpanelcontainer');
    if (!el) return;
    new ResizeObserver(function(entries) {
      var h = entries[0].contentRect.height;
      window.ReactNativeWebView.postMessage(JSON.stringify({ type: 'height', value: h }));
    }).observe(el);
  }
  if (document.readyState === 'complete') observe();
  else window.addEventListener('load', observe);
  true;
})();`;

/**
 * Watches for:
 *   - .modal-content (ticket selection modal)
 *   - iframe.mfp-iframe (Magnific Popup map)
 * When either becomes visible, posts { type: 'modal_open', offsetTop, height } to RN.
 */
export const MODAL_OBSERVER_SCRIPT = `
(function(){
  function isVisible(el) {
    if (!el) return false;
    var style = window.getComputedStyle(el);
    return style.display !== 'none' && style.visibility !== 'hidden' && el.offsetHeight > 0;
  }
  function notify(el) {
    var rect = el.getBoundingClientRect();
    window.ReactNativeWebView.postMessage(JSON.stringify({ type: 'modal_open', offsetTop: rect.top, height: rect.height }));
  }
  var visibleModal = null;
  var mapShown = false;
  new MutationObserver(function() {
    var modals = document.querySelectorAll('.modal-content');
    var modal = null;
    for (var i = 0; i < modals.length; i++) {
      if (isVisible(modals[i])) { modal = modals[i]; break; }
    }
    if (modal && modal !== visibleModal) { visibleModal = modal; notify(modal); }
    else if (!modal && visibleModal) { visibleModal = null; }

    var mapIframe = document.querySelector('iframe.mfp-iframe');
    if (mapIframe && !mapShown) { mapShown = true; notify(mapIframe); }
    else if (!mapIframe && mapShown) { mapShown = false; }
  }).observe(document.documentElement, { childList: true, subtree: true, attributes: true, attributeFilter: ['style', 'class'] });
  true;
})();`;

export const POST_LOAD_SCRIPT = FALLBACK_ISOLATION_SCRIPT + MUTATION_OBSERVER_SCRIPT + HEIGHT_REPORTER_SCRIPT + MODAL_OBSERVER_SCRIPT;
