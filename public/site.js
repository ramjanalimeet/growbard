const previewButtons = [...document.querySelectorAll('.showcase-options button')];
const previewFrames = previewButtons.map((button) => document.getElementById(button.getAttribute('aria-controls')));

previewButtons.forEach((button, selectedIndex) => {
  button.addEventListener('click', () => {
    const previousIndex = (selectedIndex + previewFrames.length - 1) % previewFrames.length;
    previewFrames.forEach((frame, index) => {
      const selected = index === selectedIndex;
      const behind = index === previousIndex;
      frame.hidden = !selected && !behind;
      frame.inert = !selected;
      if (selected) frame.removeAttribute('aria-hidden');
      else frame.setAttribute('aria-hidden', 'true');
      frame.dataset.layer = selected ? 'front' : 'back';
      previewButtons[index].setAttribute('aria-pressed', String(selected));
    });
  });
});

const form = document.querySelector('#order-form');
const result = document.querySelector('#order-result');
form.addEventListener('submit', async (event) => {
  event.preventDefault();
  const button = form.querySelector('button');
  button.disabled = true;
  result.textContent = 'আপনার অনুরোধ পাঠানো হচ্ছে…';
  try {
    const response = await fetch('/api/orders', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(Object.fromEntries(new FormData(form))),
    });
    const data = await response.json();
    if (!response.ok) throw new Error(data.error);
    form.reset();
    result.textContent = 'আপনার অনুরোধ পেয়েছি। যোগাযোগের সময় এই রেফারেন্সটি ব্যবহার করতে পারেন: ' + data.reference + '।';
  } catch (error) {
    result.textContent = error.message === 'Failed to fetch' ? 'সংযোগে সমস্যা হয়েছে। আবার চেষ্টা করুন।' : error.message;
  } finally {
    button.disabled = false;
  }
});
