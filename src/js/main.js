
'use strict';

// ======================================================
// GREY WOLF — MAIN JAVASCRIPT
// ======================================================


// ======================================================
// 1. INITIALIZATION
// ======================================================

function initGreyWolf() {
  initNavigation();
  initAnchorNavigation();
  initTodayStatus();
  initGallery();
  initPricing();
  initRules();
  initRevealAnimations();
  initRulesRedirect();
}


// ======================================================
// 2. NAVIGATION — MOBILE MENU
// ======================================================

function initNavigation() {
  const burger = document.querySelector('.header__burger');
  const nav = document.querySelector('.header__nav');
  const closeBtn = document.querySelector('.header__panel-close');

  if (!burger || !nav) return;

  const isMobile = () =>
    window.matchMedia
      ? window.matchMedia('(max-width: 768px)').matches
      : window.innerWidth <= 768;

  let previousBodyOverflow = '';

  // Synchronize accessibility attributes.
  function syncNavigationState() {
    const isOpen = nav.classList.contains('open');

    burger.setAttribute('aria-expanded', String(isOpen));

    nav.setAttribute(
      'aria-hidden',
      String(isMobile() && !isOpen)
    );

    burger.classList.toggle('open', isOpen);
  }

  // Open menu.
  function openMenu() {
    if (!isMobile()) return;

    if (nav.classList.contains('open')) return;

    previousBodyOverflow = document.body.style.overflow;

    nav.classList.add('open');

    burger.classList.add('open');

    document.body.style.overflow = 'hidden';

    syncNavigationState();

    // Move keyboard focus to the close button.
    requestAnimationFrame(() => {
      if (closeBtn) {
        closeBtn.focus();
      }
    });
  }

  // Close menu.
  function closeMenu(restoreFocus = false) {
    nav.classList.remove('open');

    burger.classList.remove('open');

    document.body.style.overflow = previousBodyOverflow;

    syncNavigationState();

    if (restoreFocus && isMobile()) {
      burger.focus();
    }
  }

  // Initialize menu state.
  syncNavigationState();

  // Burger click.
  burger.addEventListener('click', () => {
    const isOpen = nav.classList.contains('open');

    if (isOpen) {
      closeMenu();
    } else {
      openMenu();
    }
  });

  // Close button click.
  if (closeBtn) {
    closeBtn.addEventListener('click', () => {
      closeMenu(true);
    });
  }

  // Close menu when clicking on the dark overlay.
  nav.addEventListener('click', (event) => {
    if (event.target === nav) {
      closeMenu(true);
    }
  });

  // Escape and keyboard focus management.
  document.addEventListener('keydown', (event) => {
    if (!nav.classList.contains('open')) return;

    // Close with Escape.
    if (event.key === 'Escape') {
      closeMenu(true);
      return;
    }

    // Keep keyboard focus inside the mobile menu.
    if (event.key === 'Tab') {
      const focusableElements = Array.from(
        nav.querySelectorAll(
          'a[href], button:not([disabled]), [tabindex]:not([tabindex="-1"])'
        )
      ).filter(element => element.getClientRects().length > 0);

      if (!focusableElements.length) return;

      const firstElement = focusableElements[0];
      const lastElement = focusableElements[focusableElements.length - 1];

      if (event.shiftKey && document.activeElement === firstElement) {
        event.preventDefault();
        lastElement.focus();
      } else if (
        !event.shiftKey &&
        document.activeElement === lastElement
      ) {
        event.preventDefault();
        firstElement.focus();
      }
    }
  });

  // Handle screen resizing.
  window.addEventListener('resize', () => {
    if (!isMobile() && nav.classList.contains('open')) {
      closeMenu();
    } else {
      syncNavigationState();
    }
  });

  return closeMenu;
}


// ======================================================
// 3. INTERNAL NAVIGATION AND SMOOTH SCROLLING
// ======================================================

