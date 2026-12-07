const previewButtons = [...document.querySelectorAll('.showcase-options button')];
for (const button of previewButtons) {
  button.addEventListener('click', () => {
    for (const option of previewButtons) {
      const selected = option === button;
      option.setAttribute('aria-pressed', String(selected));
      document.getElementById(option.getAttribute('aria-controls')).hidden = !selected;
    }
  });
}

const form = document.querySelector('#order-form');
const result = document.querySelector('#order-result');
form.addEventListener('submit', async (event) => {
  event.preventDefault();
  const button = form.querySelector('button');
  button.disabled = true;
  result.textContent = 'অনুরোধ পাঠানো হচ্ছে…';
  try {
    const response = await fetch('/api/orders', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(Object.fromEntries(new FormData(form))),
    });
    const data = await response.json();
    if (!response.ok) throw new Error(data.error);
    form.reset();
    result.textContent = 'অর্ডার গ্রহণ করা হয়েছে। রেফারেন্স ' + data.reference + '।';
  } catch (error) {
    result.textContent = error.message === 'Failed to fetch' ? 'সংযোগে সমস্যা হয়েছে। আবার চেষ্টা করুন।' : error.message;
  } finally {
    button.disabled = false;
  }
});
