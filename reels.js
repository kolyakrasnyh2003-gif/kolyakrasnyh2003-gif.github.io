import { videoProjects } from './reels-data.js?v=project-reels';

const platforms = {
  vk: {
    label: 'ВКонтакте',
    original: id => `https://vk.ru/clip-${id}`,
    player(id) {
      const [owner, video] = id.split('_');
      return `https://vkvideo.ru/video_ext.php?oid=-${owner}&id=${video}&hd=2&autoplay=1`;
    },
  },
  ig: {
    label: 'Instagram',
    original: id => `https://www.instagram.com/reel/${id}/`,
    player: id => `https://www.instagram.com/reel/${id}/embed/`,
  },
  yt: {
    label: 'YouTube',
    original: id => `https://www.youtube.com/shorts/${id}`,
    player: id => `https://www.youtube-nocookie.com/embed/${id}?autoplay=1&playsinline=1`,
  },
};

const number = new Intl.NumberFormat('ru-RU');
const tabs = Array.from(document.querySelectorAll('.reel-tabs [role="tab"]'));
const dialog = document.createElement('dialog');
dialog.id = 'reel-player';
dialog.className = 'reel-dialog';
dialog.setAttribute('aria-labelledby', 'reel-player-title');
dialog.innerHTML = `
  <div class="viewer-head">
    <h2 id="reel-player-title"></h2>
    <div class="viewer-actions"><form method="dialog"><button autofocus aria-label="Закрыть ролик">×</button></form></div>
  </div>
  <div id="reel-player-body" class="reel-player-body"></div>
  <div class="document-actions reel-player-actions">
    <a id="reel-original" target="_blank" rel="noopener noreferrer">Открыть оригинал</a>
  </div>`;
document.body.append(dialog);
const playerBody = dialog.querySelector('#reel-player-body');
const original = dialog.querySelector('#reel-original');

function element(tag, value, className) {
  const node = document.createElement(tag);
  if (value) node.textContent = value;
  if (className) node.className = className;
  return node;
}

function openPlayer(platform, clip) {
  const iframe = element('iframe');
  iframe.title = clip.title;
  iframe.allow = 'autoplay; encrypted-media; fullscreen; picture-in-picture';
  iframe.allowFullscreen = true;
  iframe.referrerPolicy = 'strict-origin-when-cross-origin';
  iframe.src = platforms[platform].player(clip.id);
  dialog.querySelector('#reel-player-title').textContent = clip.title;
  original.href = platforms[platform].original(clip.id);
  playerBody.replaceChildren(iframe);
  dialog.showModal();
}

dialog.addEventListener('close', () => {
  if (!dialog.open) playerBody.replaceChildren();
});

function artwork(source, className) {
  const image = element('img', '', className);
  image.src = new URL(source, import.meta.url).href;
  image.alt = '';
  image.loading = 'lazy';
  image.decoding = 'async';
  return image;
}

function statistic(label, value) {
  const grouping = element('div');
  const term = element('dt', label);
  const display = typeof value === 'number' ? number.format(value) : value;
  const count = element('dd', display);
  grouping.append(term, count);
  return grouping;
}

function videoCard(platform, project, clip, index) {
  const card = element('article', '', 'reel-card');
  const title = platform === 'vk' ? `${clip.title} ${index + 1}` : clip.title;
  const play = element('button', '', 'reel-play-button');
  play.type = 'button';
  play.setAttribute('aria-label', `Смотреть: ${title}`);
  play.setAttribute('aria-haspopup', 'dialog');
  if (platform !== 'vk') {
    play.append(artwork(`assets/reels/${platform}-${clip.id}.webp`, 'reel-poster'));
  } else {
    play.classList.add('reel-vk-cover');
    const icon = project.logo ? `assets/logos/${project.logo}.webp` : 'assets/icons/vk.png';
    const company = element('span', project.logo ? project.name : 'ВКонтакте', 'reel-cover-name');
    company.setAttribute('aria-hidden', 'true');
    play.append(artwork(icon, 'reel-brand-art'), company);
  }
  const glyph = element('span', '', 'reel-play-glyph');
  glyph.setAttribute('aria-hidden', 'true');
  play.append(glyph);
  play.addEventListener('click', () => openPlayer(platform, {...clip, title}));
  card.append(play, element('h4', title));
  if (clip.views != null || clip.likes != null) {
    const stats = element('dl', '', 'reel-stats');
    if (clip.views != null) stats.append(statistic('Просмотры', clip.views));
    if (clip.likes != null) stats.append(statistic('Лайки', clip.likes));
    card.append(stats);
  }
  return card;
}

function renderPlatform(panel, platform) {
  const projects = videoProjects[platform].map(project => ({
    ...project,
    clips: sortClips(project.clips),
  }));
  projects.sort((a, b) => (b.clips[0].views ?? -1) - (a.clips[0].views ?? -1));
  appendStatsNote(panel, projects);
  for (const project of projects) {
    panel.append(videoGroup(platform, project, project.name, project.logo));
  }
}

function sortClips(clips) {
  return [...clips].sort((a, b) => (b.views ?? -1) - (a.views ?? -1));
}

function appendStatsNote(container, projects) {
  if (projects.some(project => project.clips.some(clip => clip.views != null || clip.likes != null))) {
    container.append(element('p', 'Данные на 12 декабря 2026 года.', 'reel-stat-note'));
  }
}

function videoGroup(platform, project, title, logo) {
  const group = element('section', '', 'reel-group');
  const heading = element('h3');
  if (logo) heading.append(artwork(`assets/logos/${logo}.webp`));
  heading.append(title);
  const grid = element('div', '', 'reel-grid');
  grid.append(...project.clips.map((clip, index) => videoCard(platform, project, clip, index)));
  group.append(heading, grid);
  return group;
}

function renderProject(container) {
  const groups = [];
  for (const [platform, projects] of Object.entries(videoProjects)) {
    const project = projects.find(item => item.project === container.dataset.videoProject);
    if (project) groups.push({platform, project: {...project, clips: sortClips(project.clips)}});
  }
  appendStatsNote(container, groups.map(group => group.project));
  for (const {platform, project} of groups) {
    container.append(videoGroup(platform, project, platforms[platform].label));
  }
}

function activateTab(selected, focus = false) {
  for (const tab of tabs) {
    const active = tab === selected;
    tab.setAttribute('aria-selected', String(active));
    tab.tabIndex = active ? 0 : -1;
    const panel = document.getElementById(tab.getAttribute('aria-controls'));
    panel.hidden = !active;
    if (active && !panel.firstElementChild) renderPlatform(panel, tab.dataset.platform);
  }
  if (focus) selected.focus();
}

for (const tab of tabs) {
  tab.addEventListener('click', () => activateTab(tab));
  tab.addEventListener('keydown', event => {
    const index = tabs.indexOf(tab);
    const destinations = {
      ArrowLeft: (index + tabs.length - 1) % tabs.length,
      ArrowRight: (index + 1) % tabs.length,
      Home: 0,
      End: tabs.length - 1,
    };
    if (!(event.key in destinations)) return;
    event.preventDefault();
    activateTab(tabs[destinations[event.key]], true);
  });
}

if (tabs.length) {
  tabs[0].closest('.reel-tabs').hidden = false;
  activateTab(tabs[0]);
}

for (const project of document.querySelectorAll('[data-video-project]')) {
  renderProject(project);
}
