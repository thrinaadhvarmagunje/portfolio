/**
 * Portfolio Frontend Controller
 * Connects cinematic UI, neural graphics, and FastAPI + PostgreSQL backend.
 */

const TOKEN_STORAGE_KEY = 'portfolio_admin_token';

const state = {
  profile: null,
  projects: [],
  experiences: [],
  selectedCategory: 'All',
  selectedExpType: 'All',
  searchQuery: '',
  adminToken: localStorage.getItem(TOKEN_STORAGE_KEY) || '',
  isAdmin: false,
  pendingActionAfterLogin: null,
  clearExistingImage: false,
};

const els = {
  cinematicIntro: document.getElementById('cinematicIntro'),
  navWipeOverlay: document.getElementById('navWipeOverlay'),
  navWipeLabel: document.getElementById('navWipeLabel'),
  chapterRail: document.getElementById('chapterRail'),
  scrollProgress: document.getElementById('scrollProgress'),
  neuralCanvas: document.getElementById('neuralCanvas'),
  navbar: document.getElementById('navbar'),
  mobileMenuBtn: document.getElementById('mobileMenuBtn'),
  navMenu: document.getElementById('navMenu'),
  navBrandName: document.getElementById('navBrandName'),
  editProfileBtn: document.getElementById('editProfileBtn'),
  portraitEditBtn: document.getElementById('portraitEditBtn'),
  adminAuthBtn: document.getElementById('adminAuthBtn'),
  inboxBtn: document.getElementById('inboxBtn'),
  unreadBadge: document.getElementById('unreadBadge'),
  resumeDownloadLink: document.getElementById('resumeDownloadLink'),

  heroStatusBadge: document.getElementById('heroStatusBadge'),
  heroFullName: document.getElementById('heroFullName'),
  heroHeadline: document.getElementById('heroHeadline'),
  heroBio: document.getElementById('heroBio'),
  heroProfileImg: document.getElementById('heroProfileImg'),
  projectCountMetric: document.getElementById('projectCountMetric'),
  experienceCountMetric: document.getElementById('experienceCountMetric'),

  categoryFilters: document.getElementById('categoryFilters'),
  projectSearchInput: document.getElementById('projectSearchInput'),
  projectsGrid: document.getElementById('projectsGrid'),
  addProjectBtn: document.getElementById('addProjectBtn'),

  experienceFilters: document.getElementById('experienceFilters'),
  experienceList: document.getElementById('experienceList'),
  addExperienceBtn: document.getElementById('addExperienceBtn'),

  contactForm: document.getElementById('contactForm'),
  contactFeedback: document.getElementById('contactFeedback'),
  contactSubmitBtn: document.getElementById('contactSubmitBtn'),

  adminLoginModal: document.getElementById('adminLoginModal'),
  adminLoginForm: document.getElementById('adminLoginForm'),
  adminPasswordInput: document.getElementById('adminPasswordInput'),
  adminLoginError: document.getElementById('adminLoginError'),

  profileModal: document.getElementById('profileModal'),
  profileForm: document.getElementById('profileForm'),
  profileFullNameInput: document.getElementById('profileFullNameInput'),
  profileBadgeInput: document.getElementById('profileBadgeInput'),
  profileHeadlineInput: document.getElementById('profileHeadlineInput'),
  profileBioInput: document.getElementById('profileBioInput'),
  profileImageFileInput: document.getElementById('profileImageFileInput'),
  profileImageUrlInput: document.getElementById('profileImageUrlInput'),
  profileFileNameLabel: document.getElementById('profileFileNameLabel'),
  profilePreviewWrap: document.getElementById('profilePreviewWrap'),
  profilePreviewImg: document.getElementById('profilePreviewImg'),
  profileResumeFileInput: document.getElementById('profileResumeFileInput'),
  resumeFileNameLabel: document.getElementById('resumeFileNameLabel'),
  currentResumeLabel: document.getElementById('currentResumeLabel'),
  profileFormError: document.getElementById('profileFormError'),
  profileSubmitBtn: document.getElementById('profileSubmitBtn'),

  experienceModal: document.getElementById('experienceModal'),
  experienceModalTitle: document.getElementById('experienceModalTitle'),
  experienceForm: document.getElementById('experienceForm'),
  expIdInput: document.getElementById('expIdInput'),
  expTypeInput: document.getElementById('expTypeInput'),
  expPeriodInput: document.getElementById('expPeriodInput'),
  expRoleInput: document.getElementById('expRoleInput'),
  expOrgInput: document.getElementById('expOrgInput'),
  expSubtitleInput: document.getElementById('expSubtitleInput'),
  expLocationInput: document.getElementById('expLocationInput'),
  expCurrentInput: document.getElementById('expCurrentInput'),
  expHighlightsInput: document.getElementById('expHighlightsInput'),
  expFormError: document.getElementById('expFormError'),
  expSubmitBtn: document.getElementById('expSubmitBtn'),

  projectModal: document.getElementById('projectModal'),
  projectModalTitle: document.getElementById('projectModalTitle'),
  projectForm: document.getElementById('projectForm'),
  projectIdInput: document.getElementById('projectIdInput'),
  projectTitleInput: document.getElementById('projectTitleInput'),
  projectCategoryInput: document.getElementById('projectCategoryInput'),
  projectToolsInput: document.getElementById('projectToolsInput'),
  projectLiveUrlInput: document.getElementById('projectLiveUrlInput'),
  projectGithubUrlInput: document.getElementById('projectGithubUrlInput'),
  projectImageFileInput: document.getElementById('projectImageFileInput'),
  projectImageUrlInput: document.getElementById('projectImageUrlInput'),
  fileNameLabel: document.getElementById('fileNameLabel'),
  imagePreviewWrap: document.getElementById('imagePreviewWrap'),
  imagePreviewImg: document.getElementById('imagePreviewImg'),
  clearImageBtn: document.getElementById('clearImageBtn'),
  projectDescInput: document.getElementById('projectDescInput'),
  projectFormError: document.getElementById('projectFormError'),
  projectSubmitBtn: document.getElementById('projectSubmitBtn'),

  inboxModal: document.getElementById('inboxModal'),
  inboxList: document.getElementById('inboxList'),
  notifyChannels: document.getElementById('notifyChannels'),
  testNotifyBtn: document.getElementById('testNotifyBtn'),
  toastContainer: document.getElementById('toastContainer'),
};

function escapeHtml(str) {
  if (!str) return '';
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}

function showToast(message, isError = false) {
  const toast = document.createElement('div');
  toast.className = `toast${isError ? ' error' : ''}`;
  toast.innerHTML = `
    <i class="fa-solid ${isError ? 'fa-circle-exclamation' : 'fa-circle-check'}"></i>
    <span>${escapeHtml(message)}</span>
  `;
  els.toastContainer.appendChild(toast);
  setTimeout(() => toast.remove(), 3800);
}

function openModal(modalEl) {
  modalEl.classList.remove('hidden');
  document.body.style.overflow = 'hidden';
}

function closeModal(modalEl) {
  modalEl.classList.add('hidden');
  document.body.style.overflow = '';
}

function authHeaders(extra = {}) {
  const headers = { ...extra };
  if (state.adminToken) {
    headers.Authorization = `Bearer ${state.adminToken}`;
  }
  return headers;
}

async function parseErrorMessage(response, fallback) {
  try {
    const data = await response.json();
    if (typeof data.detail === 'string') return data.detail;
    if (Array.isArray(data.detail) && data.detail.length > 0) {
      return data.detail[0].msg || fallback;
    }
  } catch {
    // Ignore non-JSON error bodies
  }
  return fallback;
}

