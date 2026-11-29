if ('IntersectionObserver' in window && window.matchMedia('(prefers-reduced-motion: no-preference)').matches) {
  const arrivals = new IntersectionObserver(entries => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      entry.target.classList.add('section-arrival');
      arrivals.unobserve(entry.target);
    }
  }, { threshold: .12 });
  for (const section of document.querySelectorAll('#beds, .feature, #mattresses, #lookbook, #sizes, #help, .footer-grid, [data-arrival]')) {
    arrivals.observe(section);
  }
}

const heroSlides = [...document.querySelectorAll('.hero-slide')];
const slideButtons = [...document.querySelectorAll('[data-slide]')];
const slideNames = ['Beds', 'Ottoman Beds', 'Bedroom Lookbook'];
const heroStatus = document.querySelector('#hero-status');
let currentSlide = 0;

function showSlide(index) {
  currentSlide = (index + heroSlides.length) % heroSlides.length;
  heroSlides.forEach((slide, position) => {
    const active = position === currentSlide;
    slide.hidden = !active;
    slideButtons[position].setAttribute('aria-current', String(active));
  });
  heroStatus.textContent = slideNames[currentSlide] + ', slide ' + (currentSlide + 1) + ' of ' + heroSlides.length;
}

for (const button of slideButtons) {
  button.addEventListener('click', () => showSlide(Number(button.dataset.slide)));
}
document.querySelector('#hero-previous')?.addEventListener('click', () => showSlide(currentSlide - 1));
document.querySelector('#hero-next')?.addEventListener('click', () => showSlide(currentSlide + 1));
if (heroSlides.length) document.querySelector('.carousel-controls').hidden = false;

const preview = document.querySelector('dialog');
const title = document.querySelector('#preview-title');
const description = document.querySelector('#preview-description');
const controls = document.querySelector('#preview-controls');
const count = document.querySelector('#bag-count');
const sizes = ['Single', 'Double', 'King', 'Super King'];
const money = new Intl.NumberFormat('en-GB', { style: 'currency', currency: 'GBP', maximumFractionDigits: 0 });
const products = [
  { name: 'Upholstered Beds', description: 'Fabric-covered frames and padded headboards for a softer bedroom.', image: 'assets/lookbook-layered.jpg', price: 269 },
  { name: 'Ottoman Beds', description: 'Lift the mattress platform to access storage beneath the bed.', image: 'assets/hero-ottoman-bedroom.jpg', price: 349 },
  { name: 'Divan Beds', description: 'A compact upholstered base with optional pull-out drawers.', image: 'assets/divan.jpg', price: 249 },
  { name: 'Wooden Beds', description: 'Timber frames with natural grain and a slatted headboard.', image: 'assets/hero-oak-bedroom.jpg', price: 219 }
];
function productLink(product) {
  return 'product.html?bed=' + encodeURIComponent(product.name);
}

function priceForSize(product, size) {
  return product.price + sizes.indexOf(size) * 40;
}

for (const button of document.querySelectorAll('#catalog .collection')) {
  const product = products.find(item => item.name === button.dataset.preview);
  const image = button.querySelector('img');
  const imageFrame = document.createElement('span');
  imageFrame.className = 'product-image';
  image.replaceWith(imageFrame);
  imageFrame.append(image);
  const card = document.createElement('article');
  card.className = 'shop-card';
  const price = document.createElement('p');
  price.textContent = 'From ' + money.format(product.price);
  const details = document.createElement('a');
  details.href = productLink(product);
  details.textContent = 'View product';
  details.setAttribute('aria-label', 'View ' + product.name + ' product details');
  button.replaceWith(card);
  card.append(button, price, details);
  button.addEventListener('click', () => showProduct(product));
}
const bag = [];
try {
  const saved = JSON.parse(sessionStorage.getItem('furniture-bag') || '[]');
  if (Array.isArray(saved)) bag.push(...saved.filter(item => item && sizes.includes(item.size)
    && Number.isFinite(item.price) && products.some(product => product.name === item.name)));
} catch {
  // The bag still works on the current page when storage is unavailable.
}
count.textContent = bag.length;
const ottoman = products.find(product => product.name === 'Ottoman Beds');
document.querySelector('#hero-storage-button')?.addEventListener('click', () => showProduct(ottoman));
for (const button of document.querySelectorAll('[data-product]')) {
  const product = products.find(item => item.name === button.dataset.product);
  if (product) button.addEventListener('click', () => showProduct(product));
}

