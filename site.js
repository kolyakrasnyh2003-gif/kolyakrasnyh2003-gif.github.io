const grid = document.querySelector('#case-grid');
const viewer = document.querySelector('#viewer');
const viewerBody = document.querySelector('#viewer-body');
const asset = new URL('assets/', document.currentScript.src).href;

function element(tag, value, className) {
  const node = document.createElement(tag);
  if (value) node.textContent = value;
  if (className) node.className = className;
  return node;
}

function externalLink(label, url) {
  const link = element('a', label);
  link.href = url;
  link.target = '_blank';
  link.rel = 'noopener noreferrer';
  return link;
}

function presentationSlide(id, page, label, loading = 'eager') {
  const figure = element('figure');
  const image = element('img');
  image.alt = label;
  image.loading = loading;
  image.decoding = 'async';
  const [width, height] = slideSizes[id][page - 1];
  image.width = width;
  image.height = height;
  image.src = asset + 'slides/' + id + '/' + page + '.webp';
  figure.append(image);
  return figure;
}

function showGallery(id, title, count, labels) {
  const controls = element('div', '', 'viewer-gallery-controls');
  const previous = element('button', '← Назад');
  const next = element('button', 'Дальше →');
  previous.type = 'button';
  next.type = 'button';
  const counter = element('span', '');
  counter.setAttribute('aria-live', 'polite');
  controls.append(previous, counter, next);
  viewer.append(controls);
  viewer.classList.add('viewer-gallery');

  let page = 1;
  function displayPage(number) {
    page = Math.min(count, Math.max(1, number));
    const label = labels[page - 1];
    const slide = presentationSlide(id, page, title + ' — ' + label);
    slide.append(element('figcaption', label));
    viewerBody.replaceChildren(slide);
    viewerBody.scrollTop = 0;
    counter.textContent = page + ' из ' + count;
    previous.disabled = page === 1;
    next.disabled = page === count;
  }

  previous.addEventListener('click', () => displayPage(page - 1));
  next.addEventListener('click', () => displayPage(page + 1));
  const controller = new AbortController();
  viewer.addEventListener('keydown', event => {
    if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
    event.preventDefault();
    displayPage(page + (event.key === 'ArrowRight' ? 1 : -1));
  }, {signal: controller.signal});
  let touchStart;
  viewerBody.addEventListener('touchstart', event => {
    const point = event.touches[0];
    touchStart = [point.clientX, point.clientY];
  }, {passive: true, signal: controller.signal});
  viewerBody.addEventListener('touchend', event => {
    if (!touchStart) return;
    const point = event.changedTouches[0];
    const dx = point.clientX - touchStart[0];
    const dy = point.clientY - touchStart[1];
    touchStart = undefined;
    if (Math.abs(dx) >= 55 && Math.abs(dx) > Math.abs(dy)) displayPage(page + (dx < 0 ? 1 : -1));
  }, {passive: true, signal: controller.signal});
  viewer.addEventListener('close', () => {
    controller.abort();
    controls.remove();
    viewer.classList.remove('viewer-gallery');
  }, {once: true});
  displayPage(1);
}

function showPresentation(id) {
  const [title, count, options] = presentations[id];
  document.querySelector('#viewer-title').textContent = title;
  const pdf = document.querySelector('#viewer-pdf');
  pdf.hidden = options?.pdf === false;
  if (!pdf.hidden) pdf.href = asset + 'docs/' + id + '.pdf';
  document.querySelector('#viewer-count').textContent = 'Слайдов: ' + count;
  if (options?.labels) {
    showGallery(id, title, count, options.labels);
  } else {
    const pages = document.createDocumentFragment();
    for (let page = 1; page <= count; page += 1) {
      const figure = presentationSlide(id, page, title + ' — слайд ' + page, page === 1 ? 'eager' : 'lazy');
      figure.append(element('figcaption', page + ' / ' + count));
      pages.append(figure);
    }
    viewerBody.replaceChildren(pages);
  }
  viewer.showModal();
  viewerBody.scrollTop = 0;
}

