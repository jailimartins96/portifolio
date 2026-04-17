/* ===================================================
   Portfolio — Jaili Martins
   GitHub API integration + UI interactions
   =================================================== */

const GITHUB_USERNAME = 'jailimartins96';
const API_BASE = 'https://api.github.com';

// ── Language colors (subset of GitHub Linguist) ───────────────────────────────
const LANG_COLORS = {
  JavaScript: '#f7df1e',
  TypeScript: '#3178c6',
  PHP:        '#777bb3',
  HTML:       '#e34f26',
  CSS:        '#563d7c',
  Java:       '#b07219',
  Python:     '#3572A5',
  Vue:        '#42b883',
  Shell:      '#89e051',
  Ruby:       '#701516',
  Go:         '#00add8',
  Rust:       '#dea584',
  'C++':      '#f34b7d',
  C:          '#555',
  Kotlin:     '#A97BFF',
  Swift:      '#F05138',
  Dart:       '#00B4AB',
};

// ── State ─────────────────────────────────────────────────────────────────────
let allRepos = [];
let currentFilter = 'all';
let searchQuery = '';

// ── Navbar scroll effect ──────────────────────────────────────────────────────
const navbar = document.getElementById('navbar');
window.addEventListener('scroll', () => {
  navbar.classList.toggle('scrolled', window.scrollY > 50);
});

// ── Mobile menu ───────────────────────────────────────────────────────────────
const menuToggle = document.getElementById('menuToggle');
const navLinks   = document.querySelector('.nav-links');
menuToggle.addEventListener('click', () => {
  navLinks.classList.toggle('open');
  menuToggle.classList.toggle('open');
});
document.querySelectorAll('.nav-links a').forEach(link => {
  link.addEventListener('click', () => {
    navLinks.classList.remove('open');
    menuToggle.classList.remove('open');
  });
});

// ── Typewriter effect ─────────────────────────────────────────────────────────
const roles = [
  'Fullstack Developer',
  'PHP / Laravel Dev',
  'JavaScript Developer',
  'HTML & CSS Craftsman',
];
let roleIndex = 0, charIndex = 0, deleting = false;
const typedEl = document.getElementById('typedText');

function typeWriter() {
  const current = roles[roleIndex];
  if (deleting) {
    typedEl.textContent = current.slice(0, --charIndex);
    if (charIndex === 0) {
      deleting = false;
      roleIndex = (roleIndex + 1) % roles.length;
      setTimeout(typeWriter, 400);
      return;
    }
    setTimeout(typeWriter, 60);
  } else {
    typedEl.textContent = current.slice(0, ++charIndex);
    if (charIndex === current.length) {
      deleting = true;
      setTimeout(typeWriter, 2000);
      return;
    }
    setTimeout(typeWriter, 100);
  }
}
typeWriter();

// ── Footer year ───────────────────────────────────────────────────────────────
document.getElementById('footerYear').textContent = new Date().getFullYear();

// ── GitHub: fetch user profile ────────────────────────────────────────────────
async function fetchProfile() {
  try {
    const res = await fetch(`${API_BASE}/users/${GITHUB_USERNAME}`);
    if (!res.ok) throw new Error('profile fetch failed');
    const data = await res.json();
    document.getElementById('statRepos').textContent     = data.public_repos ?? '—';
    document.getElementById('statFollowers').textContent = data.followers    ?? '—';
    document.getElementById('statFollowing').textContent = data.following    ?? '—';
    if (data.avatar_url) {
      document.getElementById('avatarImg').src = data.avatar_url;
    }
  } catch (e) {
    console.warn('GitHub profile fetch error:', e);
  }
}

