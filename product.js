const requestedBed = new URLSearchParams(location.search).get('bed');
const bed = products.find(product => product.name === requestedBed) || products[1];
const dimensions = {
  Single: [90, 190],
  Double: [135, 190],
  King: [150, 200],
  'Super King': [180, 200]
};
const frameDetails = {
  'Upholstered Beds': 'A fabric-covered platform with a tall padded headboard.',
  'Ottoman Beds': 'A padded frame with a hinged mattress platform and storage beneath.',
  'Divan Beds': 'A compact upholstered base with side drawers for bedding.',
  'Wooden Beds': 'A raised timber frame with a slatted headboard and open floor clearance.'
};

const photo = document.querySelector('#product-photo');
const sizeSelect = document.querySelector('#product-size');
const modelPanel = document.querySelector('#model-panel');
const canvas = document.querySelector('#bed-model');
const context = canvas.getContext('2d');
const photoButton = document.querySelector('#view-photo');
const modelButton = document.querySelector('#view-model');
let angle = -.55;
let tilt = .49;

document.title = bed.name + ' | The Furniture Brands';
document.querySelector('#product-name').textContent = bed.name;
document.querySelector('#product-crumb').textContent = bed.name;
document.querySelector('#product-description').textContent = bed.description;
document.querySelector('#product-spec').textContent = frameDetails[bed.name];
photo.src = bed.image;
photo.alt = bed.name + ' bedroom concept';
for (const size of sizes) sizeSelect.add(new Option(size));
sizeSelect.value = 'Double';

function updateSelection() {
  const size = sizeSelect.value;
  document.querySelector('#product-price').textContent = money.format(priceForSize(bed, size));
  document.querySelector('#product-size-note').textContent = 'Fits a ' + dimensions[size].join(' × ') + ' cm mattress.';
  renderModel();
}

sizeSelect.addEventListener('change', updateSelection);
document.querySelector('#product-config').addEventListener('submit', event => {
  event.preventDefault();
  addToBag(bed, sizeSelect.value);
});

const related = document.querySelector('#related-products');
for (const product of products.filter(item => item !== bed)) {
  const card = document.createElement('a');
  card.href = productLink(product);
  card.className = 'collection';
  const image = document.createElement('img');
  image.src = product.image;
  image.alt = '';
  image.loading = 'lazy';
  card.append(image, product.name);
  related.append(card);
}

function bedParts() {
  const [width, length] = dimensions[sizeSelect.value].map(value => value / 100);
  const wooden = bed.name === 'Wooden Beds';
  const ottoman = bed.name === 'Ottoman Beds';
  const frame = wooden ? '#a57443' : '#b7a18a';
  const base = wooden ? .37 : .19;
  const parts = [
    [0, base, 0, width + .13, wooden ? .17 : .35, length + .15, frame],
    [0, .57, 0, width, .22, length, '#eee1cb'],
    [0, .71, .22, width + .015, .07, length * .67, '#96846b']
  ];
  const head = -length / 2;
  if (ottoman) {
    const opening = .49;
    parts.splice(0, parts.length,
      [0, .07, 0, width + .13, .12, length + .15, frame],
      [0, .22, length / 2, width + .13, .3, .12, frame],
      [0, .22, head, width + .13, .3, .12, frame],
      [-width / 2, .22, 0, .13, .3, length, frame],
      [width / 2, .22, 0, .13, .3, length, frame],
      [0, .14, .17, width * .74, .12, length * .58, '#d2bda2'],
      [0, .41 + length * .24, -.09, width, .06, length, '#67554a', opening],
      [0, .55 + length * .24, -.15, width, .21, length, '#eee1cb', opening]);
  }
  if (wooden) {
    parts.push([0, 1.14, head, width + .13, .09, .1, frame]);
    for (let i = -3; i <= 3; i++) parts.push([i * width / 7, .8, head, .065, .68, .085, frame]);
    for (const x of [-width / 2, width / 2]) {
      for (const z of [head, length / 2]) parts.push([x, .15, z, .085, .3, .085, frame]);
    }
  } else {
    parts.push([0, .69, head - .035, width + .13, 1.18, .13, frame]);
  }
  const pillowCount = ottoman ? 0 : sizeSelect.value === 'Single' ? 1 : 2;
  for (let i = 0; i < pillowCount; i++) {
    parts.push([(i - (pillowCount - 1) / 2) * width / 2, .745, head + .3, width * .41, .13, .39, '#fff1db']);
  }
  if (bed.name === 'Divan Beds') {
    for (const z of [-length / 4, length / 4]) {
      parts.push([width / 2 + .07, .19, z, .025, .23, length * .37, '#a48c74']);
      parts.push([width / 2 + .09, .2, z, .02, .035, .14, '#6f5744']);
    }
  }
  return parts;
}