/* --------------------------------------------------------------------------
   Cinematic Scroll Choreography (GSAP ScrollTrigger + Fallback), Parallax & Neural Canvas
   -------------------------------------------------------------------------- */
let revealObserver = null;
let scrollVelocity = 0;

function isReducedMotion() {
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

function hasGSAP() {
  return typeof window.gsap !== 'undefined' && typeof window.ScrollTrigger !== 'undefined';
}

function initRevealObserver() {
  if (hasGSAP() && !isReducedMotion()) {
    document.body.classList.add('gsap-active');
    return;
  }

  if (!('IntersectionObserver' in window)) {
    document.querySelectorAll('[data-reveal]').forEach((el) => el.classList.add('revealed'));
    return;
  }

  revealObserver = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add('revealed');
        } else if (entry.boundingClientRect.top > window.innerHeight * 0.85) {
          entry.target.classList.remove('revealed');
        }
      });
    },
    { threshold: 0.08, rootMargin: '0px 0px -24px 0px' }
  );

  observeReveals();
}

function observeReveals(root = document) {
  if (hasGSAP() && !isReducedMotion()) {
    refreshDynamicScrollAnimations(root);
    return;
  }

  const staggerContainers = root.querySelectorAll('[data-stagger-grid]');
  staggerContainers.forEach((container) => {
    const items = container.querySelectorAll('[data-reveal]');
    items.forEach((el, idx) => {
      el.style.setProperty('--reveal-delay', `${Math.min(idx * 0.06, 0.36)}s`);
    });
  });

  root.querySelectorAll('[data-reveal]').forEach((el) => {
    if (revealObserver) {
      revealObserver.observe(el);
    } else {
      el.classList.add('revealed');
    }
  });
}

function setupBatchReveal(targets, batchId, fromVars = { y: 58, scale: 0.92, opacity: 0, rotateX: 8 }) {
  const { gsap, ScrollTrigger } = window;
  const list = gsap.utils.toArray(targets);
  if (list.length === 0) return;

  gsap.set(list, fromVars);
  const showBatch = (batch) =>
    gsap.to(batch, {
      x: 0,
      y: 0,
      scale: 1,
      opacity: 1,
      rotateX: 0,
      duration: 0.72,
      stagger: 0.08,
      ease: 'power3.out',
      overwrite: true,
    });

  ScrollTrigger.batch(list, {
    id: batchId,
    start: 'top 90%',
    onEnter: showBatch,
    onEnterBack: showBatch,
    onLeaveBack: (batch) =>
      gsap.to(batch, { ...fromVars, duration: 0.32, overwrite: true }),
  });
}

function initGSAPScrollAnimations() {
  if (!hasGSAP() || isReducedMotion()) return;
  const { gsap, ScrollTrigger } = window;
  gsap.registerPlugin(ScrollTrigger);

  // 1. Scrubbed Hero depth parallax when scrolling down into Chapter 01
  gsap.to('.hero-content', {
    y: -55,
    scale: 0.96,
    opacity: 0.25,
    ease: 'none',
    scrollTrigger: {
      trigger: '#home',
      start: 'top top',
      end: 'bottom top',
      scrub: 0.9,
    },
  });

  gsap.to('.hud-orbit-wrap', {
    y: -40,
    rotation: 18,
    scale: 0.94,
    ease: 'none',
    scrollTrigger: {
      trigger: '#home',
      start: 'top top',
      end: 'bottom top',
      scrub: 1,
    },
  });

  // 2. Scrubbed SVG circuit dividers drawing on scroll
  document.querySelectorAll('.section-circuit-divider path').forEach((path) => {
    const len = path.getTotalLength ? path.getTotalLength() : 1200;
    path.style.strokeDasharray = `${len}`;
    path.style.strokeDashoffset = `${len}`;
    gsap.to(path, {
      strokeDashoffset: 0,
      ease: 'none',
      scrollTrigger: {
        trigger: path.closest('.section-circuit-divider'),
        start: 'top 92%',
        end: 'top 42%',
        scrub: 0.8,
      },
    });
  });

  // 3. Chapter section headers, split-word title reveal & tracking eyebrow animation
  document.querySelectorAll('.section-title').forEach((titleEl) => {
    if (titleEl.dataset.wordsSplit) return;
    titleEl.dataset.wordsSplit = '1';
    const rawText = titleEl.textContent.trim();
    titleEl.innerHTML = rawText
      .split(/\s+/)
      .map((word) => `<span class="title-word-mask"><span class="title-word">${escapeHtml(word)}</span></span>`)
      .join(' ');
  });

  gsap.utils.toArray('.section-header, .projects-topbar').forEach((header) => {
    const eyebrow = header.querySelector('.section-eyebrow');
    const words = header.querySelectorAll('.title-word');
    const subtitle = header.querySelector('.section-subtitle, .section-hint');

    const tl = gsap.timeline({
      scrollTrigger: {
        trigger: header,
        start: 'top 86%',
        toggleActions: 'play none none reverse',
      },
    });

    if (eyebrow) {
      tl.fromTo(
        eyebrow,
        { opacity: 0, letterSpacing: '0.32em', y: 12 },
        { opacity: 1, letterSpacing: '0.14em', y: 0, duration: 0.55, ease: 'power3.out' },
        0
      );
    }

    if (words.length > 0) {
      tl.fromTo(
        words,
        { yPercent: 115, opacity: 0, rotateZ: 2 },
        {
          yPercent: 0,
          opacity: 1,
          rotateZ: 0,
          duration: 0.65,
          stagger: 0.055,
          ease: 'power3.out',
        },
        0.08
      );
    }

    if (subtitle) {
      tl.fromTo(
        subtitle,
        { y: 16, opacity: 0 },
        { y: 0, opacity: 1, duration: 0.55, ease: 'power2.out' },
        0.24
      );
    }
  });

  // 4. About left & right panels cinematic glide
  const isMobile = window.innerWidth < 768;
  const aboutPanels = document.querySelectorAll('#about .panel');
  if (aboutPanels[0]) {
    gsap.fromTo(
      aboutPanels[0],
      isMobile ? { y: 38, opacity: 0 } : { x: -64, y: 24, opacity: 0, rotateY: 6 },
      {
        x: 0,
        y: 0,
        opacity: 1,
        rotateY: 0,
        duration: 0.85,
        ease: 'power3.out',
        scrollTrigger: {
          trigger: aboutPanels[0],
          start: 'top 88%',
          toggleActions: 'play none none reverse',
        },
      }
    );
  }
  if (aboutPanels[1]) {
    gsap.fromTo(
      aboutPanels[1],
      isMobile ? { y: 38, opacity: 0 } : { x: 64, y: 24, opacity: 0, rotateY: -6 },
      {
        x: 0,
        y: 0,
        opacity: 1,
        rotateY: 0,
        duration: 0.85,
        ease: 'power3.out',
        scrollTrigger: {
          trigger: aboutPanels[1],
          start: 'top 88%',
          toggleActions: 'play none none reverse',
        },
      }
    );
  }

  // 5. Staggered 3D wave for Skills & Expertise cards
  setupBatchReveal('.skill-category-card', 'skill-batch');
  setupBatchReveal('.service-card', 'service-batch');

  // 6. Contact cards & form entrance
  gsap.fromTo(
    '.contact-item',
    isMobile ? { y: 28, opacity: 0 } : { x: -48, opacity: 0 },
    {
      x: 0,
      y: 0,
      opacity: 1,
      duration: 0.65,
      stagger: 0.08,
      ease: 'power3.out',
      scrollTrigger: {
        trigger: '.contact-cards',
        start: 'top 88%',
        toggleActions: 'play none none reverse',
      },
    }
  );

  gsap.fromTo(
    '#contactForm',
    isMobile ? { y: 34, opacity: 0 } : { x: 56, y: 20, opacity: 0 },
    {
      x: 0,
      y: 0,
      opacity: 1,
      duration: 0.8,
      ease: 'power3.out',
      scrollTrigger: {
        trigger: '#contactForm',
        start: 'top 88%',
        toggleActions: 'play none none reverse',
      },
    }
  );
}