// ── GitHub: fetch all public repos ────────────────────────────────────────────
async function fetchRepos() {
  const perPage = 100;
  let page = 1;
  let collected = [];

  try {
    while (true) {
      const res = await fetch(
        `${API_BASE}/users/${GITHUB_USERNAME}/repos?sort=pushed&direction=desc&per_page=${perPage}&page=${page}`
      );
      if (!res.ok) throw new Error(`repos fetch failed (${res.status})`);
      const data = await res.json();
      collected = collected.concat(data);
      if (data.length < perPage) break;
      page++;
    }

    // Filter out forks (optional – remove the condition to show forks too)
    allRepos = collected.filter(r => !r.fork);
    renderProjects();
  } catch (e) {
    console.warn('GitHub repos fetch error:', e);
    document.getElementById('projectsGrid').innerHTML = `
      <div style="grid-column:1/-1;text-align:center;padding:3rem;color:var(--clr-text-muted)">
        <p>Não foi possível carregar os projetos do GitHub.</p>
        <a href="https://github.com/${GITHUB_USERNAME}?tab=repositories" target="_blank" class="btn btn-outline" style="margin-top:1rem">
          Ver no GitHub
        </a>
      </div>`;
  }
}

// ── Render / filter projects ──────────────────────────────────────────────────
function renderProjects() {
  const grid     = document.getElementById('projectsGrid');
  const noResult = document.getElementById('noResults');
  const q        = searchQuery.toLowerCase();

  let repos = allRepos.filter(r => {
    const langMatch =
      currentFilter === 'all' ? true :
      currentFilter === 'other'
        ? !['JavaScript','PHP','HTML','Java'].includes(r.language)
        : r.language === currentFilter;

    const searchMatch =
      q === '' ||
      r.name.toLowerCase().includes(q) ||
      (r.description || '').toLowerCase().includes(q) ||
      (r.language || '').toLowerCase().includes(q);

    return langMatch && searchMatch;
  });

  if (repos.length === 0) {
    grid.innerHTML = '';
    noResult.classList.remove('hidden');
    return;
  }
  noResult.classList.add('hidden');

  grid.innerHTML = repos.map(repo => {
    const lang      = repo.language || 'N/A';
    const langColor = LANG_COLORS[lang] || '#888';
    const desc      = repo.description || 'Sem descrição disponível.';
    const stars     = repo.stargazers_count;
    const forks     = repo.forks_count;
    const updated   = new Date(repo.pushed_at).toLocaleDateString('pt-BR', {
      day: '2-digit', month: 'short', year: 'numeric'
    });

    return `
      <div class="project-card" data-lang="${lang}">
        <div class="project-header">
          <svg class="project-icon" width="20" height="20" viewBox="0 0 24 24" fill="none"
               stroke="currentColor" stroke-width="2">
            <path d="M3 2l3 3-3 3M9 8h6M9 12h6M9 16h4"/>
            <rect x="3" y="2" width="18" height="20" rx="2" ry="2" opacity="0"/>
          </svg>
          <span class="project-name">${escHtml(repo.name)}</span>
          <a href="${repo.html_url}" target="_blank" rel="noopener" class="project-link"
             title="Ver no GitHub" aria-label="Ver no GitHub">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none"
                 stroke="currentColor" stroke-width="2">
              <path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/>
              <polyline points="15 3 21 3 21 9"/>
              <line x1="10" y1="14" x2="21" y2="3"/>
            </svg>
          </a>
        </div>
        <p class="project-desc">${escHtml(desc)}</p>
        <div class="project-footer">
          <div class="project-lang">
            <span class="lang-dot" style="background:${langColor}"></span>
            ${escHtml(lang)}
          </div>
          <div class="project-stats">
            ${stars > 0 ? `
            <span class="project-stat" title="Stars">
              <svg width="13" height="13" viewBox="0 0 24 24" fill="currentColor">
                <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/>
              </svg>
              ${stars}
            </span>` : ''}
            ${forks > 0 ? `
            <span class="project-stat" title="Forks">
              <svg width="13" height="13" viewBox="0 0 24 24" fill="none"
                   stroke="currentColor" stroke-width="2">
                <line x1="6" y1="3" x2="6" y2="15"/>
                <circle cx="18" cy="6" r="3"/>
                <circle cx="6" cy="18" r="3"/>
                <circle cx="6" cy="6" r="3"/>
                <path d="M18 9a9 9 0 0 1-9 9"/>
              </svg>
              ${forks}
            </span>` : ''}
            <span class="project-stat" title="Último push">
              <svg width="13" height="13" viewBox="0 0 24 24" fill="none"
                   stroke="currentColor" stroke-width="2">
                <circle cx="12" cy="12" r="10"/>
                <polyline points="12 6 12 12 16 14"/>
              </svg>
              ${updated}
            </span>
          </div>
        </div>
      </div>`;
  }).join('');
}