function initAnchorNavigation() {
  const header = document.querySelector('.header');

  const reducedMotion = () =>
    window.matchMedia &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  document.addEventListener('click', (event) => {
    const clickedElement =
      event.target instanceof Element
        ? event.target
        : event.target.parentElement;

    const link = clickedElement?.closest('a[href]');

    if (!link) return;

    // Close mobile navigation when clicking a menu link or CTA.
    if (link.closest('.header__nav')) {
      const nav = document.querySelector('.header__nav');

      if (nav) {
        nav.classList.remove('open');
      }

      const burger = document.querySelector('.header__burger');

      if (burger) {
        burger.classList.remove('open');
        burger.setAttribute('aria-expanded', 'false');
      }

      document.body.style.overflow = '';

      if (nav) {
        nav.setAttribute(
          'aria-hidden',
          String(window.matchMedia('(max-width: 768px)').matches)
        );
      }
    }

    const href = link.getAttribute('href');

    if (!href || !href.startsWith('#') || href === '#') return;

    const id = decodeURIComponent(href.slice(1));

    // Preserve the old rules page redirect.
    if (id === 'ruless') {
      event.preventDefault();
      window.location.href = '/ruless.html';
      return;
    }

    const target = document.getElementById(id);

    if (!target) return;

    event.preventDefault();

    // Update the URL without reloading the page.
    if (window.location.hash !== href) {
      history.pushState(null, '', href);
    }

    // Calculate the correct position under fixed header.
    const headerHeight = header
      ? header.getBoundingClientRect().height
      : 0;

    const top = target.id === 'header'
      ? 0
      : window.scrollY +
        target.getBoundingClientRect().top -
        headerHeight -
        12;

    window.scrollTo({
      top: Math.max(0, top),
      behavior: reducedMotion() ? 'auto' : 'smooth'
    });
  });
}


// ======================================================
// 4. TODAY — CURRENT TIME AND GYM STATUS
// ======================================================

function initTodayStatus() {
  const dayEl = document.getElementById('today-day');
  const timeEl = document.getElementById('today-time');
  const statusEl = document.getElementById('today-status');

  const statusDot = document.querySelector('.status-dot');

  // Nothing to update if the contact information is absent.
  if (!dayEl && !timeEl && !statusEl) return;

  const daysUA = [
    'Неділя',
    'Понеділок',
    'Вівторок',
    'Середа',
    'Четвер',
    'П’ятниця',
    'Субота'
  ];

  const weekdayNumbers = {
    Sunday: 0,
    Monday: 1,
    Tuesday: 2,
    Wednesday: 3,
    Thursday: 4,
    Friday: 5,
    Saturday: 6
  };

  // Get Kyiv local time regardless of visitor's timezone.
  function getKyivTime() {
    try {
      const parts = new Intl.DateTimeFormat('en-US', {
        timeZone: 'Europe/Kyiv',
        weekday: 'long',
        hour: '2-digit',
        minute: '2-digit',
        hourCycle: 'h23'
      }).formatToParts(new Date());

      const getPart = (type) =>
        parts.find(part => part.type === type)?.value;

      return {
        day: weekdayNumbers[getPart('weekday')],
        hours: Number(getPart('hour')),
        minutes: Number(getPart('minute'))
      };

    } catch (error) {
      // Fallback to browser's local time.
      const now = new Date();

      return {
        day: now.getDay(),
        hours: now.getHours(),
        minutes: now.getMinutes()
      };
    }
  }

  function updateTodayStatus() {
    const { day, hours, minutes } = getKyivTime();

    const isWeekend = day === 0 || day === 6;

    // Working schedule:
    // Monday-Friday: 08:30-21:00
    // Saturday-Sunday: 10:00-20:00

    const schedule = isWeekend
      ? { open: 10 * 60, close: 20 * 60 }
      : { open: 8 * 60 + 30, close: 21 * 60 };

    const currentMinutes = hours * 60 + minutes;

    const isOpen =
      currentMinutes >= schedule.open &&
      currentMinutes < schedule.close;

    const formattedTime =
      `${String(hours).padStart(2, '0')}:` +
      `${String(minutes).padStart(2, '0')}`;

    // Day of week.
    if (dayEl) {
      dayEl.textContent = `Сьогодні: ${daysUA[day]}`;
    }

    // Current time.
    if (timeEl) {
      timeEl.textContent = formattedTime;
    }

    // Open / closed status.
    if (statusEl) {
      statusEl.textContent = isOpen
        ? 'Відчинено'
        : 'Зачинено';

      statusEl.style.color = isOpen
        ? '#22c55e'
        : '#ef4444';

      statusEl.classList.toggle('is-open', isOpen);
      statusEl.classList.toggle('is-closed', !isOpen);
    }

    // Update status indicator.
    if (statusDot) {
      statusDot.style.backgroundColor = isOpen
        ? '#22c55e'
        : '#ef4444';

      statusDot.style.boxShadow = isOpen
        ? '0 0 0 4px rgba(34, 197, 94, 0.12)'
        : '0 0 0 4px rgba(239, 68, 68, 0.12)';
    }
  }

  updateTodayStatus();

  // Update every minute.
  window.setInterval(updateTodayStatus, 60000);

  // Refresh when the visitor returns to the page.
  window.addEventListener('focus', updateTodayStatus);
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden) {
      updateTodayStatus();
    }
  });
}