function refreshDynamicScrollAnimations(root = document) {
  if (!hasGSAP() || isReducedMotion()) return;
  const { ScrollTrigger } = window;

  if (root === els.projectsGrid || root === document) {
    ScrollTrigger.getAll()
      .filter((st) => st.vars && st.vars.id === 'project-batch')
      .forEach((st) => st.kill());
    setupBatchReveal(els.projectsGrid.querySelectorAll('.project-card'), 'project-batch');
  }

  if (root === els.experienceList || root === document) {
    ScrollTrigger.getAll()
      .filter((st) => st.vars && st.vars.id === 'exp-batch')
      .forEach((st) => st.kill());
    const expFrom =
      window.innerWidth < 768 ? { y: 32, opacity: 0 } : { x: -48, y: 22, opacity: 0 };
    setupBatchReveal(els.experienceList.querySelectorAll('.experience-card'), 'exp-batch', expFrom);
  }

  ScrollTrigger.refresh();
}

function initScrollEffects() {
  const parallaxOrbs = document.querySelectorAll('.orb[data-parallax]');
  let lastScrollY = window.scrollY;
  let ticking = false;

  const onScroll = () => {
    const scrollTop = window.scrollY;
    const delta = scrollTop - lastScrollY;
    lastScrollY = scrollTop;
    scrollVelocity = Math.max(-18, Math.min(18, delta * 0.45));

    const docHeight = document.documentElement.scrollHeight - window.innerHeight;
    const progress = docHeight > 0 ? Math.min((scrollTop / docHeight) * 100, 100) : 0;
    if (els.scrollProgress) {
      els.scrollProgress.style.width = `${progress}%`;
    }

    els.navbar.classList.toggle('scrolled', scrollTop > 24);

    if (!ticking) {
      window.requestAnimationFrame(() => {
        parallaxOrbs.forEach((el) => {
          const speed = parseFloat(el.dataset.parallax || '0');
          el.style.transform = `translate3d(0, ${scrollTop * speed}px, 0)`;
        });
        ticking = false;
      });
      ticking = true;
    }
  };

  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();
}

function initCinematicIntro() {
  const intro = els.cinematicIntro;
  if (!intro) return;
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    intro.remove();
    return;
  }
  setTimeout(() => {
    intro.classList.add('is-done');
    setTimeout(() => intro.remove(), 700);
  }, 900);
}

const CHAPTER_LABELS = {
  '#home': 'Intro • Home',
  '#about': 'Chapter 01 • Education & Achievements',
  '#skills': 'Chapter 02 • Technical Skills',
  '#services': 'Chapter 03 • Core Expertise',
  '#projects': 'Chapter 04 • Projects Showcase',
  '#experience': 'Chapter 05 • Jobs & Internships',
  '#contact': 'Chapter 06 • Connect',
};

function triggerNavWipe(targetHash) {
  if (!els.navWipeOverlay || window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    return;
  }
  const label = CHAPTER_LABELS[targetHash] || 'Navigating';
  els.navWipeLabel.textContent = label;
  els.navWipeOverlay.classList.remove('active');
  void els.navWipeOverlay.offsetWidth;
  els.navWipeOverlay.classList.add('active');
}

function initSectionNavigationAndScrollSpy() {
  document.querySelectorAll('a[href^="#"]').forEach((anchor) => {
    anchor.addEventListener('click', (e) => {
      const href = anchor.getAttribute('href');
      if (!href || href.length < 2) return;
      const target = document.querySelector(href);
      if (!target) return;
      e.preventDefault();
      triggerNavWipe(href);
      target.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
  });

  const sections = ['home', 'about', 'skills', 'services', 'projects', 'experience', 'contact']
    .map((id) => document.getElementById(id))
    .filter(Boolean);

  const navLinks = document.querySelectorAll('.nav-links a[href^="#"]');
  const railDots = document.querySelectorAll('.rail-dot[data-section]');
  const bottomNavItems = document.querySelectorAll('.bottom-nav-item[data-section]');

  const setActiveSection = (id) => {
    const mappedBottomId = id === 'services' ? 'skills' : id;
    navLinks.forEach((a) => a.classList.toggle('active', a.getAttribute('href') === `#${id}`));
    railDots.forEach((dot) => dot.classList.toggle('active', dot.dataset.section === id));
    bottomNavItems.forEach((item) =>
      item.classList.toggle('active', item.dataset.section === mappedBottomId)
    );
  };

  if ('IntersectionObserver' in window) {
    const spy = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            setActiveSection(entry.target.id);
          }
        });
      },
      { rootMargin: '-40% 0px -48% 0px', threshold: 0 }
    );
    sections.forEach((sec) => spy.observe(sec));
  }
}

function bindSpotlightCards(root = document) {
  const reduced = isReducedMotion();
  const canHover = window.matchMedia('(hover: hover)').matches;
  root.querySelectorAll('.spotlight-card').forEach((card) => {
    if (card.dataset.spotlightBound) return;
    card.dataset.spotlightBound = '1';
    if (!canHover) return;

    const isTiltCard =
      !reduced &&
      (card.classList.contains('project-card') || card.classList.contains('service-card'));

    card.addEventListener('mousemove', (e) => {
      const rect = card.getBoundingClientRect();
      const x = e.clientX - rect.left;
      const y = e.clientY - rect.top;
      card.style.setProperty('--mouse-x', `${x}px`);
      card.style.setProperty('--mouse-y', `${y}px`);

      if (isTiltCard) {
        const rotateY = ((x / rect.width) - 0.5) * 6;
        const rotateX = ((y / rect.height) - 0.5) * -6;
        card.style.transform = `perspective(900px) translateY(-6px) rotateX(${rotateX.toFixed(2)}deg) rotateY(${rotateY.toFixed(2)}deg)`;
      }
    });

    if (isTiltCard) {
      card.addEventListener('mouseleave', () => {
        card.style.transform = '';
      });
    }
  });
}

