/* --- KONFIGURASI --- */
const LS_KEY = "melon_admin_mode_v1"; 
// GANTI DENGAN API KEY OMDB ANDA (Cek email dari OMDb)
const API_KEY = "d23a3ab2"; 

/* --- DATA BAWAAN (DUMMY) --- */
const STARTER_IDS = ["tt15398776", "tt1630029", "tt9362722", "tt0468569"];
const DUMMY_DATA = {
    "tt15398776": { ratings: [5, 5, 5, 4, 5], reviews: [{ text: "Masterpiece Nolan!", date: Date.now() - 100000000 }] },
    "tt1630029": { ratings: [5, 4, 5, 3], reviews: [{ text: "Visual airnya memanjakan mata.", date: Date.now() - 200000000 }] },
    "tt9362722": { ratings: [5, 5, 5, 5, 5], reviews: [{ text: "Animasi terbaik tahun ini.", date: Date.now() - 300000000 }] }
};

let movies = [];
let currentMovieId = null;

document.addEventListener('DOMContentLoaded', () => {
    loadData();
    lucide.createIcons();
});

/* --- DATA HANDLING --- */
async function loadData() {
    const raw = localStorage.getItem(LS_KEY);
    if (!raw) {
        await initStarterMovies();
    } else {
        try {
            movies = JSON.parse(raw);
            if (movies.length === 0 && confirm("Data kosong. Muat data contoh?")) {
                await initStarterMovies();
            } else {
                renderMovies();
                updateStats();
            }
        } catch {
            await initStarterMovies();
        }
    }
}

async function initStarterMovies() {
    const loading = document.getElementById('loading');
    loading.classList.remove('hidden');
    movies = []; // Reset

    for (const id of STARTER_IDS) {
        try {
            const res = await fetch(`https://www.omdbapi.com/?i=${id}&apikey=${API_KEY}`);
            const data = await res.json();
            if (data.Response === "True") {
                const dummy = DUMMY_DATA[id] || { ratings: [], reviews: [] };
                movies.push({
                    id: data.imdbID,
                    title: data.Title,
                    year: parseInt(data.Year) || 0,
                    poster: data.Poster,
                    genre: data.Genre,
                    imdbRating: data.imdbRating,
                    userRatings: dummy.ratings, 
                    reviews: dummy.reviews
                });
            }
        } catch (e) { console.error(e); }
    }
    
    saveData();
    loading.classList.add('hidden');
    renderMovies();
    updateStats();
}

function saveData() {
    localStorage.setItem(LS_KEY, JSON.stringify(movies));
    updateStats();
}

function resetData() {
    if(confirm("Hapus SEMUA data dan kembali ke awal? Tindakan ini tidak bisa dibatalkan.")) {
        localStorage.removeItem(LS_KEY);
        loadData(); // Reload starter data
    }
}

/* --- FITUR UTAMA --- */
function getAvg(ratings) {
    if (!ratings || ratings.length === 0) return 0;
    return (ratings.reduce((a, b) => a + b, 0) / ratings.length).toFixed(1);
}

function rateMovie(id, score) {
    const m = movies.find(x => x.id === id);
    if (m) {
        m.userRatings.push(score);
        saveData();
        renderMovies(); 
    }
}

// HAPUS FILM
function deleteMovie(id) {
    if (confirm("Yakin ingin menghapus film ini dari koleksi?")) {
        movies = movies.filter(m => m.id !== id);
        saveData();
        renderMovies();
    }
}

// TAMBAH FILM
async function addMovie() {
    const input = document.getElementById('add-input');
    const query = input.value.trim();
    if (!query) return;

    const btn = document.querySelector('.primary-btn');
    const originalText = btn.innerHTML;
    btn.innerHTML = 'Mencari...';

    try {
        const res = await fetch(`https://www.omdbapi.com/?t=${query}&apikey=${API_KEY}`);
        const data = await res.json();

        if (data.Response === "True") {
            if (movies.find(m => m.id === data.imdbID)) {
                alert("Film sudah ada!");
            } else {
                movies.unshift({
                    id: data.imdbID,
                    title: data.Title,
                    year: parseInt(data.Year) || 0,
                    poster: data.Poster,
                    genre: data.Genre,
                    imdbRating: data.imdbRating,
                    userRatings: [],
                    reviews: []
                });
                saveData();
                renderMovies();
                input.value = '';
            }
        } else {
            alert("Film tidak ditemukan.");
        }
    } catch (e) { alert("Gagal koneksi."); }
    
    btn.innerHTML = originalText;
}

/* --- IMPORT & EXPORT --- */
function exportData() {
    const dataStr = "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify(movies));
    const a = document.createElement('a');
    a.href = dataStr;
    a.download = "melon_backup.json";
    a.click();
}