function escHtml(str) {
  return String(str)
    .replace(/&/g,'&amp;')
    .replace(/</g,'&lt;')
    .replace(/>/g,'&gt;')
    .replace(/"/g,'&quot;');
}

// ── Filter buttons ────────────────────────────────────────────────────────────
document.querySelectorAll('.filter-btn').forEach(btn => {
  btn.addEventListener('click', () => {
    document.querySelectorAll('.filter-btn').forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
    currentFilter = btn.dataset.filter;
    renderProjects();
  });
});

// ── Search input ──────────────────────────────────────────────────────────────
const searchInput = document.getElementById('searchInput');
searchInput.addEventListener('input', e => {
  searchQuery = e.target.value;
  renderProjects();
});

// ── Contato: número do WhatsApp (somente dígitos, com DDI 55 para Brasil) ──────
const WHATSAPP_NUMBER = '5585998173441';

// ── Atualiza o link de WhatsApp estático da seção de info ─────────────────────
const wppInfoLink = document.getElementById('whatsappLink');
if (wppInfoLink && WHATSAPP_NUMBER !== '55SEU_NUMERO') {
  wppInfoLink.href = `https://wa.me/${WHATSAPP_NUMBER}`;
}

// ── Contact form — Enviar por Email ───────────────────────────────────────────
document.getElementById('contactForm').addEventListener('submit', e => {
  e.preventDefault();
  const name    = document.getElementById('name').value.trim();
  const email   = document.getElementById('email').value.trim();
  const message = document.getElementById('message').value.trim();

  const subject = encodeURIComponent(`Contato pelo Portfólio — ${name}`);
  const body    = encodeURIComponent(
    `Olá Jaili!\n\nMeu nome é ${name}.\nEmail para retorno: ${email}\n\n${message}`
  );
  window.open(`mailto:jaymartins028@gmail.com?subject=${subject}&body=${body}`);
});

// ── Contact form — Enviar pelo WhatsApp ───────────────────────────────────────
document.getElementById('btnWpp').addEventListener('click', () => {
  const name    = document.getElementById('name').value.trim();
  const email   = document.getElementById('email').value.trim();
  const message = document.getElementById('message').value.trim();

  if (!name || !message) {
    alert('Preencha pelo menos o nome e a mensagem antes de enviar pelo WhatsApp.');
    return;
  }

  const text = encodeURIComponent(
    `Olá Jaili! Vim pelo seu portfólio.\n\nMeu nome é ${name}${email ? `\nEmail: ${email}` : ''}.\n\n${message}`
  );

  const number = WHATSAPP_NUMBER !== '55SEU_NUMERO' ? WHATSAPP_NUMBER : '';
  if (!number) {
    alert('O link do WhatsApp ainda não foi configurado.');
    return;
  }
  window.open(`https://wa.me/${number}?text=${text}`, '_blank');
});

// ── Intersection Observer — animate cards on scroll ───────────────────────────
const observer = new IntersectionObserver(entries => {
  entries.forEach(entry => {
    if (entry.isIntersecting) {
      entry.target.style.opacity = '1';
      entry.target.style.transform = 'translateY(0)';
    }
  });
}, { threshold: 0.1 });

function observeCards() {
  document.querySelectorAll('.project-card, .skill-card').forEach(card => {
    card.style.opacity = '0';
    card.style.transform = 'translateY(20px)';
    card.style.transition = 'opacity 0.5s ease, transform 0.5s ease';
    observer.observe(card);
  });
}

// ── Skill cards — animate immediately on load ─────────────────────────────────
document.querySelectorAll('.skill-card').forEach((card, i) => {
  card.style.opacity = '0';
  card.style.transform = 'translateY(20px)';
  card.style.transition = `opacity 0.5s ease ${i * 0.06}s, transform 0.5s ease ${i * 0.06}s`;
  observer.observe(card);
});

// ── Bootstrap ─────────────────────────────────────────────────────────────────
(async () => {
  await Promise.all([fetchProfile(), fetchRepos()]);
  observeCards();
})();