function initNeuralCanvas() {
  const canvas = els.neuralCanvas;
  if (!canvas || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  const ctx = canvas.getContext('2d');
  let width = 0;
  let height = 0;
  let particles = [];
  const pointer = { x: -9999, y: -9999 };

  function resize() {
    width = canvas.width = window.innerWidth;
    height = canvas.height = window.innerHeight;
    const count = Math.min(Math.floor((width * height) / 24000), 65);
    particles = Array.from({ length: count }, () => ({
      x: Math.random() * width,
      y: Math.random() * height,
      vx: (Math.random() - 0.5) * 0.42,
      vy: (Math.random() - 0.5) * 0.42,
      r: Math.random() * 1.8 + 1.1,
      cyan: Math.random() > 0.55,
    }));
  }

  window.addEventListener('resize', resize);
  window.addEventListener(
    'mousemove',
    (e) => {
      pointer.x = e.clientX;
      pointer.y = e.clientY;
    },
    { passive: true }
  );

  resize();

  function tick() {
    ctx.clearRect(0, 0, width, height);

    for (let i = 0; i < particles.length; i += 1) {
      const p = particles[i];
      p.x += p.vx;
      p.y += p.vy - scrollVelocity * 0.14;

      if (p.x < 0 || p.x > width) p.vx *= -1;
      if (p.y < 0) p.y = height;
      if (p.y > height) p.y = 0;

      const dxMouse = pointer.x - p.x;
      const dyMouse = pointer.y - p.y;
      const distMouse = Math.hypot(dxMouse, dyMouse);
      if (distMouse < 160 && distMouse > 1) {
        p.x -= (dxMouse / distMouse) * 0.35;
        p.y -= (dyMouse / distMouse) * 0.35;
      }

      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      ctx.fillStyle = p.cyan ? 'rgba(56, 189, 248, 0.55)' : 'rgba(52, 211, 153, 0.55)';
      ctx.fill();

      for (let j = i + 1; j < particles.length; j += 1) {
        const q = particles[j];
        const dist = Math.hypot(p.x - q.x, p.y - q.y);
        if (dist < 145) {
          const alpha = (1 - dist / 145) * 0.2;
          ctx.beginPath();
          ctx.moveTo(p.x, p.y);
          ctx.lineTo(q.x, q.y);
          ctx.strokeStyle = `rgba(52, 211, 153, ${alpha})`;
          ctx.lineWidth = 0.8;
          ctx.stroke();
        }
      }
    }

    scrollVelocity *= 0.92;
    window.requestAnimationFrame(tick);
  }

  window.requestAnimationFrame(tick);
}

/* --------------------------------------------------------------------------
   Admin Session Management
   -------------------------------------------------------------------------- */
function updateAdminUI() {
  if (state.isAdmin) {
    els.adminAuthBtn.innerHTML = '<i class="fa-solid fa-unlock"></i><span>Logout</span>';
    els.inboxBtn.classList.remove('hidden');
    els.editProfileBtn.classList.remove('hidden');
    els.portraitEditBtn.classList.remove('hidden');
    els.addProjectBtn.classList.remove('hidden');
    els.addExperienceBtn.classList.remove('hidden');
    loadUnreadCount();
  } else {
    els.adminAuthBtn.innerHTML = '<i class="fa-solid fa-lock"></i><span>Admin</span>';
    els.inboxBtn.classList.add('hidden');
    els.editProfileBtn.classList.add('hidden');
    els.portraitEditBtn.classList.add('hidden');
    els.addProjectBtn.classList.add('hidden');
    els.addExperienceBtn.classList.add('hidden');
    els.unreadBadge.classList.add('hidden');
  }
  renderProjects();
  renderExperiences();
}

async function verifyExistingSession() {
  if (!state.adminToken) {
    state.isAdmin = false;
    updateAdminUI();
    return;
  }
  try {
    const res = await fetch('/api/auth/verify', { headers: authHeaders() });
    if (res.ok) {
      state.isAdmin = true;
    } else {
      state.adminToken = '';
      state.isAdmin = false;
      localStorage.removeItem(TOKEN_STORAGE_KEY);
    }
  } catch {
    state.isAdmin = false;
  }
  updateAdminUI();
}

function logoutAdmin() {
  state.adminToken = '';
  state.isAdmin = false;
  localStorage.removeItem(TOKEN_STORAGE_KEY);
  updateAdminUI();
  showToast('Signed out of admin mode.');
}

function requireAdminThen(callback) {
  if (state.isAdmin) {
    callback();
    return;
  }
  state.pendingActionAfterLogin = callback;
  els.adminLoginError.classList.add('hidden');
  els.adminPasswordInput.value = '';
  openModal(els.adminLoginModal);
  setTimeout(() => els.adminPasswordInput.focus(), 60);
}

/* --------------------------------------------------------------------------
   Profile & Resume Management
   -------------------------------------------------------------------------- */
async function loadProfile() {
  try {
    const res = await fetch('/api/profile');
    if (!res.ok) return;
    state.profile = await res.json();
    applyProfileToUI(state.profile);
  } catch {
    // Keep static HTML defaults if offline
  }
}

function applyProfileToUI(profile) {
  if (!profile) return;
  els.heroFullName.textContent = profile.full_name;
  els.heroStatusBadge.textContent = profile.status_badge;
  els.heroHeadline.textContent = profile.headline;
  els.heroBio.textContent = profile.bio;
  if (profile.profile_image_url) {
    els.heroProfileImg.src = profile.profile_image_url;
  }
  if (profile.resume_filename) {
    els.resumeDownloadLink.title = `Download ${profile.resume_filename}`;
  }
}

function openProfileModal() {
  const p = state.profile || {};
  els.profileFormError.classList.add('hidden');
  els.profileImageFileInput.value = '';
  els.profileResumeFileInput.value = '';
  els.profileFileNameLabel.textContent = 'Upload new photo (JPG, PNG, WEBP)';
  els.resumeFileNameLabel.textContent = 'Choose new PDF resume (max 10MB)';
  els.profileFullNameInput.value = p.full_name || els.heroFullName.textContent;
  els.profileBadgeInput.value = p.status_badge || els.heroStatusBadge.textContent;
  els.profileHeadlineInput.value = p.headline || els.heroHeadline.textContent;
  els.profileBioInput.value = p.bio || els.heroBio.textContent;
  els.profileImageUrlInput.value =
    p.profile_image_url && p.profile_image_url.startsWith('http') ? p.profile_image_url : '';
  els.currentResumeLabel.textContent = p.resume_filename ? `(Current: ${p.resume_filename})` : '';

  if (p.profile_image_url) {
    els.profilePreviewImg.src = p.profile_image_url;
    els.profilePreviewWrap.classList.remove('hidden');
  } else {
    els.profilePreviewWrap.classList.add('hidden');
  }

  openModal(els.profileModal);
}

/* --------------------------------------------------------------------------
   Experiences (Jobs & Internships) Rendering & CRUD
   -------------------------------------------------------------------------- */
async function loadExperiences() {
  try {
    const res = await fetch('/api/experiences');
    if (!res.ok) throw new Error('Failed to load career history');
    state.experiences = await res.json();
    els.experienceCountMetric.textContent = String(state.experiences.length);
    renderExperiences();
  } catch {
    els.experienceList.innerHTML = `
      <div class="empty-state">
        <i class="fa-solid fa-triangle-exclamation"></i>
        <span>Unable to load career history from PostgreSQL.</span>
      </div>
    `;
  }
}

function renderExperiences() {
  const filtered = state.experiences.filter(
    (exp) => state.selectedExpType === 'All' || exp.entry_type === state.selectedExpType
  );

  if (filtered.length === 0) {
    els.experienceList.innerHTML = `
      <div class="empty-state">
        <i class="fa-solid fa-briefcase"></i>
        <span>No ${state.selectedExpType === 'All' ? 'career entries' : `${state.selectedExpType.toLowerCase()}s`} added yet.</span>
      </div>
    `;
    return;
  }

  els.experienceList.innerHTML = filtered
    .map((exp, idx) => {
      const isJob = exp.entry_type === 'Job';
      const bullets = exp.highlights
        .split('\n')
        .map((line) => line.trim())
        .filter(Boolean)
        .map((line) => `<li>${escapeHtml(line)}</li>`)
        .join('');

      const subParts = [exp.subtitle, exp.location].filter(Boolean).map(escapeHtml).join(' &bull; ');

      const adminButtons = state.isAdmin
        ? `
          <div class="admin-card-actions">
            <button type="button" class="card-action-btn edit" data-edit-exp-id="${exp.id}" title="Edit role">
              <i class="fa-solid fa-pen"></i>
            </button>
            <button type="button" class="card-action-btn delete" data-delete-exp-id="${exp.id}" title="Delete role">
              <i class="fa-solid fa-trash"></i>
            </button>
          </div>
        `
        : '';

      return `
        <article
          class="experience-card spotlight-card ${isJob ? 'is-job' : ''}"
          data-reveal="fade-up"
          style="--reveal-delay: ${Math.min(idx * 0.08, 0.4)}s"
        >
          <div class="exp-header">
            <div>
              <div class="exp-badges">
                <span class="role-badge ${isJob ? 'role-badge-job' : 'role-badge-internship'}">
                  ${escapeHtml(exp.entry_type)}
                </span>
                ${exp.is_current ? '<span class="current-pill">Current</span>' : ''}
              </div>
              <h3>${escapeHtml(exp.role)} &mdash; ${escapeHtml(exp.organization)}</h3>
              ${subParts ? `<p class="exp-org">${subParts}</p>` : ''}
            </div>
            <div class="exp-right">
              <span class="exp-date">${escapeHtml(exp.period)}</span>
              ${adminButtons}
            </div>
          </div>
          <ul>${bullets}</ul>
        </article>
      `;
    })
    .join('');

  observeReveals(els.experienceList);
  bindSpotlightCards(els.experienceList);

  if (state.isAdmin) {
    els.experienceList.querySelectorAll('[data-edit-exp-id]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const target = state.experiences.find((item) => item.id === Number(btn.dataset.editExpId));
        if (target) openExperienceModal(target);
      });
    });
    els.experienceList.querySelectorAll('[data-delete-exp-id]').forEach((btn) => {
      btn.addEventListener('click', () => handleDeleteExperience(Number(btn.dataset.deleteExpId)));
    });
  }
}