function presentationButton(id, label) {
  const button = element('button', label);
  button.type = 'button';
  button.addEventListener('click', () => showPresentation(id));
  return button;
}

function projectResult(project) {
  const result = element('dd', '', 'case-result');
  const metrics = element('ul', '', 'case-metrics');
  for (const [value, label] of project.metrics) {
    const metric = element('li');
    metric.append(element('strong', value), element('span', label));
    metrics.append(metric);
  }
  result.append(metrics, element('p', project.result));
  return result;
}

function projectCard(project) {
  const card = element('details', '', 'card');
  card.dataset.market = project.group;

  const summary = element('summary');
  const logo = element('span', '', 'logo');
  const image = element('img');
  image.src = asset + 'logos/' + project.logo + '.webp';
  image.alt = '';
  image.width = 67;
  image.height = 59;
  logo.append(image);

  const name = element('span', '', 'card-name');
  name.append(element('span', project.name, 'card-title'),
    element('span', project.topic, 'card-topic'), element('span', project.market, 'market'));
  const chevron = element('span', '⌄', 'chevron');
  chevron.setAttribute('aria-hidden', 'true');
  summary.append(logo, name, chevron);

  const body = element('div', '', 'card-body');
  const description = element('dl');
  description.append(element('dt', 'Работа в проекте'), element('dd', project.work),
    element('dt', 'Результат проекта'), projectResult(project));
  const buttons = element('div', '', 'document-actions');
  buttons.append(...project.docs.map(([id, label]) => presentationButton(id, label)));
  const links = element('div', '', 'project-links');
  links.append(...project.links.map(([label, url]) => externalLink(label, url)));
  body.append(description, buttons, links);
  card.append(summary, body);
  return card;
}

if (grid) {
  const cards = projects.map(projectCard);
  grid.append(...cards);
  const filters = [...document.querySelectorAll('[data-filter]')];
  for (const filter of filters) {
    filter.addEventListener('click', () => {
      for (const button of filters) button.setAttribute('aria-pressed', button === filter);
      for (const card of cards) {
        card.hidden = filter.dataset.filter !== 'all' && card.dataset.market !== filter.dataset.filter;
      }
      const count = cards.filter(card => !card.hidden).length;
      document.querySelector('#filter-status').textContent = 'Показано кейсов: ' + count;
    });
  }
}
for (const link of document.querySelectorAll('[data-presentation]')) {
  link.addEventListener('click', event => {
    if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    showPresentation(link.dataset.presentation);
  });
}
viewer.addEventListener('close', () => viewerBody.replaceChildren());

const seoRail = document.querySelector('#seo-rail');
if (seoRail) {
  const previous = document.querySelector('#seo-previous');
  const next = document.querySelector('#seo-next');
  const more = document.querySelector('#seo-more');
  const extra = [...seoRail.querySelectorAll('[data-seo-extra]')];
  const showMore = 'Показать ещё ' + extra.length + ' статей';
  const step = () => seoRail.children[1].offsetLeft - seoRail.children[0].offsetLeft;
  function updateButtons() {
    previous.disabled = seoRail.scrollLeft <= 1;
    next.disabled = seoRail.scrollLeft + seoRail.clientWidth >= seoRail.scrollWidth - 1;
  }
  for (const card of extra) card.hidden = true;
  more.textContent = showMore;
  document.querySelector('#seo-controls').hidden = false;
  more.hidden = false;
  previous.addEventListener('click', () => seoRail.scrollBy({left: -step()}));
  next.addEventListener('click', () => seoRail.scrollBy({left: step()}));
  seoRail.addEventListener('scroll', updateButtons, {passive: true});
  window.addEventListener('resize', updateButtons);
  more.addEventListener('click', () => {
    const expand = more.getAttribute('aria-expanded') === 'false';
    for (const card of extra) card.hidden = !expand;
    more.setAttribute('aria-expanded', expand);
    more.textContent = expand ? 'Свернуть список' : showMore;
    seoRail.scrollTo({left: expand ? extra[0].offsetLeft : 0});
    updateButtons();
  });
  updateButtons();
}