function showPanel(heading, copy = '') {
  title.textContent = heading;
  description.textContent = copy;
  description.hidden = !copy;
  controls.replaceChildren();
  if (!preview.open) preview.showModal();
}

function action(label, handler, className = 'cta') {
  const button = document.createElement('button');
  button.type = 'button';
  button.className = className;
  button.textContent = label;
  button.addEventListener('click', handler);
  return button;
}

function showProduct(product, selectedSize = 'Double') {
  showPanel(product.name, product.description);
  const image = document.createElement('img');
  image.src = product.image;
  image.alt = product.name;
  const label = document.createElement('label');
  const select = document.createElement('select');
  const price = document.createElement('output');
  label.textContent = 'Bed size';
  label.append(select);
  for (const size of sizes) select.add(new Option(size));
  select.value = selectedSize;
  const unitPrice = () => priceForSize(product, select.value);
  const updatePrice = () => { price.textContent = money.format(unitPrice()); };
  select.addEventListener('change', updatePrice);
  updatePrice();

  const details = document.createElement('a');
  details.href = productLink(product);
  details.textContent = 'View product and 3D model';
  controls.append(image, label, price, action('Add to Bag', () => addToBag(product, select.value)), details);
}

function addToBag(product, size) {
  bag.push({ name: product.name, size, price: priceForSize(product, size) });
  showBag();
}

function showBag() {
  count.textContent = bag.length;
  try {
    sessionStorage.setItem('furniture-bag', JSON.stringify(bag));
  } catch {
    // Storage can be restricted when opening the HTML files directly.
  }
  showPanel('Your Bag', bag.length ? 'Review your selections.' : 'Your bag is empty.');
  if (!bag.length) {
    controls.append(action('Browse Beds', () => {
      preview.close();
      location.href = 'beds.html';
    }));
    return;
  }
  const list = document.createElement('ul');
  list.className = 'dialog-list';
  for (const [index, item] of bag.entries()) {
    const row = document.createElement('li');
    const details = document.createElement('span');
    details.textContent = item.name + ' · ' + item.size + ' · ' + money.format(item.price);
    const remove = action('Remove', () => {
      bag.splice(index, 1);
      showBag();
      controls.querySelector('button').focus();
    }, 'text-button');
    remove.setAttribute('aria-label', 'Remove ' + item.size + ' ' + item.name);
    row.append(details, remove);
    list.append(row);
  }
  const subtotal = document.createElement('strong');
  subtotal.textContent = 'Subtotal ' + money.format(bag.reduce((sum, item) => sum + item.price, 0));
  controls.append(list, subtotal, action('Review Order', () => {
    showPanel('Order Preview', bag.length + (bag.length === 1 ? ' item' : ' items') + ' · ' + subtotal.textContent);
    const note = document.createElement('small');
    note.textContent = 'This is a demo. Payment and delivery are unavailable.';
    controls.append(note, action('Back to Bag', showBag));
  }));
}

function renderResults(target, matches, size) {
  target.replaceChildren();
  if (!matches.length) {
    target.textContent = 'No matching beds. Try ottoman, divan, upholstered or wooden.';
    return;
  }
  for (const product of matches) {
    target.append(action(product.name, () => showProduct(product, size), 'text-button'));
  }
}

document.querySelector('#bag-button').addEventListener('click', showBag);
document.querySelector('#search-button').addEventListener('click', () => {
  showPanel('Search Beds');
  const field = document.createElement('input');
  field.type = 'search';
  field.placeholder = 'Try “ottoman”';
  field.setAttribute('aria-label', 'Search bed styles');
  const results = document.createElement('div');
  results.className = 'dialog-controls';
  results.setAttribute('aria-live', 'polite');
  field.addEventListener('input', () => {
    const query = field.value.trim().toLowerCase();
    renderResults(results, products.filter(product => (product.name + ' ' + product.description).toLowerCase().includes(query)));
  });
  renderResults(results, products);
  controls.append(field, results);
  field.focus();
});

for (const button of document.querySelectorAll('.size-list button')) {
  button.addEventListener('click', () => {
    showPanel(button.dataset.preview, button.dataset.description);
    renderResults(controls, products, button.textContent.trim());
  });
}
