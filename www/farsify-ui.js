/* ============================================================
   FARSIFY UI ENGINE FOR CINEMA PLUS (Vanilla JS / RTL-First)
   Adapted from mmdju/farsify components for 60fps Android WebView:
   - toFaDigits / Persian typography helpers
   - LatticeLoader (3x3 luminous geometric loader + skeletons)
   - ToastStack (RTL stacked notifications)
   - BottomDock (sliding spring active pill)
   - RubberSegment (elastic sliding segment indicator)
   - SquishSwitch (tactile spring toggle switches)
   - CardGlow & SpecularSheen (delegated pointer/touch lighting)
   - GlassConfirm (native-feel RTL confirmation sheet)
   ============================================================ */

(function (global) {
  'use strict';

  const FA_DIGITS = ['۰', '۱', '۲', '۳', '۴', '۵', '۶', '۷', '۸', '۹'];

  function toFaDigits(input) {
    return String(input ?? '').replace(/\d/g, (d) => FA_DIGITS[Number(d)]);
  }

  function isHapticsEnabled() {
    return localStorage.getItem('cp_pref_haptics') !== 'false';
  }

  function isMotionEnabled() {
    return localStorage.getItem('cp_pref_motion') !== 'false';
  }

  function haptic() {
    if (!isHapticsEnabled()) return;
    try {
      if (window.AndroidBridge?.vibrate) window.AndroidBridge.vibrate();
    } catch (e) {}
  }

  function applyMotionPref() {
    const enabled = isMotionEnabled();
    document.documentElement.dataset.reducedMotion = enabled ? 'false' : 'true';
  }

  /* ----------------------------------------------------------
     1. LATTICE LOADER (adapted from farsify/components/lattice-loader)
     ---------------------------------------------------------- */
  // 3x3 snake phase delays (ms) for organic glowing geometric pulse
  const LATTICE_DELAYS = [0, 96, 192, 672, 768, 288, 576, 480, 384];

  function latticeLoaderHTML(label = 'در حال بارگذاری...', size = 'md') {
    const cells = LATTICE_DELAYS.map(
      (delay) =>
        `<span class="lattice-loader__cell" style="animation-delay:${delay}ms"></span>`
    ).join('');
    return `
      <div class="lattice-loader lattice-loader--${size}" data-status="working" data-glow="true" role="status" aria-live="polite">
        <span class="lattice-loader__grid" aria-hidden="true">
          <span class="lattice-loader__layer lattice-loader__run">${cells}</span>
        </span>
        <span class="lattice-loader__label">
          <span class="lattice-loader__text" data-active="true">${label}</span>
        </span>
      </div>
    `;
  }

  function renderGridSkeleton(targetEl, label = 'در حال اتصال به سرور اصلی...', count = 9) {
    if (!targetEl) return;
    const cards = Array.from({ length: count }, (_, i) => `
      <div class="skeleton-card" style="--sk-delay:${i * 45}ms">
        <div class="skeleton-poster"></div>
        <div class="skeleton-meta">
          <div class="skeleton-line skeleton-line--lg"></div>
          <div class="skeleton-line skeleton-line--sm"></div>
        </div>
      </div>
    `).join('');
    targetEl.innerHTML = `
      <div class="grid-loader-banner">${latticeLoaderHTML(label, 'md')}</div>
      ${cards}
    `;
  }

  /* ----------------------------------------------------------
     2. TOAST STACK (adapted from farsify/components/toast-stack)
     ---------------------------------------------------------- */
  const TOAST_ICONS = {
    success: '<svg class="icon-svg" viewBox="0 0 24 24"><polyline points="20 6 9 17 4 12"/></svg>',
    error: '<svg class="icon-svg" viewBox="0 0 24 24"><circle cx="12" cy="12" r="10"/><line x1="15" y1="9" x2="9" y2="15"/><line x1="9" y1="9" x2="15" y2="15"/></svg>',
    warning: '<svg class="icon-svg" viewBox="0 0 24 24"><path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/></svg>',
    info: '<svg class="icon-svg" viewBox="0 0 24 24"><circle cx="12" cy="12" r="10"/><line x1="12" y1="16" x2="12" y2="12"/><line x1="12" y1="8" x2="12.01" y2="8"/></svg>'
  };

  let toastItems = [];
  let toastUid = 0;

  function ensureToastContainer() {
    let el = document.getElementById('farsifyToastStack');
    if (!el) {
      el = document.createElement('div');
      el.id = 'farsifyToastStack';
      el.className = 'tst-stack';
      el.setAttribute('aria-live', 'polite');
      document.body.appendChild(el);
    }
    return el;
  }

  function layoutToasts() {
    const container = ensureToastContainer();
    const visible = toastItems.slice(0, 3);
    visible.forEach((item, idx) => {
      const node = item.el;
      if (!node) return;
      node.dataset.front = idx === 0 ? 'true' : 'false';
      const scale = 1 - idx * 0.05;
      const y = idx * 10;
      const opacity = idx === 0 ? 1 : idx === 1 ? 0.84 : 0.62;
      node.style.zIndex = String(20 - idx);
      node.style.transform = `translate3d(0, ${y}px, 0) scale(${scale})`;
      node.style.opacity = String(opacity);
      node.style.pointerEvents = idx === 0 ? 'auto' : 'none';
    });
    if (toastItems.length === 0) {
      container.classList.remove('has-toasts');
    } else {
      container.classList.add('has-toasts');
    }
  }

  function dismissToast(id) {
    const idx = toastItems.findIndex((t) => t.id === id);
    if (idx === -1) return;
    const item = toastItems[idx];
    clearTimeout(item.timer);
    toastItems.splice(idx, 1);
    if (item.el) {
      item.el.classList.add('tst-exit');
      setTimeout(() => item.el.remove(), 240);
    }
    layoutToasts();
  }

  function showToast(title, subtitle = '', kind = 'info', duration = 2600) {
    const container = ensureToastContainer();
    const id = ++toastUid;

    const el = document.createElement('div');
    el.className = 'tst-toast';
    el.dataset.kind = kind;
    el.innerHTML = `
      <span class="tst-icon">${TOAST_ICONS[kind] || TOAST_ICONS.info}</span>
      <div class="tst-text">
        <b>${title}</b>
        ${subtitle ? `<span>${subtitle}</span>` : ''}
      </div>
      <button type="button" class="tst-x" aria-label="بستن">
        <svg class="icon-svg" viewBox="0 0 24 24"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
      </button>
    `;
    el.querySelector('.tst-x').addEventListener('click', () => dismissToast(id));

    el.style.transform = 'translate3d(0, -18px, 0) scale(0.94)';
    el.style.opacity = '0';
    container.prepend(el);

    // Keep max 3 active
    while (toastItems.length >= 3) {
      const oldest = toastItems.pop();
      clearTimeout(oldest.timer);
      oldest.el?.remove();
    }

    const timer = setTimeout(() => dismissToast(id), duration);
    toastItems.unshift({ id, el, timer });

    requestAnimationFrame(() => {
      requestAnimationFrame(() => layoutToasts());
    });
    return id;
  }

  /* ----------------------------------------------------------
     3. BOTTOM DOCK SLIDING INDICATOR (GooeyNav / BottomMenu feel)
     ---------------------------------------------------------- */
  function updateBottomDock(instant = false) {
    const nav = document.querySelector('.bottom-nav');
    const pill = document.getElementById('navDockIndicator');
    const active = nav?.querySelector('.nav-item.active');
    if (!nav || !pill || !active) return;

    const navRect = nav.getBoundingClientRect();
    const itemRect = active.getBoundingClientRect();
    const x = itemRect.left - navRect.left;
    const w = itemRect.width;

    if (instant) {
      pill.style.transition = 'none';
    } else {
      pill.style.transition = '';
    }
    pill.style.width = `${w}px`;
    pill.style.transform = `translate3d(${x}px, 0, 0)`;
    pill.style.opacity = '1';

    if (instant) {
      pill.getBoundingClientRect();
      pill.style.transition = '';
    }
  }

  /* ----------------------------------------------------------
     4. RUBBER SEGMENT CONTROLLER (farsify/components/rubber-segment)
     ---------------------------------------------------------- */
  function updateRubberSegment(container, instant = false) {
    if (!container) return;
    const thumb = container.querySelector('.rs-thumb');
    const active = container.querySelector('.rs-item.active, .rs-item[aria-checked="true"]');
    if (!thumb || !active) return;

    const rect = container.getBoundingClientRect();
    const aRect = active.getBoundingClientRect();
    if (rect.width === 0 || aRect.width === 0) return;

    const x = aRect.left - rect.left + container.scrollLeft;
    const w = aRect.width;

    if (instant) thumb.style.transition = 'none';
    else thumb.style.transition = '';

    thumb.style.width = `${w}px`;
    thumb.style.transform = `translate3d(${x}px, 0, 0)`;
    thumb.style.opacity = '1';

    if (instant) {
      thumb.getBoundingClientRect();
      thumb.style.transition = '';
    }
  }

  function initRubberSegments() {
    document.querySelectorAll('[data-rubber-segment]').forEach((seg) => {
      updateRubberSegment(seg, true);
    });
  }

  /* ----------------------------------------------------------
     5. SQUISH SWITCHES (farsify/components/squish-switch)
     ---------------------------------------------------------- */
  function syncSquishSwitch(btn, checked) {
    if (!btn) return;
    btn.setAttribute('aria-checked', checked ? 'true' : 'false');
    if (checked) btn.setAttribute('data-on', '');
    else btn.removeAttribute('data-on');
  }

  function initSquishSwitches() {
    const hapticsBtn = document.getElementById('switchHaptics');
    const motionBtn = document.getElementById('switchMotion');

    syncSquishSwitch(hapticsBtn, isHapticsEnabled());
    syncSquishSwitch(motionBtn, isMotionEnabled());

    if (hapticsBtn && !hapticsBtn.dataset.bound) {
      hapticsBtn.dataset.bound = '1';
      hapticsBtn.addEventListener('click', () => {
        const next = !isHapticsEnabled();
        localStorage.setItem('cp_pref_haptics', String(next));
        syncSquishSwitch(hapticsBtn, next);
        if (next) haptic();
        showToast(next ? 'بازخورد لمسی فعال شد' : 'بازخورد لمسی غیرفعال شد', '', 'info', 1800);
      });
    }

    if (motionBtn && !motionBtn.dataset.bound) {
      motionBtn.dataset.bound = '1';
      motionBtn.addEventListener('click', () => {
        const next = !isMotionEnabled();
        localStorage.setItem('cp_pref_motion', String(next));
        syncSquishSwitch(motionBtn, next);
        applyMotionPref();
        haptic();
        showToast(
          next ? 'افکت‌های نوری و انیمیشن فعال شد' : 'حالت صرفه‌جویی مصرف باتری فعال شد',
          '',
          'info',
          2000
        );
      });
    }
  }

  /* ----------------------------------------------------------
     6. DYNAMIC HUB AMBIENT AURA
     ---------------------------------------------------------- */
  function setActiveHubTheme(hubId) {
    document.body.dataset.hub = hubId || 'almas';
  }

  /* ----------------------------------------------------------
     7. DELEGATED SPECULAR POINTER / TOUCH GLOW (MagicBento / Specular)
     ---------------------------------------------------------- */
  function initPointerLighting() {
    let activeCard = null;

    const updateGlow = (target, clientX, clientY) => {
      if (!isMotionEnabled()) return;
      const card = target.closest('.movie-card, .hub-pill, .shelf-card, .btn-specular, .settings-card');
      if (!card) return;
      const rect = card.getBoundingClientRect();
      const x = clientX - rect.left;
      const y = clientY - rect.top;
      card.style.setProperty('--mx', `${x}px`);
      card.style.setProperty('--my', `${y}px`);
      card.classList.add('is-lit');
      if (activeCard && activeCard !== card) {
        activeCard.classList.remove('is-lit');
      }
      activeCard = card;
    };

    document.addEventListener(
      'pointerdown',
      (e) => {
        if (e.pointerType === 'mouse') {
          updateGlow(e.target, e.clientX, e.clientY);
        }
        const pressable = e.target.closest('.movie-card, .hub-pill, .genre-chip, .nav-item, .action-btn, .q-btn, .ep-btn, .rs-item');
        if (pressable) haptic();
      },
      { passive: true }
    );

    document.addEventListener(
      'pointermove',
      (e) => {
        if (e.pointerType === 'mouse') {
          updateGlow(e.target, e.clientX, e.clientY);
        }
      },
      { passive: true }
    );

    const clearLit = () => {
      if (activeCard) {
        const ref = activeCard;
        setTimeout(() => ref.classList.remove('is-lit'), 260);
        activeCard = null;
      }
    };

    document.addEventListener('pointerup', clearLit, { passive: true });
    document.addEventListener('pointercancel', clearLit, { passive: true });
  }

  /* ----------------------------------------------------------
     8. NATIVE-FEEL FARSIFY GLASS CONFIRM DIALOG
     ---------------------------------------------------------- */
  let confirmResolve = null;

  function showConfirm({ title, body, confirmText = 'تأیید', cancelText = 'انصراف', danger = false }) {
    return new Promise((resolve) => {
      confirmResolve = resolve;
      const modal = document.getElementById('farsifyConfirmModal');
      if (!modal) {
        resolve(window.confirm(body || title));
        return;
      }
      document.getElementById('confirmModalTitle').textContent = title || 'تأیید عملیات';
      document.getElementById('confirmModalBody').textContent = body || '';
      const okBtn = document.getElementById('confirmModalOk');
      const cancelBtn = document.getElementById('confirmModalCancel');
      okBtn.textContent = confirmText;
      cancelBtn.textContent = cancelText;
      okBtn.classList.toggle('is-danger', !!danger);

      modal.classList.add('active');
      okBtn.onclick = () => closeConfirm(true);
      cancelBtn.onclick = () => closeConfirm(false);
    });
  }

  function closeConfirm(result) {
    const modal = document.getElementById('farsifyConfirmModal');
    if (modal) modal.classList.remove('active');
    if (confirmResolve) {
      const fn = confirmResolve;
      confirmResolve = null;
      fn(result);
    }
  }

  /* ----------------------------------------------------------
     9. WATCHLIST POP ANIMATION (PulseHeart / SaveButton feel)
     ---------------------------------------------------------- */
  function animateSaveButton(btn) {
    if (!btn) return;
    btn.classList.remove('is-popping');
    void btn.offsetWidth;
    btn.classList.add('is-popping');
    setTimeout(() => btn.classList.remove('is-popping'), 480);
  }

  /* ----------------------------------------------------------
     10. DESKTOP KEYBOARD SHORTCUTS & ELECTRON TOAST BRIDGE
     ---------------------------------------------------------- */
  function initDesktopBridge() {
    window.addEventListener('cp-desktop-toast', (e) => {
      const d = e.detail || {};
      if (d.title) showToast(d.title, d.sub || '', d.kind || 'info', d.duration || 2600);
    });

    window.addEventListener('keydown', (e) => {
      const tag = (e.target && e.target.tagName) || '';
      const isInput = tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT';

      if (e.key === 'Escape') {
        const confirmEl = document.getElementById('farsifyConfirmModal');
        if (confirmEl?.classList.contains('active')) {
          closeConfirm(false);
          return;
        }
        const subModal = document.getElementById('subModal');
        if (subModal?.classList.contains('active') && typeof window.closeSubModal === 'function') {
          window.closeSubModal();
          return;
        }
        const audioModal = document.getElementById('audioModal');
        if (audioModal?.classList.contains('active') && typeof window.closeAudioModal === 'function') {
          window.closeAudioModal();
          return;
        }
        const player = document.getElementById('playerModal');
        if (player?.classList.contains('active') && typeof window.closePlayer === 'function') {
          window.closePlayer();
          return;
        }
        const sheet = document.getElementById('detailsSheet');
        if (sheet?.classList.contains('active') && typeof window.closeDetails === 'function') {
          window.closeDetails();
          return;
        }
        return;
      }

      if (isInput) return;

      const player = document.getElementById('playerModal');
      if (!player || !player.classList.contains('active')) return;
      const video = document.getElementById('mainVideoPlayer');
      if (!video) return;

      if (e.code === 'Space' || e.key === 'k' || e.key === 'K') {
        e.preventDefault();
        if (typeof window.togglePlayPause === 'function') window.togglePlayPause();
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        if (typeof window.seekRelative === 'function') window.seekRelative(10);
        if (typeof window.showSeekRipple === 'function') window.showSeekRipple('right');
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        if (typeof window.seekRelative === 'function') window.seekRelative(-10);
        if (typeof window.showSeekRipple === 'function') window.showSeekRipple('left');
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        video.volume = Math.min(1, Number((video.volume + 0.1).toFixed(2)));
        showToast(`صدا: ${toFaDigits(Math.round(video.volume * 100))}٪`, '', 'info', 1200);
      } else if (e.key === 'ArrowDown') {
        e.preventDefault();
        video.volume = Math.max(0, Number((video.volume - 0.1).toFixed(2)));
        showToast(`صدا: ${toFaDigits(Math.round(video.volume * 100))}٪`, '', 'info', 1200);
      } else if (e.key === 'm' || e.key === 'M') {
        e.preventDefault();
        video.muted = !video.muted;
        showToast(video.muted ? 'صدا قطع شد' : 'صدا وصل شد', '', 'info', 1200);
      } else if (e.key === 'f' || e.key === 'F') {
        e.preventDefault();
        if (typeof window.toggleFullscreenMode === 'function') window.toggleFullscreenMode();
      }
    });
  }

  /* ----------------------------------------------------------
     INIT
     ---------------------------------------------------------- */
  function init() {
    applyMotionPref();
    initPointerLighting();
    initSquishSwitches();
    initDesktopBridge();
    requestAnimationFrame(() => {
      updateBottomDock(true);
      initRubberSegments();
    });
    window.addEventListener('resize', () => {
      updateBottomDock(true);
      initRubberSegments();
    });
    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(() => {
        updateBottomDock(true);
        initRubberSegments();
      });
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }

  global.Farsify = {
    toFaDigits,
    haptic,
    latticeLoaderHTML,
    renderGridSkeleton,
    toast: showToast,
    dismissToast,
    updateBottomDock,
    updateRubberSegment,
    initRubberSegments,
    setActiveHubTheme,
    confirm: showConfirm,
    closeConfirm,
    animateSaveButton
  };
})(window);