// ======================================================
// 5. GALLERY — IMAGE SLIDER
// ======================================================

function initGallery() {
  const gallery = document.querySelector('.galery');

  if (!gallery) return;

  const images = Array.from(
    gallery.querySelectorAll('.galery__image')
  );

  const prevBtn = gallery.querySelector('.button__left');
  const nextBtn = gallery.querySelector('.button__right');

  const galleryContainer = gallery.querySelector('.galery__images');

  if (!images.length || !galleryContainer) return;

  // Find initially active image.
  let currentIndex = images.findIndex(image =>
    image.classList.contains('active')
  );

  if (currentIndex === -1) {
    currentIndex = 0;
  }

  // Display selected image.
  function showImage(index) {
    if (index < 0 || index >= images.length) return;

    images.forEach((image, i) => {
      const isActive = i === index;

      image.classList.toggle('active', isActive);

      image.setAttribute('aria-hidden', String(!isActive));

      // Load an image when it becomes visible.
      if (isActive && image.loading === 'lazy') {
        image.loading = 'eager';
      }
    });

    currentIndex = index;
  }

  // Next image.
  function nextImage() {
    const nextIndex = (currentIndex + 1) % images.length;
    showImage(nextIndex);
  }

  // Previous image.
  function previousImage() {
    const previousIndex =
      (currentIndex - 1 + images.length) % images.length;

    showImage(previousIndex);
  }

  // Button events.
  if (nextBtn) {
    nextBtn.addEventListener('click', nextImage);
  }

  if (prevBtn) {
    prevBtn.addEventListener('click', previousImage);
  }

  // Keyboard navigation when a slider button is focused.
  galleryContainer.addEventListener('keydown', (event) => {
    if (event.key === 'ArrowRight') {
      event.preventDefault();
      nextImage();
    }

    if (event.key === 'ArrowLeft') {
      event.preventDefault();
      previousImage();
    }
  });

  // Mobile swipe support.
  let touchStartX = 0;
  let touchStartY = 0;

  galleryContainer.addEventListener('touchstart', (event) => {
    const touch = event.changedTouches[0];

    touchStartX = touch.clientX;
    touchStartY = touch.clientY;
  }, { passive: true });

  galleryContainer.addEventListener('touchend', (event) => {
    const touch = event.changedTouches[0];

    const differenceX = touch.clientX - touchStartX;
    const differenceY = touch.clientY - touchStartY;

    // Only recognize a horizontal swipe.
    if (
      Math.abs(differenceX) < 50 ||
      Math.abs(differenceX) < Math.abs(differenceY)
    ) {
      return;
    }

    if (differenceX < 0) {
      nextImage();
    } else {
      previousImage();
    }
  }, { passive: true });

  // Initialize gallery.
  showImage(currentIndex);
}


// ======================================================
// 6. PRICING — MEMBERSHIP SWITCH
// ======================================================