function openExperienceModal(exp = null) {
  els.expFormError.classList.add('hidden');
  if (exp) {
    els.experienceModalTitle.innerHTML = '<i class="fa-solid fa-pen-to-square"></i> Edit Job / Internship';
    els.expIdInput.value = String(exp.id);
    els.expTypeInput.value = exp.entry_type;
    els.expPeriodInput.value = exp.period;
    els.expRoleInput.value = exp.role;
    els.expOrgInput.value = exp.organization;
    els.expSubtitleInput.value = exp.subtitle || '';
    els.expLocationInput.value = exp.location || '';
    els.expCurrentInput.checked = Boolean(exp.is_current);
    els.expHighlightsInput.value = exp.highlights;
  } else {
    els.experienceModalTitle.innerHTML = '<i class="fa-solid fa-briefcase"></i> Add Job or Internship';
    els.experienceForm.reset();
    els.expIdInput.value = '';
    els.expTypeInput.value = 'Job';
    els.expCurrentInput.checked = true;
  }
  openModal(els.experienceModal);
}

async function handleDeleteExperience(expId) {
  const target = state.experiences.find((e) => e.id === expId);
  if (!target) return;
  if (!window.confirm(`Delete "${target.role} — ${target.organization}"?`)) return;

  try {
    const res = await fetch(`/api/experiences/${expId}`, {
      method: 'DELETE',
      headers: authHeaders(),
    });
    if (res.status === 401) {
      logoutAdmin();
      return;
    }
    if (!res.ok) {
      showToast(await parseErrorMessage(res, 'Failed to delete entry.'), true);
      return;
    }
    showToast('Career entry deleted.');
    await loadExperiences();
  } catch {
    showToast('Network error deleting career entry.', true);
  }
}

/* --------------------------------------------------------------------------
   Projects Rendering & CRUD
   -------------------------------------------------------------------------- */
async function loadProjects() {
  try {
    const res = await fetch('/api/projects');
    if (!res.ok) throw new Error('Failed to load projects');
    state.projects = await res.json();
    els.projectCountMetric.textContent = `${state.projects.length}+`;
    renderCategoryFilters();
    renderProjects();
  } catch {
    els.projectsGrid.innerHTML = `
      <div class="empty-state">
        <i class="fa-solid fa-triangle-exclamation"></i>
        <span>Unable to load projects from the backend. Please ensure PostgreSQL and FastAPI are running.</span>
      </div>
    `;
  }
}

function renderCategoryFilters() {
  const categories = ['All', ...new Set(state.projects.map((p) => p.category))];
  if (!categories.includes(state.selectedCategory)) {
    state.selectedCategory = 'All';
  }
  els.categoryFilters.innerHTML = categories
    .map(
      (cat) => `
      <button
        type="button"
        class="filter-pill ${state.selectedCategory === cat ? 'active' : ''}"
        data-category="${escapeHtml(cat)}"
      >
        ${escapeHtml(cat)}
      </button>
    `
    )
    .join('');

  els.categoryFilters.querySelectorAll('.filter-pill').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.selectedCategory = btn.dataset.category;
      renderCategoryFilters();
      renderProjects();
    });
  });
}

function buildFallbackMarkup(category, title) {
  return `
    <div class="project-fallback">
      <i class="fa-solid fa-microchip"></i>
      <span>${escapeHtml(category || 'AI / ML')} &bull; ${escapeHtml(title)}</span>
    </div>
  `;
}

function buildProjectImageMarkup(project) {
  const hasImage = Boolean(project.image_url);
  const imgContent = hasImage
    ? `<img
         src="${escapeHtml(project.image_url)}"
         alt="${escapeHtml(project.title)}"
         loading="lazy"
         onerror="this.parentElement.dataset.broken='1'; this.outerHTML=decodeURIComponent('${encodeURIComponent(
           buildFallbackMarkup(project.category, project.title)
         )}')"
       />`
    : buildFallbackMarkup(project.category, project.title);

  if (project.live_url) {
    return `
      <a
        href="${escapeHtml(project.live_url)}"
        target="_blank"
        rel="noopener noreferrer"
        class="project-image-link"
        title="Open live prototype: ${escapeHtml(project.title)}"
      >
        <span class="live-badge">
          <i class="fa-solid fa-arrow-up-right-from-square"></i>
          Live Prototype
        </span>
        ${imgContent}
        <div class="live-hover-overlay">
          <span><i class="fa-solid fa-rocket"></i> Open Prototype</span>
        </div>
      </a>
    `;
  }

  return `<div class="project-image-frame">${imgContent}</div>`;
}

function renderProjects() {
  const query = state.searchQuery.trim().toLowerCase();
  const filtered = state.projects.filter((project) => {
    const matchesCat =
      state.selectedCategory === 'All' || project.category === state.selectedCategory;
    if (!matchesCat) return false;
    if (!query) return true;
    return (
      project.title.toLowerCase().includes(query) ||
      project.tools.toLowerCase().includes(query) ||
      project.description.toLowerCase().includes(query) ||
      project.category.toLowerCase().includes(query)
    );
  });

  if (filtered.length === 0) {
    els.projectsGrid.innerHTML = `
      <div class="empty-state">
        <i class="fa-regular fa-folder-open"></i>
        <span>No projects match your current filter.</span>
      </div>
    `;
    return;
  }

  els.projectsGrid.innerHTML = filtered
    .map((project, idx) => {
      const toolBadges = project.tools
        .split(',')
        .map((t) => t.trim())
        .filter(Boolean)
        .map((tool) => `<span class="tool-tag">${escapeHtml(tool)}</span>`)
        .join('');

      const liveFooter = project.live_url
        ? `<a class="prototype-link" href="${escapeHtml(project.live_url)}" target="_blank" rel="noopener noreferrer">
             Live Demo <i class="fa-solid fa-arrow-up-right-from-square"></i>
           </a>`
        : `<span class="no-link-label">Prototype showcase</span>`;

      const githubFooter = project.github_url
        ? `<a class="github-link" href="${escapeHtml(project.github_url)}" target="_blank" rel="noopener noreferrer" title="View source code">
             <i class="fa-brands fa-github"></i> Code
           </a>`
        : '';

      const adminButtons = state.isAdmin
        ? `
          <div class="admin-card-actions">
            <button type="button" class="card-action-btn edit" data-edit-id="${project.id}" title="Edit project">
              <i class="fa-solid fa-pen"></i>
            </button>
            <button type="button" class="card-action-btn delete" data-delete-id="${project.id}" title="Delete project">
              <i class="fa-solid fa-trash"></i>
            </button>
          </div>
        `
        : '';

      return `
        <article
          class="project-card spotlight-card"
          data-reveal="fade-up"
          style="--reveal-delay: ${Math.min((idx % 3) * 0.09, 0.3)}s"
        >
          <div class="project-media-wrap">
            ${buildProjectImageMarkup(project)}
          </div>
          <div class="project-body">
            <div class="project-meta-row">
              <span class="category-chip">${escapeHtml(project.category)}</span>
              ${!project.is_existing ? '<span class="upcoming-chip">New</span>' : ''}
            </div>
            <h3>${escapeHtml(project.title)}</h3>
            <p class="project-desc">${escapeHtml(project.description)}</p>
            <div class="tool-tags">${toolBadges}</div>
            <div class="project-footer">
              <div class="project-links">
                ${liveFooter}
                ${githubFooter}
              </div>
              ${adminButtons}
            </div>
          </div>
        </article>
      `;
    })
    .join('');

  observeReveals(els.projectsGrid);
  bindSpotlightCards(els.projectsGrid);

  if (state.isAdmin) {
    els.projectsGrid.querySelectorAll('[data-edit-id]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const id = Number(btn.dataset.editId);
        const target = state.projects.find((p) => p.id === id);
        if (target) openProjectModal(target);
      });
    });

    els.projectsGrid.querySelectorAll('[data-delete-id]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const id = Number(btn.dataset.deleteId);
        handleDeleteProject(id);
      });
    });
  }
}

