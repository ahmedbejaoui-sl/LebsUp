// ── State ──────────────────────────────────────────
const state = {
  category: 'hats',
  mode: null,       // 'upload' | 'url'
  pendingSrc: null  // blob URL or null (for URL mode src is typed in modal)
};

// ── Elements ────────────────────────────────────────
const fileInput    = document.getElementById('fileInput');
const uploadBtn    = document.getElementById('uploadBtn');
const urlBtn       = document.getElementById('urlBtn');
const nameModal    = document.getElementById('nameModal');
const modalTitle   = document.getElementById('modalTitle');
const pieceName    = document.getElementById('pieceName');
const imageURL     = document.getElementById('imageURL');
const urlField     = document.getElementById('urlField');
const confirmModal = document.getElementById('confirmModal');
const cancelModal  = document.getElementById('cancelModal');
const saveLookBtn  = document.getElementById('saveLookBtn');

const rows = {
  hats:   document.getElementById('row-hats'),
  shirts: document.getElementById('row-shirts'),
  pants:  document.getElementById('row-pants'),
  shoes:  document.getElementById('row-shoes')
};

const counts = {
  hats:   0,
  shirts: 0,
  pants:  0,
  shoes:  0
};

const icons = { hats:'🎩', shirts:'👔', pants:'👖', shoes:'👟' };

// ── Category pills ───────────────────────────────────
document.querySelectorAll('.category-pill').forEach(pill => {
  pill.addEventListener('click', () => {
    document.querySelectorAll('.category-pill').forEach(p => p.classList.remove('active'));
    pill.classList.add('active');
    state.category = pill.dataset.cat;
  });
});

// ── Upload from device ───────────────────────────────
uploadBtn.addEventListener('click', () => fileInput.click());

fileInput.addEventListener('change', e => {
  const file = e.target.files[0];
  if (!file) return;
  fileInput.value = '';
  state.mode = 'upload';
  state.pendingSrc = URL.createObjectURL(file);
  openModal('upload');
});

// ── Upload from URL ──────────────────────────────────
urlBtn.addEventListener('click', () => {
  state.mode = 'url';
  state.pendingSrc = null;
  openModal('url');
});

// ── Modal helpers ────────────────────────────────────
function openModal(mode) {
  pieceName.value = '';
  imageURL.value = '';
  urlField.style.display = mode === 'url' ? 'flex' : 'none';
  modalTitle.textContent = mode === 'url' ? 'Add via Link' : 'Name Your Piece';
  nameModal.classList.add('visible');
  setTimeout(() => pieceName.focus(), 300);
}

function closeModal() {
  nameModal.classList.remove('visible');
  if (state.pendingSrc) {
    URL.revokeObjectURL(state.pendingSrc);
    state.pendingSrc = null;
  }
  state.mode = null;
}

cancelModal.addEventListener('click', closeModal);
nameModal.addEventListener('click', e => { if (e.target === nameModal) closeModal(); });

// ── Confirm add ──────────────────────────────────────
confirmModal.addEventListener('click', () => {
  const name = pieceName.value.trim() || 'Untitled Piece';
  let src = state.mode === 'url' ? imageURL.value.trim() : state.pendingSrc;

  if (!src) { imageURL.style.borderColor = 'tomato'; return; }

  addToRow(state.category, src, name);
  nameModal.classList.remove('visible');
  state.pendingSrc = null;
  state.mode = null;
});

// ── Allow Enter key to confirm ────────────────────────
[pieceName, imageURL].forEach(input => {
  input.addEventListener('keydown', e => {
    if (e.key === 'Enter') confirmModal.click();
  });
});

// ── Add item to row ──────────────────────────────────
function addToRow(category, src, name) {
  const row = rows[category];
  if (!row) return;

  // Remove empty state if present
  const empty = row.querySelector('.empty-state');
  if (empty) empty.remove();

  // Build card
  const card = document.createElement('div');
  card.className = 'item-card';

  const imgWrap = document.createElement('div');
  imgWrap.className = 'item-img-wrap';

  const img = document.createElement('img');
  img.src = src;
  img.alt = name;
  img.loading = 'lazy';

  const delBtn = document.createElement('button');
  delBtn.className = 'item-delete';
  delBtn.innerHTML = '✕';
  delBtn.title = 'Remove';
  delBtn.addEventListener('click', () => {
    card.style.animation = 'fadeOut 0.25s ease both';
    card.addEventListener('animationend', () => {
      card.remove();
      counts[category]--;
      updateCount(category);
      if (rows[category].children.length === 0) showEmpty(category);
    });
  });

  imgWrap.appendChild(img);
  imgWrap.appendChild(delBtn);

  const nameEl = document.createElement('p');
  nameEl.className = 'item-name';
  nameEl.textContent = name;
  nameEl.title = name;

  card.appendChild(imgWrap);
  card.appendChild(nameEl);
  row.appendChild(card);

  counts[category]++;
  updateCount(category);
}

function updateCount(category) {
  const el = document.getElementById('count-' + category);
  if (!el) return;
  const n = counts[category];
  el.textContent = n === 0 ? '0 pieces' : n === 1 ? '1 piece' : n + ' pieces';
}

function showEmpty(category) {
  const row = rows[category];
  const empty = document.createElement('div');
  empty.className = 'empty-state';
  empty.innerHTML = `<span class="empty-icon">${icons[category]}</span><span class="empty-text">Add ${category}</span>`;
  row.appendChild(empty);
}

// ── Fade out keyframe (injected once) ────────────────
const style = document.createElement('style');
style.textContent = `@keyframes fadeOut { to { opacity:0; transform:scale(0.9); } }`;
document.head.appendChild(style);

// ── Save Look ─────────────────────────────────────────
saveLookBtn.addEventListener('click', () => {
  const total = Object.values(counts).reduce((a, b) => a + b, 0);
  if (total === 0) {
    saveLookBtn.textContent = '✦ Add pieces first!';
    setTimeout(() => { saveLookBtn.textContent = '✦ Save This Look'; }, 1800);
    return;
  }

  // Animate feedback
  saveLookBtn.textContent = '✦ Look Saved!';
  saveLookBtn.style.background = 'linear-gradient(135deg, #5a9a6b 0%, #3d7a50 100%)';
  saveLookBtn.style.borderColor = '#5a9a6b';
  setTimeout(() => {
    saveLookBtn.textContent = '✦ Save This Look';
    saveLookBtn.style.background = '';
    saveLookBtn.style.borderColor = '';
  }, 2000);
});