const faceIndices = [
  [0, 1, 3, 2], [4, 6, 7, 5], [0, 4, 5, 1],
  [2, 3, 7, 6], [0, 2, 6, 4], [1, 5, 7, 3]
];
const light = [.73, 1, .8, .92, .87, .97];

function renderModel() {
  if (modelPanel.hidden || !context) return;
  const width = canvas.clientWidth;
  const height = canvas.clientHeight;
  if (!width || !height) return;
  const density = Math.min(window.devicePixelRatio || 1, 2);
  canvas.width = Math.round(width * density);
  canvas.height = Math.round(height * density);
  context.setTransform(density, 0, 0, density, 0, 0);
  const scale = Math.min(width, height) / 3.5;
  const project = ([x, y, z]) => {
    const rx = x * Math.cos(angle) - z * Math.sin(angle);
    const rz = x * Math.sin(angle) + z * Math.cos(angle);
    return [
      width / 2 + rx * scale,
      height * .62 - (y * Math.cos(tilt) - rz * Math.sin(tilt)) * scale,
      y * Math.sin(tilt) + rz * Math.cos(tilt)
    ];
  };
  context.fillStyle = '#d9cdbb';
  context.beginPath();
  context.ellipse(width / 2, height * .66, scale * 1.22, scale * .51, 0, 0, Math.PI * 2);
  context.fill();
  const faces = [];
  for (const [x, y, z, w, h, d, color, opening = 0] of bedParts()) {
    const corners = [];
    const sin = Math.sin(opening);
    const cos = Math.cos(opening);
    for (const dy of [-h / 2, h / 2]) {
      for (const dz of [-d / 2, d / 2]) {
        for (const dx of [-w / 2, w / 2]) {
          corners.push(project([x + dx, y + dy * cos + dz * sin, z + dz * cos - dy * sin]));
        }
      }
    }
    faceIndices.forEach((indices, side) => {
      const points = indices.map(index => corners[index]);
      const [a, b, c] = points;
      const winding = (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
      if (winding >= 0) return;
      faces.push({ points, depth: points.reduce((sum, point) => sum + point[2], 0) / 4, color, shade: light[side] });
    });
  }
  faces.sort((a, b) => a.depth - b.depth);
  for (const { points, color, shade } of faces) {
    context.beginPath();
    points.forEach(([x, y], i) => i ? context.lineTo(x, y) : context.moveTo(x, y));
    context.closePath();
    const rgb = color.slice(1).match(/../g).map(value => Math.round(parseInt(value, 16) * shade));
    context.fillStyle = 'rgb(' + rgb.join(',') + ')';
    context.fill();
    context.strokeStyle = '#42352626';
    context.stroke();
  }
}

function changeView(showModel) {
  if (showModel && !context) return;
  modelPanel.hidden = !showModel;
  photo.hidden = showModel;
  photoButton.setAttribute('aria-pressed', String(!showModel));
  modelButton.setAttribute('aria-pressed', String(showModel));
  renderModel();
}

if (!context) modelButton.disabled = true;
photoButton.addEventListener('click', () => changeView(false));
modelButton.addEventListener('click', () => changeView(true));
window.addEventListener('resize', renderModel);
document.querySelector('#reset-model').addEventListener('click', () => {
  angle = -.55;
  tilt = .49;
  renderModel();
});
function rotate(horizontal, vertical = 0) {
  angle += horizontal;
  tilt = Math.min(1.25, Math.max(.16, tilt + vertical));
  renderModel();
}

for (const button of document.querySelectorAll('[data-turn]')) {
  button.addEventListener('click', () => rotate(Number(button.dataset.turn) * .24));
}
canvas.addEventListener('keydown', event => {
  const direction = { ArrowLeft: [-.15, 0], ArrowRight: [.15, 0], ArrowUp: [0, .1], ArrowDown: [0, -.1] }[event.key];
  if (!direction) return;
  event.preventDefault();
  rotate(...direction);
});
let drag = null;
canvas.addEventListener('pointerdown', event => {
  if (drag || event.button !== 0) return;
  canvas.setPointerCapture(event.pointerId);
  drag = { id: event.pointerId, x: event.clientX, y: event.clientY };
});
canvas.addEventListener('pointermove', event => {
  if (drag?.id !== event.pointerId) return;
  rotate((event.clientX - drag.x) * .012, (event.clientY - drag.y) * .008);
  drag.x = event.clientX;
  drag.y = event.clientY;
});
canvas.addEventListener('lostpointercapture', event => {
  if (drag?.id === event.pointerId) drag = null;
});
updateSelection();
