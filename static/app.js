/**
 * Portfolio Frontend Controller
 * Connects UI with FastAPI + PostgreSQL backend endpoints.
 */

const TOKEN_STORAGE_KEY = 'portfolio_admin_token';

const state = {
  projects: [],
  selectedCategory: 'All',
  searchQuery: '',
  adminToken: localStorage.getItem(TOKEN_STORAGE_KEY) || '',
  isAdmin: false,
  pendingActionAfterLogin: null,
  clearExistingImage: false,
};

const els = {
  navbar: document.getElementById('navbar'),
  mobileMenuBtn: document.getElementById('mobileMenuBtn'),
  navMenu: document.getElementById('navMenu'),
  adminAuthBtn: document.getElementById('adminAuthBtn'),
  inboxBtn: document.getElementById('inboxBtn'),
  unreadBadge: document.getElementById('unreadBadge'),
  projectCountMetric: document.getElementById('projectCountMetric'),
  categoryFilters: document.getElementById('categoryFilters'),
  projectSearchInput: document.getElementById('projectSearchInput'),
  projectsGrid: document.getElementById('projectsGrid'),
  addProjectBtn: document.getElementById('addProjectBtn'),

  contactForm: document.getElementById('contactForm'),
  contactFeedback: document.getElementById('contactFeedback'),
  contactSubmitBtn: document.getElementById('contactSubmitBtn'),

  adminLoginModal: document.getElementById('adminLoginModal'),
  adminLoginForm: document.getElementById('adminLoginForm'),
  adminPasswordInput: document.getElementById('adminPasswordInput'),
  adminLoginError: document.getElementById('adminLoginError'),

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
   Admin Session Management
   -------------------------------------------------------------------------- */
function updateAdminUI() {
  if (state.isAdmin) {
    els.adminAuthBtn.innerHTML = '<i class="fa-solid fa-unlock"></i><span>Logout</span>';
    els.inboxBtn.classList.remove('hidden');
    loadUnreadCount();
  } else {
    els.adminAuthBtn.innerHTML = '<i class="fa-solid fa-lock"></i><span>Admin</span>';
    els.inboxBtn.classList.add('hidden');
    els.unreadBadge.classList.add('hidden');
  }
  renderProjects();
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
  } catch (err) {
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
    .map((project) => {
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
        <article class="project-card">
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
      const msg = await parseErrorMessage(res, 'Failed to delete project.');
      showToast(msg, true);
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

async function openInboxModal() {
  openModal(els.inboxModal);
  els.inboxList.innerHTML = '<p class="modal-hint">Loading messages from PostgreSQL...</p>';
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
          <p class="inbox-message">${escapeHtml(m.message)}</p>
          <div class="inbox-actions">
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
window.addEventListener('scroll', () => {
  els.navbar.classList.toggle('scrolled', window.scrollY > 24);
});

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

els.adminAuthBtn.addEventListener('click', () => {
  if (state.isAdmin) {
    logoutAdmin();
  } else {
    requireAdminThen(() => {
      showToast('Admin mode unlocked.');
    });
  }
});

els.inboxBtn.addEventListener('click', () => {
  requireAdminThen(openInboxModal);
});

els.addProjectBtn.addEventListener('click', () => {
  requireAdminThen(() => openProjectModal(null));
});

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

// Initialize on load
(async function init() {
  await verifyExistingSession();
  await loadProjects();
})();