function resetImagePreview(src = '') {
  if (src) {
    els.imagePreviewImg.src = src;
    els.imagePreviewWrap.classList.remove('hidden');
  } else {
    els.imagePreviewImg.src = '';
    els.imagePreviewWrap.classList.add('hidden');
  }
}

function openProjectModal(project = null) {
  els.projectFormError.classList.add('hidden');
  els.projectImageFileInput.value = '';
  els.fileNameLabel.textContent = 'Choose image (JPG, PNG, WEBP, max 5MB)';
  state.clearExistingImage = false;

  if (project) {
    els.projectModalTitle.innerHTML = '<i class="fa-solid fa-pen-to-square"></i> Edit Project';
    els.projectIdInput.value = String(project.id);
    els.projectTitleInput.value = project.title;
    els.projectCategoryInput.value = project.category;
    els.projectToolsInput.value = project.tools;
    els.projectLiveUrlInput.value = project.live_url || '';
    els.projectGithubUrlInput.value = project.github_url || '';
    els.projectImageUrlInput.value =
      project.image_url && project.image_url.startsWith('http') ? project.image_url : '';
    els.projectDescInput.value = project.description;
    resetImagePreview(project.image_url || '');
  } else {
    els.projectModalTitle.innerHTML = '<i class="fa-solid fa-folder-plus"></i> Add New Project';
    els.projectForm.reset();
    els.projectIdInput.value = '';
    els.projectCategoryInput.value = 'AI / ML';
    resetImagePreview('');
  }

  openModal(els.projectModal);
}

async function handleDeleteProject(projectId) {
  const project = state.projects.find((p) => p.id === projectId);
  if (!project) return;
  if (!window.confirm(`Delete "${project.title}" from your portfolio?`)) return;

  try {
    const res = await fetch(`/api/projects/${projectId}`, {
      method: 'DELETE',
      headers: authHeaders(),
    });
    if (res.status === 401) {
      logoutAdmin();
      return;
    }
    if (!res.ok) {
      showToast(await parseErrorMessage(res, 'Failed to delete project.'), true);
      return;
    }
    showToast('Project deleted.');
    await loadProjects();
  } catch {
    showToast('Network error deleting project.', true);
  }
}

/* --------------------------------------------------------------------------
   Contact Inbox (Admin)
   -------------------------------------------------------------------------- */
async function loadUnreadCount() {
  if (!state.isAdmin) return;
  try {
    const res = await fetch('/api/contact', { headers: authHeaders() });
    if (!res.ok) return;
    const items = await res.json();
    const unread = items.filter((m) => !m.is_read).length;
    if (unread > 0) {
      els.unreadBadge.textContent = String(unread);
      els.unreadBadge.classList.remove('hidden');
    } else {
      els.unreadBadge.classList.add('hidden');
    }
  } catch {
    // Silent
  }
}

async function loadNotificationStatus() {
  if (!state.isAdmin || !els.notifyChannels) return;
  try {
    const res = await fetch('/api/notifications/status', { headers: authHeaders() });
    if (!res.ok) return;
    const s = await res.json();
    const emailPill = `<span class="channel-pill ${s.email_configured ? 'active' : ''}">
      Email (${escapeHtml(s.email_target || 'unset')}): ${s.email_configured ? 'Active' : 'Needs SMTP env'}
    </span>`;
    const smsPill = `<span class="channel-pill ${s.sms_configured ? 'active' : ''}">
      Phone SMS (${escapeHtml(s.phone_target || 'unset')}): ${s.sms_configured ? 'Active' : 'Needs Twilio env'}
    </span>`;
    const pushPill = `<span class="channel-pill ${s.push_configured ? 'active' : ''}">
      Phone Push (ntfy): ${s.push_configured ? 'Active' : 'Optional'}
    </span>`;
    els.notifyChannels.innerHTML = `${emailPill}${smsPill}${pushPill}`;
  } catch {
    els.notifyChannels.innerHTML = '<span class="channel-pill">Status unavailable</span>';
  }
}

async function openInboxModal() {
  openModal(els.inboxModal);
  els.inboxList.innerHTML = '<p class="modal-hint">Loading messages from PostgreSQL...</p>';
  loadNotificationStatus();
  try {
    const res = await fetch('/api/contact', { headers: authHeaders() });
    if (res.status === 401) {
      closeModal(els.inboxModal);
      logoutAdmin();
      return;
    }
    if (!res.ok) throw new Error();
    const messages = await res.json();
    if (messages.length === 0) {
      els.inboxList.innerHTML = '<p class="modal-hint">No contact messages yet.</p>';
      return;
    }

    els.inboxList.innerHTML = messages
      .map(
        (m) => `
        <div class="inbox-item ${m.is_read ? '' : 'unread'}">
          <div class="inbox-item-top">
            <strong>${escapeHtml(m.name)}</strong>
            <span class="label-note">${new Date(m.created_at).toLocaleString()}</span>
          </div>
          <div class="inbox-meta">
            ${escapeHtml(m.email)} &bull; ${escapeHtml(m.phone)}
          </div>
          <span class="delivery-badge">Alert: ${escapeHtml(m.notification_status || 'saved_in_inbox')}</span>
          <p class="inbox-message">${escapeHtml(m.message)}</p>
          <div class="inbox-actions">
            <a class="btn btn-secondary btn-sm" href="mailto:${encodeURIComponent(m.email)}?subject=${encodeURIComponent('Re: Your message on my portfolio')}">
              <i class="fa-solid fa-reply"></i> Reply Email
            </a>
            <a class="btn btn-secondary btn-sm" href="tel:${escapeHtml(m.phone.replace(/\s+/g, ''))}">
              <i class="fa-solid fa-phone"></i> Call
            </a>
            ${
              !m.is_read
                ? `<button type="button" class="btn btn-secondary btn-sm" data-mark-read="${m.id}">Mark Read</button>`
                : ''
            }
            <button type="button" class="btn btn-danger btn-sm" data-del-msg="${m.id}">Delete</button>
          </div>
        </div>
      `
      )
      .join('');

    els.inboxList.querySelectorAll('[data-mark-read]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        await fetch(`/api/contact/${btn.dataset.markRead}/read`, {
          method: 'PATCH',
          headers: authHeaders(),
        });
        await openInboxModal();
        await loadUnreadCount();
      });
    });

    els.inboxList.querySelectorAll('[data-del-msg]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        await fetch(`/api/contact/${btn.dataset.delMsg}`, {
          method: 'DELETE',
          headers: authHeaders(),
        });
        await openInboxModal();
        await loadUnreadCount();
      });
    });
  } catch {
    els.inboxList.innerHTML = '<p class="form-feedback error">Could not load messages.</p>';
  }
}

