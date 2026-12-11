const form = document.querySelector('#product-form');
const input = form.elements.photo;
const status = document.querySelector('#photo-status');
const maxBytes = 1500000;
const accepted = ['image/jpeg', 'image/png', 'image/webp'];
form.addEventListener('submit', async event => {
  const photo = input.files[0];
  if (!photo || (photo.size <= maxBytes && accepted.includes(photo.type))) return;
  event.preventDefault();
  const button = form.querySelector('button');
  button.disabled = true;
  status.textContent = 'Duke përgatitur foton…';
  try {
    const bitmap = await createImageBitmap(photo);
    const canvas = document.createElement('canvas');
    const ratio = Math.min(1, 1400 / Math.max(bitmap.width, bitmap.height));
    canvas.width = Math.max(1, Math.round(bitmap.width * ratio));
    canvas.height = Math.max(1, Math.round(bitmap.height * ratio));
    const context = canvas.getContext('2d', { alpha: false });
    context.fillStyle = '#fff';
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    bitmap.close();
    const blob = await new Promise(resolve => canvas.toBlob(resolve, 'image/jpeg', 0.78));
    if (!blob || blob.size > maxBytes) throw new Error('Photo too large');
    const files = new DataTransfer();
    files.items.add(new File([blob], 'produkt.jpg', { type: 'image/jpeg' }));
    input.files = files.files;
    status.textContent = 'Fotoja është gati.';
    form.requestSubmit();
  } catch {
    status.textContent = 'Fotoja nuk u përgatit. Zgjidh një foto JPG, PNG ose WebP.';
  } finally {
    button.disabled = false;
  }
});
