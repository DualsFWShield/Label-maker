/**
 * dfws-bridge.js — DFWS-Core Integration Bridge for DFWLabel
 * Wires DFWSEngine, DFWSShell, Liquid Glass refraction, sliding nav pill,
 * Appearance settings modal, and Ecosystem App Switcher.
 */

const CDN_BASE = (typeof window !== 'undefined' && window.__DFWS_CDN_BASE__)
  ? String(window.__DFWS_CDN_BASE__).replace(/\/+$/, '')
  : 'https://ui.dualsfwshield.be/DFWS-Core';

function syncThemeColorMeta() {
  const meta = document.querySelector('meta[name="theme-color"]');
  if (!meta) return;
  const bg = getComputedStyle(document.documentElement).getPropertyValue('--dfws-bg').trim();
  if (bg) meta.setAttribute('content', bg);
}

try {
  const [{ DFWSEngine }, { DFWSShell }] = await Promise.all([
    import(`${CDN_BASE}/js/dfws-engine.js`),
    import(`${CDN_BASE}/js/dfws-shell.js`)
  ]);

  DFWSEngine.init({
    appId: 'dfwlabel',
    defaultStyle: 'liquid-glass',
    defaultPreset: 'iris-void',
    syncHubUrl: `${CDN_BASE}/sync-hub.html`
  });

  DFWSShell.init({
    appId: 'dfwlabel',
    registryUrl: `${CDN_BASE}/apps-registry.json`
  });

  syncThemeColorMeta();
  DFWSEngine.onChange(() => {
    syncThemeColorMeta();
    DFWSShell.syncAllSlidingPills();
  });

  // Top-level chrome & floating controls only (no glass-on-glass for .header-nav inside #app-header)
  DFWSEngine.registerGlassTargets([
    { selector: '#app-header', kind: 'topbar', depth: 11, strength: 56, chromaticAberration: 3, blur: 2.5, saturate: 1.78, brightness: 1.06 },
    { selector: '.zoom-indicator', kind: 'pill', depth: 9, strength: 44, chromaticAberration: 2, blur: 2.5, saturate: 1.78, brightness: 1.06 },
    { selector: '#export-modal', kind: 'modal', depth: 14, strength: 62, chromaticAberration: 3, blur: 3.5, saturate: 1.8, brightness: 1.05 },
    { selector: '#dialog-modal', kind: 'modal', depth: 14, strength: 62, chromaticAberration: 3, blur: 3.5, saturate: 1.8, brightness: 1.05 }
  ]);

  const headerNav = document.querySelector('.header-nav');
  if (headerNav) {
    DFWSShell.attachSlidingPill(headerNav, {
      itemSelector: 'button[data-view]',
      activeClass: 'active',
      pillClass: 'dfws-sliding-pill'
    });

    const navObserver = new MutationObserver(() => {
      DFWSShell.syncAllSlidingPills();
    });
    navObserver.observe(headerNav, {
      subtree: true,
      attributes: true,
      attributeFilter: ['class']
    });
  }

  window.addEventListener('resize', () => DFWSShell.syncAllSlidingPills());

  const switcherBtn = document.getElementById('btn-dfwlabel-switcher');
  if (switcherBtn) {
    switcherBtn.innerHTML = DFWSShell.SWITCHER_ICON_SVG;
    switcherBtn.addEventListener('click', () => DFWSShell.openAppSwitcher());
  }

  document.getElementById('btn-dfwlabel-appearance')?.addEventListener('click', () => {
    const host = document.createElement('div');
    DFWSEngine.renderSettingsPanel(host, {
      onToast: (msg, type) => DFWSShell.toast(msg, { type })
    });
    DFWSShell.openModal({
      title: 'Appearance & DFWS Theme',
      size: 'lg',
      content: host,
      footer: '<button type="button" class="dfws-btn dfws-btn--primary dfws-btn--sm" data-dfws-modal-close>Close</button>'
    });
  });
} catch (err) {
  console.warn('[DFWLabel] DFWS-Core unavailable (offline fallback active):', err);
}
