const moviesGrid = document.getElementById('moviesGrid');
const searchInput = document.getElementById('searchInput');
const sortSelect = document.getElementById('sortSelect');
const tabAll = document.getElementById('tabAll');
const tabFav = document.getElementById('tabFav');
const favCount = document.getElementById('favCount');
const statusMessage = document.getElementById('statusMessage');
const movieModal = document.getElementById('movieModal');
const modalBody = document.getElementById('modalBody');
const closeModalBtn = document.getElementById('closeModalBtn');

const STORAGE_KEY = 'favorite_movies_catalog';
const PLACEHOLDER_IMG = 'https://placeholder.com';

let currentMovies = [];
let activeTab = 'all';

function getFavorites() {
  try { return JSON.parse(localStorage.getItem(STORAGE_KEY)) || []; }
  catch (e) { return []; }
}

function saveFavorites(list) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(list));
  favCount.textContent = list.length;
}

function isFavorite(id) {
  return getFavorites().some(item => item.id === id);
}

function toggleFavorite(movie) {
  const favorites = getFavorites();
  const exists = favorites.some(item => item.id === movie.id);
  const updated = exists
    ? favorites.filter(item => item.id !== movie.id)
    : [...favorites, movie];
  saveFavorites(updated);
  renderMovies();
}

function debounce(fn, delay = 400) {
  let timerId = null;
  return (...args) => {
    clearTimeout(timerId);
    timerId = setTimeout(() => fn(...args), delay);
  };
}

async function fetchMovies(query = '') {
  statusMessage.textContent = 'Загрузка каталога...';
  moviesGrid.innerHTML = '';
  try {
    const url = query ? `/api/movies?query=${encodeURIComponent(query)}` : '/api/movies';
    const response = await fetch(url);
    if (!response.ok) throw new Error('Ошибка сервера');
    currentMovies = await response.json();
    statusMessage.textContent = '';
    renderMovies();
  } catch (error) {
    statusMessage.textContent = 'Не удалось загрузить данные.';
  }
}

function getSortedMovies(list) {
  const mode = sortSelect.value;
  const copy = [...list];
  if (mode === 'rating') return copy.sort((a, b) => b.rating - a.rating);
  if (mode === 'year') return copy.sort((a, b) => Number(b.year) - Number(a.year));
  return copy;
}

function renderMovies() {
  const sourceList = activeTab === 'fav' ? getFavorites() : currentMovies;
  const preparedList = getSortedMovies(sourceList);
  moviesGrid.innerHTML = '';

  if (!preparedList.length) {
    statusMessage.textContent = activeTab === 'fav'
      ? 'Список избранного пока пуст.'
      : 'По вашему запросу фильмы не найдены.';
    return;
  }

  statusMessage.textContent = '';
  const fragment = document.createDocumentFragment();

  preparedList.forEach(movie => {
    const saved = isFavorite(movie.id);
    const card = document.createElement('article');
    card.className = 'movie-card';
    card.innerHTML = `
      <div class="movie-poster-wrap">
        <img class="movie-poster" src="${movie.poster || PLACEHOLDER_IMG}" alt="${movie.title}">
        <span class="movie-rating">★ ${movie.rating > 0 ? movie.rating.toFixed(1) : 'Н/Д'}</span>
      </div>
      <div class="movie-info">
        <div>
          <h2 class="movie-title">${movie.title}</h2>
          <p class="movie-meta">${movie.year} • ${movie.genre}</p>
        </div>
        <button class="fav-btn ${saved ? 'saved' : ''}" type="button">
          ${saved ? '✓ В избранном' : '+ В избранное'}
        </button>
      </div>
    `;
    card.querySelector('img').onerror = (e) => { e.target.src = PLACEHOLDER_IMG; };
    card.querySelector('.fav-btn').addEventListener('click', (e) => {
      e.stopPropagation();
      toggleFavorite(movie);
    });
    card.addEventListener('click', () => openMovieModal(movie.id, movie));
    fragment.appendChild(card);
  });

  moviesGrid.appendChild(fragment);
}

async function openMovieModal(id, fallbackData) {
  let movie = fallbackData;
  try {
    const res = await fetch(`/api/movies/${id}`);
    if (res.ok) movie = { ...fallbackData, ...(await res.json()) };
  } catch (e) {}

  modalBody.innerHTML = `
    <img src="${movie.poster || PLACEHOLDER_IMG}" alt="${movie.title}">
    <div class="modal-details">
      <h2>${movie.title} (${movie.year})</h2>
      <p class="movie-meta">Жанр: ${movie.genre} | Рейтинг: ★ ${movie.rating || 'Н/Д'}</p>
      <p>${movie.description}</p>
    </div>
  `;
  modalBody.querySelector('img').onerror = (e) => { e.target.src = PLACEHOLDER_IMG; };
  movieModal.classList.add('open');
}

searchInput.addEventListener('input', debounce((e) => {
  activeTab = 'all';
  tabAll.classList.add('active');
  tabFav.classList.remove('active');
  fetchMovies(e.target.value.trim());
}, 400));

sortSelect.addEventListener('change', renderMovies);

tabAll.addEventListener('click', () => {
  activeTab = 'all';
  tabAll.classList.add('active');
  tabFav.classList.remove('active');
  renderMovies();
});

tabFav.addEventListener('click', () => {
  activeTab = 'fav';
  tabFav.classList.add('active');
  tabAll.classList.remove('active');
  renderMovies();
});

closeModalBtn.addEventListener('click', () => movieModal.classList.remove('open'));
movieModal.addEventListener('click', (e) => { if (e.target === movieModal) movieModal.classList.remove('open'); });
document.addEventListener('keydown', (e) => { if (e.key === 'Escape') movieModal.classList.remove('open'); });

favCount.textContent = getFavorites().length;
fetchMovies();
