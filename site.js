const grid = document.querySelector('#case-grid');
const viewer = document.querySelector('#viewer');
const viewerBody = document.querySelector('#viewer-body');
const asset = 'assets/';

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

function showPresentation(id) {
  const [title, count] = presentations[id];
  document.querySelector('#viewer-title').textContent = title;
  document.querySelector('#viewer-count').textContent = 'Слайдов: ' + count;
  document.querySelector('#viewer-pdf').href = asset + 'docs/' + id + '.pdf';
  const pages = document.createDocumentFragment();
  for (let page = 1; page <= count; page += 1) {
    const figure = element('figure');
    const image = element('img');
    image.alt = title + ' — слайд ' + page;
    image.loading = page === 1 ? 'eager' : 'lazy';
    image.decoding = 'async';
    const [width, height] = slideSizes[id][page - 1];
    image.width = width;
    image.height = height;
    image.src = asset + 'slides/' + id + '/' + page + '.webp';
    figure.append(image, element('figcaption', page + ' / ' + count));
    pages.append(figure);
  }
  viewerBody.replaceChildren(pages);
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
document.querySelector('#brandbook-action').append(presentationButton('zelenogradsk-brandbook', 'Открыть брендбук'));
for (const link of document.querySelectorAll('[data-presentation]')) {
  link.addEventListener('click', event => {
    if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    showPresentation(link.dataset.presentation);
  });
}
viewer.addEventListener('close', () => viewerBody.replaceChildren());
