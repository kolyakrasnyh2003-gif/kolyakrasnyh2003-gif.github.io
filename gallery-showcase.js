const track = document.querySelector('#showcase-track');
const toolbar = document.querySelector('#showcase-toolbar');
const previous = document.querySelector('#showcase-prev');
const next = document.querySelector('#showcase-next');
const counter = document.querySelector('#showcase-count');
const total = track.children.length;

function currentSlide() {
  return Math.round(track.scrollLeft / track.clientWidth);
}

function updateGallery() {
  const slide = currentSlide();
  counter.value = (slide + 1) + ' из ' + total;
  previous.setAttribute('aria-disabled', slide === 0);
  next.setAttribute('aria-disabled', slide === total - 1);
}

function changeSlide(direction) {
  const slide = Math.min(total - 1, Math.max(0, currentSlide() + direction));
  track.scrollTo({left: slide * track.clientWidth});
  updateGallery();
}

previous.addEventListener('click', () => changeSlide(-1));
next.addEventListener('click', () => changeSlide(1));
track.addEventListener('keydown', event => {
  if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
  event.preventDefault();
  changeSlide(event.key === 'ArrowRight' ? 1 : -1);
});
track.addEventListener('scroll', updateGallery, {passive: true});
window.addEventListener('resize', updateGallery);
toolbar.hidden = false;
updateGallery();