function initPricing() {
  const pricing = document.querySelector('.pricing');

  if (!pricing) return;

  const buttons = Array.from(
    pricing.querySelectorAll('.pricing__switch-btn')
  );

  const contents = Array.from(
    pricing.querySelectorAll('.pricing__content')
  );

  if (!buttons.length || !contents.length) return;

  // Activate selected pricing period.
  function activatePricing(targetId) {
    const targetContent = contents.find(
      content => content.id === targetId
    );

    // Protect against incorrect data-target.
    if (!targetContent) return;

    buttons.forEach(button => {
      const isActive = button.dataset.target === targetId;

      button.classList.toggle('active', isActive);
      button.setAttribute('aria-pressed', String(isActive));
    });

    contents.forEach(content => {
      const isActive = content === targetContent;

      content.classList.toggle('active', isActive);
      content.setAttribute('aria-hidden', String(!isActive));
    });
  }

  // Add click events.
  buttons.forEach(button => {
    button.addEventListener('click', () => {
      activatePricing(button.dataset.target);
    });
  });

  // Initialize the current active period.
  const initialButton =
    buttons.find(button => button.classList.contains('active')) ||
    buttons[0];

  if (initialButton) {
    activatePricing(initialButton.dataset.target);
  }
}


// ======================================================
// 7. RULES — SHOW / HIDE
// ======================================================

function initRules() {
  const rulesBtn = document.querySelector('.rules-btn');
  const rulesSection = document.querySelector('.rules');

  if (!rulesBtn || !rulesSection) return;

  // Initialize accessibility state.
  rulesBtn.setAttribute('aria-expanded', 'false');

  rulesBtn.addEventListener('click', () => {
    const isOpen = rulesSection.classList.toggle('show');

    rulesBtn.setAttribute(
      'aria-expanded',
      String(isOpen)
    );
  });
}


// ======================================================
// 8. REVEAL ANIMATIONS
// ======================================================

function initRevealAnimations() {
  // Current reveal elements.
  const revealElements = document.querySelectorAll('.reveal');

  // Previous reveal elements (for compatibility).
  const legacyRevealElements =
    document.querySelectorAll('.reveal-item');

  if (
    !revealElements.length &&
    !legacyRevealElements.length
  ) {
    return;
  }

  // Fallback for browsers without IntersectionObserver.
  if (!('IntersectionObserver' in window)) {
    revealElements.forEach(element => {
      element.classList.add('active');
    });

    legacyRevealElements.forEach(element => {
      element.classList.add('is-visible');
    });

    return;
  }

  // Current animation system.
  if (revealElements.length) {
    const revealObserver = new IntersectionObserver(
      (entries, observer) => {
        entries.forEach(entry => {
          if (entry.isIntersecting) {
            entry.target.classList.add('active');
            observer.unobserve(entry.target);
          }
        });
      },
      {
        root: null,
        rootMargin: '0px',
        threshold: 0.15
      }
    );

    revealElements.forEach(element => {
      revealObserver.observe(element);
    });
  }

  // Compatibility with the previous .reveal-item system.
  if (legacyRevealElements.length) {
    const legacyObserver = new IntersectionObserver(
      (entries, observer) => {
        entries.forEach(entry => {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-visible');
            observer.unobserve(entry.target);
          }
        });
      },
      {
        root: null,
        rootMargin: '0px',
        threshold: 0.1
      }
    );

    legacyRevealElements.forEach(element => {
      legacyObserver.observe(element);
    });
  }
}


// ======================================================
// 9. LEGACY RULES PAGE REDIRECT
// ======================================================

function initRulesRedirect() {
  function checkRulesHash() {
    if (window.location.hash === '#ruless') {
      window.location.replace('/ruless.html');
    }
  }

  // Preserve old hash-based redirect.
  window.addEventListener('hashchange', checkRulesHash);

  // Also handle direct opening of the old hash URL.
  checkRulesHash();
}


// ======================================================
// 10. START APPLICATION
// ======================================================

if (document.readyState === 'loading') {
  document.addEventListener(
    'DOMContentLoaded',
    initGreyWolf,
    { once: true }
  );
} else {
  initGreyWolf();
}
