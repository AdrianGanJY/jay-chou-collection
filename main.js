import { albums } from './data.js';

// ===== DOM Elements =====
const albumListEl = document.getElementById('album-list');
const searchEl = document.getElementById('search');
const welcomeEl = document.getElementById('welcome');
const lyricViewEl = document.getElementById('lyric-view');
const lyricTitleEl = document.getElementById('lyric-title');
const lyricAlbumBadgeEl = document.getElementById('lyric-album-badge');
const lyricBodyEl = document.getElementById('lyric-body');
const metaComposerEl = document.getElementById('meta-composer');
const metaLyricistEl = document.getElementById('meta-lyricist');
const metaArrangerEl = document.getElementById('meta-arranger');
const menuToggleEl = document.getElementById('menu-toggle');
const sidebarEl = document.getElementById('sidebar');
const statAlbumsEl = document.getElementById('stat-albums');
const statSongsEl = document.getElementById('stat-songs');

// ===== State =====
let activeSongId = null;

// ===== Init =====
function init() {
  // Stats
  const totalSongs = albums.reduce((sum, a) => sum + a.songs.length, 0);
  statAlbumsEl.textContent = `${albums.length} 张专辑`;
  statSongsEl.textContent = `${totalSongs} 首歌曲`;

  renderAlbumList(albums);
  bindEvents();
}

// ===== Render Album List =====
function renderAlbumList(filteredAlbums) {
  albumListEl.innerHTML = '';

  if (filteredAlbums.length === 0) {
    albumListEl.innerHTML = '<div class="no-results">没有找到匹配的歌曲</div>';
    return;
  }

  filteredAlbums.forEach(album => {
    const group = document.createElement('div');
    group.className = 'album-group';
    group.dataset.albumId = album.id;

    // Album header
    const header = document.createElement('div');
    header.className = 'album-header';
    header.innerHTML = `
      <span class="album-num">${String(album.id).padStart(2, '0')}</span>
      <div class="album-info">
        <div class="album-name">${album.name}</div>
        <div class="album-year">${album.year}</div>
      </div>
      <span class="album-chevron">▶</span>
    `;

    header.addEventListener('click', () => {
      group.classList.toggle('open');
    });

    // Song list
    const songList = document.createElement('div');
    songList.className = 'song-list';

    album.songs.forEach(song => {
      const item = document.createElement('div');
      item.className = 'song-item';
      item.dataset.songKey = `${album.id}-${song.track}`;
      item.innerHTML = `
        <span class="song-track-num">${String(song.track).padStart(2, '0')}</span>
        <span class="song-name">${song.name}</span>
      `;

      item.addEventListener('click', () => {
        showLyric(album, song);

        // Update active state
        document.querySelectorAll('.song-item.active').forEach(el => el.classList.remove('active'));
        item.classList.add('active');

        // Close mobile sidebar
        sidebarEl.classList.remove('open');
      });

      songList.appendChild(item);
    });

    group.appendChild(header);
    group.appendChild(songList);
    albumListEl.appendChild(group);
  });
}

// ===== Show Lyric =====
function showLyric(album, song) {
  welcomeEl.classList.add('hidden');
  lyricViewEl.classList.remove('hidden');

  // Force re-animation
  lyricViewEl.style.animation = 'none';
  lyricViewEl.offsetHeight; // trigger reflow
  lyricViewEl.style.animation = '';

  lyricAlbumBadgeEl.textContent = `${album.name} · ${album.year}`;
  lyricTitleEl.textContent = song.name;
  metaComposerEl.textContent = song.composer;
  metaLyricistEl.textContent = song.lyricist;
  metaArrangerEl.textContent = song.arranger;

  // Render lyrics
  const lines = song.lyrics.split('\n');
  lyricBodyEl.innerHTML = lines.map(line => {
    if (line.trim() === '') {
      return '<div class="lyric-break"></div>';
    }
    return `<div class="lyric-line">${escapeHtml(line)}</div>`;
  }).join('');

  // Scroll to top
  document.getElementById('main').scrollTo(0, 0);

  // Update URL hash
  activeSongId = `${album.id}-${song.track}`;
  history.replaceState(null, '', `#${album.id}-${song.track}`);
}

// ===== Search =====
function handleSearch(query) {
  query = query.trim().toLowerCase();

  if (!query) {
    renderAlbumList(albums);
    return;
  }

  // Filter albums and songs
  const filtered = albums
    .map(album => {
      const matchingSongs = album.songs.filter(song =>
        song.name.toLowerCase().includes(query) ||
        song.composer.toLowerCase().includes(query) ||
        song.lyricist.toLowerCase().includes(query) ||
        song.arranger.toLowerCase().includes(query) ||
        song.lyrics.toLowerCase().includes(query)
      );

      if (matchingSongs.length > 0 || album.name.toLowerCase().includes(query)) {
        return {
          ...album,
          songs: matchingSongs.length > 0 ? matchingSongs : album.songs
        };
      }
      return null;
    })
    .filter(Boolean);

  renderAlbumList(filtered);

  // Auto-expand all groups when searching
  if (query) {
    document.querySelectorAll('.album-group').forEach(g => g.classList.add('open'));
  }
}

// ===== Events =====
function bindEvents() {
  // Search
  let searchTimeout;
  searchEl.addEventListener('input', (e) => {
    clearTimeout(searchTimeout);
    searchTimeout = setTimeout(() => handleSearch(e.target.value), 200);
  });

  // Mobile menu toggle
  menuToggleEl.addEventListener('click', () => {
    sidebarEl.classList.toggle('open');
  });

  // Close sidebar on main click (mobile)
  document.getElementById('main').addEventListener('click', () => {
    sidebarEl.classList.remove('open');
  });

  // Handle hash on load
  if (window.location.hash) {
    const hash = window.location.hash.slice(1);
    const [albumId, trackNum] = hash.split('-').map(Number);
    const album = albums.find(a => a.id === albumId);
    if (album) {
      const song = album.songs.find(s => s.track === trackNum);
      if (song) {
        showLyric(album, song);

        // Open the album and mark song active
        setTimeout(() => {
          const group = document.querySelector(`.album-group[data-album-id="${albumId}"]`);
          if (group) {
            group.classList.add('open');
            const songItem = group.querySelector(`.song-item[data-song-key="${albumId}-${trackNum}"]`);
            if (songItem) songItem.classList.add('active');
          }
        }, 100);
      }
    }
  }

  // Keyboard shortcuts
  document.addEventListener('keydown', (e) => {
    // Ctrl/Cmd + K to focus search
    if ((e.ctrlKey || e.metaKey) && e.key === 'k') {
      e.preventDefault();
      searchEl.focus();
    }

    // Escape to clear search
    if (e.key === 'Escape' && document.activeElement === searchEl) {
      searchEl.value = '';
      handleSearch('');
      searchEl.blur();
    }
  });
}

// ===== Utilities =====
function escapeHtml(text) {
  const div = document.createElement('div');
  div.textContent = text;
  return div.innerHTML;
}

// ===== Start =====
init();
