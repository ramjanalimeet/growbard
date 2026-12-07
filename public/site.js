const samples = {
  dental: ['হাসি ডেন্টাল কেয়ার', 'মিরপুর, ঢাকা', 'ব্যথামুক্ত দাঁতের চিকিৎসা, পরিবারের সবার জন্য', 'দাঁত পরীক্ষা, স্কেলিং ও রুট ক্যানাল।', 'cool'],
  restaurant: ['মায়ের রান্নাঘর', 'ধানমন্ডি, ঢাকা', 'মায়ের হাতের রান্না, আপনার দরজায়', 'প্রতিদিন তাজা উপকরণে তৈরি ঘরোয়া খাবার।', 'warm'],
  interior: ['নকশা ইন্টেরিয়র', 'উত্তরা, ঢাকা', 'আপনার মতো করে সাজানো ঘর', 'বাসা ও অফিসের জন্য পরিকল্পনা থেকে বাস্তবায়ন।', 'earth'],
};

for (const button of document.querySelectorAll('[data-sample]')) {
  button.addEventListener('click', () => {
    const [brand, area, title, copy, theme] = samples[button.dataset.sample];
    for (const tab of document.querySelectorAll('[data-sample]')) {
      tab.classList.toggle('dark', tab === button);
      tab.classList.toggle('outline', tab !== button);
      tab.setAttribute('aria-pressed', String(tab === button));
    }
    document.querySelector('#sample-url').textContent = 'demo.growbard.com/' + button.dataset.sample;
    document.querySelector('#sample-brand').textContent = brand;
    document.querySelector('#sample-area').textContent = area;
    document.querySelector('#sample-title').textContent = title;
    document.querySelector('#sample-copy').textContent = copy;
    document.querySelector('#sample-content').className = 'sample-content ' + theme;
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