/* --------------------------------------------------------------------------
   Event Listeners
   -------------------------------------------------------------------------- */
els.mobileMenuBtn.addEventListener('click', () => {
  const isOpen = els.navMenu.classList.toggle('open');
  els.mobileMenuBtn.setAttribute('aria-expanded', String(isOpen));
});

els.navMenu.querySelectorAll('a').forEach((link) => {
  link.addEventListener('click', () => {
    els.navMenu.classList.remove('open');
    els.mobileMenuBtn.setAttribute('aria-expanded', 'false');
  });
});

document.addEventListener('click', (e) => {
  if (
    els.navMenu.classList.contains('open') &&
    !els.navMenu.contains(e.target) &&
    !els.mobileMenuBtn.contains(e.target)
  ) {
    els.navMenu.classList.remove('open');
    els.mobileMenuBtn.setAttribute('aria-expanded', 'false');
  }
});

document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') {
    els.navMenu.classList.remove('open');
    els.mobileMenuBtn.setAttribute('aria-expanded', 'false');
  }
});

document.querySelectorAll('[data-close-modal]').forEach((trigger) => {
  trigger.addEventListener('click', () => {
    const target = document.getElementById(trigger.dataset.closeModal);
    if (target) closeModal(target);
  });
});

els.projectSearchInput.addEventListener('input', (e) => {
  state.searchQuery = e.target.value;
  renderProjects();
});

els.experienceFilters.querySelectorAll('.filter-pill').forEach((btn) => {
  btn.addEventListener('click', () => {
    state.selectedExpType = btn.dataset.expType;
    els.experienceFilters.querySelectorAll('.filter-pill').forEach((b) => b.classList.remove('active'));
    btn.classList.add('active');
    renderExperiences();
  });
});

els.adminAuthBtn.addEventListener('click', () => {
  if (state.isAdmin) {
    logoutAdmin();
  } else {
    requireAdminThen(() => showToast('Admin mode unlocked.'));
  }
});

els.editProfileBtn.addEventListener('click', () => requireAdminThen(openProfileModal));
els.portraitEditBtn.addEventListener('click', () => requireAdminThen(openProfileModal));
els.inboxBtn.addEventListener('click', () => requireAdminThen(openInboxModal));
if (els.testNotifyBtn) {
  els.testNotifyBtn.addEventListener('click', async () => {
    els.testNotifyBtn.disabled = true;
    try {
      const res = await fetch('/api/notifications/test', {
        method: 'POST',
        headers: authHeaders(),
      });
      if (!res.ok) {
        showToast(await parseErrorMessage(res, 'Failed to send test alert.'), true);
        return;
      }
      const data = await res.json();
      showToast(`Alert check: ${data.result}`);
      await loadNotificationStatus();
    } catch {
      showToast('Network error testing alerts.', true);
    } finally {
      els.testNotifyBtn.disabled = false;
    }
  });
}
els.addProjectBtn.addEventListener('click', () => requireAdminThen(() => openProjectModal(null)));
els.addExperienceBtn.addEventListener('click', () => requireAdminThen(() => openExperienceModal(null)));

els.adminLoginForm.addEventListener('submit', async (e) => {
  e.preventDefault();
  els.adminLoginError.classList.add('hidden');
  const password = els.adminPasswordInput.value;

  try {
    const res = await fetch('/api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ password }),
    });
    if (!res.ok) {
      els.adminLoginError.textContent = await parseErrorMessage(res, 'Invalid password.');
      els.adminLoginError.classList.remove('hidden');
      return;
    }
    const data = await res.json();
    state.adminToken = data.token;
    state.isAdmin = true;
    localStorage.setItem(TOKEN_STORAGE_KEY, data.token);
    closeModal(els.adminLoginModal);
    updateAdminUI();
    showToast('Admin mode unlocked.');

    if (typeof state.pendingActionAfterLogin === 'function') {
      const next = state.pendingActionAfterLogin;
      state.pendingActionAfterLogin = null;
      next();
    }
  } catch {
    els.adminLoginError.textContent = 'Connection error. Please try again.';
    els.adminLoginError.classList.remove('hidden');
  }
});

/* Profile Image & Resume Upload Previews + Submit */
els.profileImageFileInput.addEventListener('change', (e) => {
  const file = e.target.files[0];
  if (!file) return;
  els.profileFileNameLabel.textContent = file.name;
  els.profileImageUrlInput.value = '';
  const reader = new FileReader();
  reader.onload = (ev) => {
    els.profilePreviewImg.src = ev.target.result;
    els.profilePreviewWrap.classList.remove('hidden');
  };
  reader.readAsDataURL(file);
});

els.profileImageUrlInput.addEventListener('input', (e) => {
  const val = e.target.value.trim();
  if (val) {
    els.profileImageFileInput.value = '';
    els.profileFileNameLabel.textContent = 'Upload new photo (JPG, PNG, WEBP)';
    els.profilePreviewImg.src = val;
    els.profilePreviewWrap.classList.remove('hidden');
  }
});

els.profileResumeFileInput.addEventListener('change', (e) => {
  const file = e.target.files[0];
  if (file) {
    els.resumeFileNameLabel.textContent = file.name;
  }
});

els.profileForm.addEventListener('submit', async (e) => {
  e.preventDefault();
  els.profileFormError.classList.add('hidden');
  els.profileSubmitBtn.disabled = true;

  const formData = new FormData();
  formData.append('full_name', els.profileFullNameInput.value.trim());
  formData.append('status_badge', els.profileBadgeInput.value.trim());
  formData.append('headline', els.profileHeadlineInput.value.trim());
  formData.append('bio', els.profileBioInput.value.trim());
  formData.append('profile_image_url', els.profileImageUrlInput.value.trim());
  if (els.profileImageFileInput.files[0]) {
    formData.append('profile_image_file', els.profileImageFileInput.files[0]);
  }
  if (els.profileResumeFileInput.files[0]) {
    formData.append('resume_file', els.profileResumeFileInput.files[0]);
  }

  try {
    const res = await fetch('/api/profile', {
      method: 'PUT',
      headers: authHeaders(),
      body: formData,
    });
    if (res.status === 401) {
      closeModal(els.profileModal);
      logoutAdmin();
      return;
    }
    if (!res.ok) {
      els.profileFormError.textContent = await parseErrorMessage(
        res,
        'Could not update profile or resume.'
      );
      els.profileFormError.classList.remove('hidden');
      return;
    }
    state.profile = await res.json();
    applyProfileToUI(state.profile);
    closeModal(els.profileModal);
    showToast('Profile & Resume updated in PostgreSQL!');
  } catch {
    els.profileFormError.textContent = 'Network error saving profile.';
    els.profileFormError.classList.remove('hidden');
  } finally {
    els.profileSubmitBtn.disabled = false;
  }
});

