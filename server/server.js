const express = require('express');
const path = require('path');

const app = express();
const PORT = 3000;

// Безопасное получение API-ключа из переменных окружения
// Если ключ не задан, автоматически включается резервный каталог FALLBACK_MOVIES
const API_KEY = process.env.KP_API_KEY || 'YOUR_API_KEY_HERE';
const API_BASE = 'https://kinopoiskapiunofficial.tech/api';
// Раздача статических файлов клиентской части
app.use(express.static(path.join(__dirname, '..', 'public')));

const FALLBACK_MOVIES = [
  {
    id: 435,
    title: 'Зеленая миля',
    year: '1999',
    rating: 9.1,
    genre: 'драма, фэнтези, криминал',
    poster: 'https://kinopoiskapiunofficial.tech',
    description: 'Пол Эджкомб — начальник блока смертников в тюрьме «Холодная гора», где появляется необычный заключенный Джон Коффи.'
  },
  {
    id: 326,
    title: 'Побег из Шоушенка',
    year: '1994',
    rating: 9.1,
    genre: 'драма',
    poster: 'https://kinopoiskapiunofficial.tech',
    description: 'Бухгалтер Энди Дюфрейн обвинён в убийстве собственной жены и её любовника и приговорён к пожизненному заключению.'
  },
  {
    id: 258687,
    title: 'Интерстеллар',
    year: '2014',
    rating: 8.6,
    genre: 'фантастика, драма, приключения',
    poster: 'https://kinopoiskapiunofficial.tech',
    description: 'Когда засуха приводит человечество к продовольственному кризису, коллектив исследователей отправляется сквозь червоточину в космос.'
  },
  {
    id: 447301,
    title: 'Начало',
    year: '2010',
    rating: 8.7,
    genre: 'фантастика, боевик, триллер',
    poster: 'https://kinopoiskapiunofficial.tech',
    description: 'Кобб — талантливый вор, лучший из лучших в опасном искусстве извлечения: он крадет ценные секреты из глубин подсознания во время сна.'
  }
];

function normalizeMovie(raw) {
  return {
    id: raw.kinopoiskId || raw.filmId,
    title: raw.nameRu || raw.nameEn || raw.nameOriginal || 'Без названия',
    year: String(raw.year || '—'),
    rating: Number(raw.ratingKinopoisk || raw.rating || 0),
    genre: Array.isArray(raw.genres) ? raw.genres.map(g => g.genre).join(', ') : 'кино',
    poster: raw.posterUrlPreview || raw.posterUrl || '',
    description: raw.description || 'Описание отсутствует.'
  };
}

app.get('/api/movies', async (req, res) => {
  const query = (req.query.query || '').trim();
  try {
    if (API_KEY === 'YOUR_API_KEY_HERE') throw new Error('Локальный режим');

    const endpoint = query
      ? `${API_BASE}/v2.1/films/search-by-keyword?keyword=${encodeURIComponent(query)}&page=1`
      : `${API_BASE}/v2.2/films/collections?type=TOP_POPULAR_ALL&page=1`;

    const response = await fetch(endpoint, {
      headers: { 'X-API-KEY': API_KEY, 'Content-Type': 'application/json' }
    });

    if (!response.ok) throw new Error(`HTTP ошибка: ${response.status}`);

    const data = await response.json();
    const rawList = data.films || data.items || [];
    res.json(rawList.map(normalizeMovie));
  } catch (error) {
    const filtered = query
      ? FALLBACK_MOVIES.filter(m => m.title.toLowerCase().includes(query.toLowerCase()))
      : FALLBACK_MOVIES;
    res.json(filtered);
  }
});

app.get('/api/movies/:id', async (req, res) => {
  const movieId = Number(req.params.id);
  try {
    if (API_KEY === 'YOUR_API_KEY_HERE') throw new Error('Локальный режим');

    const response = await fetch(`${API_BASE}/v2.2/films/${movieId}`, {
      headers: { 'X-API-KEY': API_KEY, 'Content-Type': 'application/json' }
    });

    if (!response.ok) throw new Error('Фильм не найден');

    const raw = await response.json();
    res.json(normalizeMovie(raw));
  } catch (error) {
    const localMovie = FALLBACK_MOVIES.find(m => m.id === movieId);
    if (localMovie) return res.json(localMovie);
    res.status(404).json({ error: 'Информация о фильме не найдена' });
  }
});

app.listen(PORT, '0.0.0.0', () => {
  console.log(`Сервер электронного каталога запущен: http://localhost:${PORT}`);
});