function importData(input) {
    const file = input.files[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = function(e) {
        try {
            const json = JSON.parse(e.target.result);
            if (Array.isArray(json)) {
                if(confirm(`Ditemukan ${json.length} film dari file backup. Timpa data saat ini?`)) {
                    movies = json;
                    saveData();
                    renderMovies();
                    alert("Import berhasil!");
                }
            } else {
                alert("Format JSON salah.");
            }
        } catch (err) {
            alert("File rusak atau bukan JSON valid.");
        }
    };
    reader.readAsText(file);
    input.value = ''; // Reset input agar bisa import file sama lagi
}

/* --- MODAL REVIEW --- */
function openReviewModal(id) {
    currentMovieId = id;
    const m = movies.find(x => x.id === id);
    if (!m) return;

    document.getElementById('modal-title').innerText = `Ulasan: ${m.title}`;
    document.getElementById('review-modal').classList.remove('hidden');
    renderReviews(m);
}

function closeModal() {
    document.getElementById('review-modal').classList.add('hidden');
    currentMovieId = null;
}

function renderReviews(movie) {
    const container = document.getElementById('reviews-container');
    const emptyMsg = document.getElementById('empty-msg');
    container.innerHTML = '';

    if (!movie.reviews || movie.reviews.length === 0) {
        emptyMsg.classList.remove('hidden');
    } else {
        emptyMsg.classList.add('hidden');
        const sorted = [...movie.reviews].sort((a, b) => b.date - a.date);
        
        sorted.forEach(r => {
            const dateStr = new Date(r.date).toLocaleDateString("id-ID", { day: 'numeric', month: 'short', year: 'numeric' });
            const div = document.createElement('div');
            div.className = 'review-card';
            div.innerHTML = `<div class="review-text">"${r.text}"</div><span class="review-date">${dateStr}</span>`;
            container.appendChild(div);
        });
    }
}

function submitReview() {
    const input = document.getElementById('review-input');
    const text = input.value.trim();
    if (!text || !currentMovieId) return;

    const m = movies.find(x => x.id === currentMovieId);
    if (m) {
        m.reviews.push({ text: text, date: Date.now() });
        saveData();
        renderReviews(m);
        renderMovies(); // Update count
        input.value = '';
    }
}

/* --- RENDER UTAMA --- */
function renderMovies() {
    const container = document.getElementById('movie-list');
    const search = document.getElementById('search-query').value.toLowerCase();
    const sortBy = document.getElementById('sort-by').value;

    let filtered = movies.filter(m => m.title.toLowerCase().includes(search));

    filtered.sort((a, b) => {
        if (sortBy === 'title') return a.title.localeCompare(b.title);
        if (sortBy === 'year') return b.year - a.year;
        if (sortBy === 'rating') return getAvg(b.userRatings) - getAvg(a.userRatings);
    });

    container.innerHTML = filtered.map(m => {
        const avg = getAvg(m.userRatings);
        const count = m.userRatings.length;
        const reviewCount = m.reviews ? m.reviews.length : 0;
        
        let starsHtml = '';
        for (let i = 1; i <= 5; i++) {
            const active = i <= Math.round(avg) ? 'active' : '';
            starsHtml += `<button onclick="rateMovie('${m.id}', ${i})" class="star-btn ${active}">
                <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor" stroke="none"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/></svg>
            </button>`;
        }

        const posterSrc = (m.poster && m.poster !== 'N/A') ? m.poster : 'https://via.placeholder.com/85x125?text=No+Img';

        return `
            <div class="movie-item">
                <img src="${posterSrc}" class="poster-img">
                <div class="movie-content">
                    <div>
                        <h3 class="movie-title">${m.title} <span class="imdb-badge">IMDb ${m.imdbRating}</span></h3>
                        <div class="movie-meta">${m.year} • ${m.genre}</div>
                    </div>
                    
                    <div class="actions">
                        <div style="display:flex; flex-direction:column;">
                            <div class="star-group">${starsHtml}</div>
                            <div style="font-size:0.75rem; color:#94a3b8; margin-top:2px;">${avg} / 5 (${count} suara)</div>
                        </div>
                        
                        <div class="action-buttons">
                            <button onclick="openReviewModal('${m.id}')" class="review-btn">
                                <i data-lucide="message-square" width="14"></i> ${reviewCount}
                            </button>
                            
                            <button onclick="deleteMovie('${m.id}')" class="delete-btn" title="Hapus Film">
                                <i data-lucide="trash-2" width="14"></i>
                            </button>
                        </div>
                    </div>
                </div>
            </div>
        `;
    }).join('');
    
    lucide.createIcons();
}

function updateStats() {
    document.getElementById('total-movies').innerText = movies.length;
    const totalRev = movies.reduce((acc, m) => acc + (m.reviews ? m.reviews.length : 0), 0);
    document.getElementById('total-reviews').innerText = totalRev;
}