/* Experience Form Submit */
els.experienceForm.addEventListener('submit', async (e) => {
  e.preventDefault();
  els.expFormError.classList.add('hidden');
  els.expSubmitBtn.disabled = true;

  const expId = els.expIdInput.value.trim();
  const isEditing = Boolean(expId);

  const payload = {
    entry_type: els.expTypeInput.value,
    period: els.expPeriodInput.value.trim(),
    role: els.expRoleInput.value.trim(),
    organization: els.expOrgInput.value.trim(),
    subtitle: els.expSubtitleInput.value.trim() || null,
    location: els.expLocationInput.value.trim() || null,
    is_current: els.expCurrentInput.checked,
    highlights: els.expHighlightsInput.value.trim(),
  };

  try {
    const res = await fetch(isEditing ? `/api/experiences/${expId}` : '/api/experiences', {
      method: isEditing ? 'PUT' : 'POST',
      headers: authHeaders({ 'Content-Type': 'application/json' }),
      body: JSON.stringify(payload),
    });
    if (res.status === 401) {
      closeModal(els.experienceModal);
      logoutAdmin();
      return;
    }
    if (!res.ok) {
      els.expFormError.textContent = await parseErrorMessage(
        res,
        'Could not save job/internship entry.'
      );
      els.expFormError.classList.remove('hidden');
      return;
    }
    closeModal(els.experienceModal);
    showToast(isEditing ? 'Career entry updated!' : 'Job / Internship added!');
    await loadExperiences();
  } catch {
    els.expFormError.textContent = 'Network error saving career entry.';
    els.expFormError.classList.remove('hidden');
  } finally {
    els.expSubmitBtn.disabled = false;
  }
});

/* Project Image Preview & Form Submit */
els.projectImageFileInput.addEventListener('change', (e) => {
  const file = e.target.files[0];
  if (!file) return;
  state.clearExistingImage = false;
  els.fileNameLabel.textContent = file.name;
  els.projectImageUrlInput.value = '';
  const reader = new FileReader();
  reader.onload = (ev) => resetImagePreview(ev.target.result);
  reader.readAsDataURL(file);
});

els.projectImageUrlInput.addEventListener('input', (e) => {
  const val = e.target.value.trim();
  if (val) {
    state.clearExistingImage = false;
    els.projectImageFileInput.value = '';
    els.fileNameLabel.textContent = 'Choose image (JPG, PNG, WEBP, max 5MB)';
    resetImagePreview(val);
  }
});

els.clearImageBtn.addEventListener('click', () => {
  state.clearExistingImage = true;
  els.projectImageFileInput.value = '';
  els.projectImageUrlInput.value = '';
  els.fileNameLabel.textContent = 'Choose image (JPG, PNG, WEBP, max 5MB)';
  resetImagePreview('');
});

els.projectForm.addEventListener('submit', async (e) => {
  e.preventDefault();
  els.projectFormError.classList.add('hidden');
  els.projectSubmitBtn.disabled = true;

  const projectId = els.projectIdInput.value.trim();
  const isEditing = Boolean(projectId);

  const formData = new FormData();
  formData.append('title', els.projectTitleInput.value.trim());
  formData.append('category', els.projectCategoryInput.value.trim());
  formData.append('tools', els.projectToolsInput.value.trim());
  formData.append('live_url', els.projectLiveUrlInput.value.trim());
  formData.append('github_url', els.projectGithubUrlInput.value.trim());
  formData.append('image_url', els.projectImageUrlInput.value.trim());
  formData.append('description', els.projectDescInput.value.trim());
  if (isEditing) {
    formData.append('clear_image', String(state.clearExistingImage));
  }
  if (els.projectImageFileInput.files[0]) {
    formData.append('image_file', els.projectImageFileInput.files[0]);
  }

  try {
    const res = await fetch(isEditing ? `/api/projects/${projectId}` : '/api/projects', {
      method: isEditing ? 'PUT' : 'POST',
      headers: authHeaders(),
      body: formData,
    });

    if (res.status === 401) {
      closeModal(els.projectModal);
      logoutAdmin();
      return;
    }

    if (!res.ok) {
      els.projectFormError.textContent = await parseErrorMessage(
        res,
        'Could not save project. Check your inputs.'
      );
      els.projectFormError.classList.remove('hidden');
      return;
    }

    closeModal(els.projectModal);
    showToast(isEditing ? 'Project updated in PostgreSQL!' : 'New project added to portfolio!');
    await loadProjects();
  } catch {
    els.projectFormError.textContent = 'Network error saving project.';
    els.projectFormError.classList.remove('hidden');
  } finally {
    els.projectSubmitBtn.disabled = false;
  }
});

els.contactForm.addEventListener('submit', async (e) => {
  e.preventDefault();
  els.contactFeedback.className = 'form-feedback hidden';
  els.contactSubmitBtn.disabled = true;

  const payload = {
    name: document.getElementById('contactName').value.trim(),
    email: document.getElementById('contactEmail').value.trim(),
    phone: document.getElementById('contactPhone').value.trim(),
    message: document.getElementById('contactMessage').value.trim(),
  };

  try {
    const res = await fetch('/api/contact', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });

    if (!res.ok) {
      els.contactFeedback.textContent = await parseErrorMessage(
        res,
        'Please check all fields and try again.'
      );
      els.contactFeedback.className = 'form-feedback error';
      return;
    }

    els.contactForm.reset();
    els.contactFeedback.textContent = 'Thank you! Your message has been saved.';
    els.contactFeedback.className = 'form-feedback success';
    showToast('Message sent successfully!');
    loadUnreadCount();
  } catch {
    els.contactFeedback.textContent = 'Unable to reach backend. Please try again.';
    els.contactFeedback.className = 'form-feedback error';
  } finally {
    els.contactSubmitBtn.disabled = false;
  }
});

function animateHeroTypography() {
  if (isReducedMotion()) return;

  // Typewriter reveal on the hero status badge after the intro curtain opens
  const badge = els.heroStatusBadge;
  if (badge && !badge.dataset.typedOnce) {
    badge.dataset.typedOnce = '1';
    const fullText = badge.textContent.trim();
    badge.textContent = '';
    const textSpan = document.createElement('span');
    const caret = document.createElement('span');
    caret.className = 'type-caret';
    caret.setAttribute('aria-hidden', 'true');
    badge.appendChild(textSpan);
    badge.appendChild(caret);

    let idx = 0;
    const startTyping = () => {
      const timer = setInterval(() => {
        idx += 1;
        textSpan.textContent = fullText.slice(0, idx);
        if (idx >= fullText.length) {
          clearInterval(timer);
          setTimeout(() => caret.remove(), 2200);
        }
      }, 24);
    };
    setTimeout(startTyping, 120);
  }

  // Smooth metric count-up animation
  document.querySelectorAll('.hero-metrics .metric-item strong').forEach((el) => {
    const raw = el.textContent.trim();
    const match = raw.match(/^(\d+(?:\.\d+)?)(.*)$/);
    if (!match) return;
    const targetVal = parseFloat(match[1]);
    const suffix = match[2] || '';
    const isDecimal = match[1].includes('.');
    const duration = 900;
    const startTime = performance.now();

    const step = (now) => {
      if (now < startTime) {
        requestAnimationFrame(step);
        return;
      }
      const t = Math.min((now - startTime) / duration, 1);
      const eased = 1 - Math.pow(1 - t, 3);
      const current = targetVal * eased;
      el.textContent = `${isDecimal ? current.toFixed(1) : Math.round(current)}${suffix}`;
      if (t < 1) {
        requestAnimationFrame(step);
      } else {
        el.textContent = raw;
      }
    };
    requestAnimationFrame(step);
  });
}

// Initialize on load
(async function init() {
  initCinematicIntro();
  initNeuralCanvas();
  initRevealObserver();
  initGSAPScrollAnimations();
  initScrollEffects();
  initSectionNavigationAndScrollSpy();
  bindSpotlightCards();
  await verifyExistingSession();
  await Promise.all([loadProfile(), loadProjects(), loadExperiences()]);
  animateHeroTypography();
})();
