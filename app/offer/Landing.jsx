'use client';

import { useEffect, useRef, useState } from 'react';

const whatsapp = 'https://wa.me/8801577789618';

function Svg({ children }) {
  return (
    <svg className="offer-icon" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
      {children}
    </svg>
  );
}

const WaIcon = () => <span className="wa-icon" aria-hidden="true" />;

const previews = [
  { id: 'preview-hospital', label: 'হাসপাতাল', site: 'সিটি কেয়ার হাসপাতাল', image: '/assets/hero-hospital.webp', width: 1672, height: 941, alt: 'সিটি কেয়ার হাসপাতাল ওয়েবসাইটের নমুনা, চিকিৎসক ও হাসপাতালের ছবি', lazy: true },
  { id: 'preview-interior', label: 'ইন্টেরিয়র', site: 'আরবান স্পেস', image: '/assets/hero-interior.webp', width: 1672, height: 941, alt: 'আরবান স্পেস ওয়েবসাইটের নমুনা, সাজানো বসার ঘরের ছবি' },
  { id: 'preview-dental', label: 'ডেন্টাল ক্লিনিক', site: 'স্মাইল কেয়ার ডেন্টাল ক্লিনিক', image: '/assets/hero-dental.webp', width: 1672, height: 941, alt: 'স্মাইল কেয়ার ডেন্টাল ক্লিনিক ওয়েবসাইটের নমুনা, ডেন্টিস্ট ও সেবার তালিকা' },
  { id: 'preview-skincare', label: 'স্কিনকেয়ার', site: 'GlowSkin BD', image: '/assets/hero-skincare.webp', width: 1752, height: 897, alt: 'GlowSkin BD ওয়েবসাইটের নমুনা, স্কিনকেয়ার সিরামের ছবি', lazy: true },
];

const faqs = [
  ['কাজ শেষ হতে কত দিন লাগবে?', 'ব্যবসার তথ্য, ছবি ও পেজে কী রাখতে চান তা পাওয়ার পর ৩–১০ দিনের মধ্যে ওয়েবসাইট প্রস্তুত হবে। Google Business Profile ভেরিফিকেশনের সময় গুগলের পর্যালোচনার ওপর নির্ভর করে।'],
  ['ওয়েবসাইটে কতগুলো পেজ রাখতে পারব?', 'পেজ ডিজাইনের নির্দিষ্ট সীমা নেই। আপনার ব্যবসার প্রয়োজন অনুযায়ী সেবা, পরিচিতি, গ্যালারি, যোগাযোগ বা অন্যান্য পেজের তালিকা ঠিক করে কাজ শুরু করব।'],
  ['ডোমেইন, হোস্টিং ও সাপোর্ট কতদিন থাকবে?', 'প্রথম বছরের ডোমেইন, হোস্টিং ও সাপোর্ট অন্তর্ভুক্ত। কাজ নিশ্চিত করার আগে পরের বছরের নবায়নের শর্ত জেনে নিতে পারবেন।'],
  ['পেমেন্ট কীভাবে করব?', 'ফর্ম জমা দিতে পেমেন্ট লাগে না। আপনার প্রয়োজন নিয়ে কথা বলার পর পেমেন্টের সময় ও পদ্ধতি ঠিক করা হবে।'],
  ['আগে থেকেই Google Business Profile থাকলে কী হবে?', 'নতুন প্রোফাইল খোলার আগে বিদ্যমান প্রোফাইলটি দেখি। প্রয়োজন হলে ঠিকানা, সময়সূচি, সেবা ও যোগাযোগের তথ্য আপডেট করতে সহায়তা করি।'],
  ['গুগলে ১ নম্বরে আসার গ্যারান্টি আছে?', 'সার্চের শব্দ, গ্রাহকের অবস্থান ও অন্য ব্যবসার প্রতিযোগিতা ফলাফলে প্রভাব ফেলে। আমরা আপনার প্রোফাইল ও ওয়েবসাইটের তথ্য এমনভাবে সাজাই, যাতে গুগল আপনার সেবা ও এলাকা বুঝতে পারে।'],
];

function Showcase() {
  const [selected, setSelected] = useState(2);
  const behind = (selected + previews.length - 1) % previews.length;
  return (
    <section className="hero-showcase" aria-label="ওয়েবসাইট ডিজাইনের প্রিভিউ">
      <div className="showcase-stack">
        {previews.map((preview, index) => {
          const front = index === selected;
          return (
            <div key={preview.id} className="showcase-frame" id={preview.id} hidden={!front && index !== behind}
              inert={!front} aria-hidden={front ? undefined : 'true'} data-layer={front ? 'front' : 'back'}>
              <div className="showcase-bar">
                <span className="showcase-lights" aria-hidden="true"><i /><i /><i /></span>
                <span className="showcase-site">{preview.site}</span>
              </div>
              <a href={preview.image} aria-label={preview.site + ' ডিজাইন পূর্ণ আকারে দেখুন'}>
                <img src={preview.image} width={preview.width} height={preview.height} alt={preview.alt} loading={preview.lazy ? 'lazy' : undefined} />
              </a>
            </div>
          );
        })}
        <div className="showcase-note showcase-note-map">
          <span className="showcase-note-icon" aria-hidden="true"><img className="offer-icon" src="/assets/google-maps.svg" width="24" height="24" alt="" /></span>
          <span><strong>গুগল ম্যাপে ব্যবসার তথ্য</strong><small>ঠিকানা, খোলার সময় ও ছবি</small></span>
        </div>
        <div className="showcase-note showcase-note-chat">
          <span className="showcase-note-icon" aria-hidden="true"><WaIcon /></span>
          <span><strong>এক ক্লিকে হোয়াটসঅ্যাপ</strong><small>ওয়েবসাইট থেকেই গ্রাহকের মেসেজ</small></span>
        </div>
      </div>
      <div className="showcase-options" role="group" aria-label="ব্যবসার ধরন বেছে নিন">
        {previews.map((preview, index) => (
          <button key={preview.id} type="button" aria-controls={preview.id} aria-pressed={index === selected}
            onClick={() => setSelected(index)}>{preview.label}</button>
        ))}
      </div>
    </section>
  );
}

function OrderForm({ formRef }) {
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState('');
  async function submit(event) {
    event.preventDefault();
    const form = event.currentTarget;
    setBusy(true);
    setResult('আপনার অনুরোধ পাঠানো হচ্ছে…');
    try {
      const response = await fetch('/api/orders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(Object.fromEntries(new FormData(form))),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error);
      form.reset();
      setResult('আপনার অনুরোধ পেয়েছি। যোগাযোগের সময় এই রেফারেন্সটি ব্যবহার করতে পারেন: ' + data.reference + '।');
    } catch (error) {
      setResult(error.message === 'Failed to fetch' ? 'সংযোগে সমস্যা হয়েছে। আবার চেষ্টা করুন।' : error.message);
    } finally {
      setBusy(false);
    }
  }
  return (
    <form id="order-form" className="card form-card" ref={formRef} onSubmit={submit}>
      <h3>অর্ডার ফর্ম</h3>
      <p>নাম ও মোবাইল নম্বর দিন। আমরা কল করে বিস্তারিত জেনে কাজ শুরু করব।</p>
      <div className="form-grid">
        <label>আপনার নাম *<input name="name" required maxLength={100} autoComplete="name" placeholder="আপনার নাম লিখুন" /></label>
        <label>মোবাইল বা হোয়াটসঅ্যাপ নম্বর *<input name="phone" type="tel" required maxLength={24} autoComplete="tel" placeholder="01XXXXXXXXX" /></label>
        <label className="full">ব্যবসার নাম<input name="business" maxLength={120} placeholder="যেমন, প্রগতি ডেন্টাল কেয়ার" /></label>
        <label className="full">কিছু জানাতে চাইলে লিখুন<textarea name="message" rows={3} maxLength={1000} placeholder="আপনার প্রশ্ন বা প্রয়োজন" /></label>
      </div>
      <button className="btn dark full-button" type="submit" disabled={busy}>অর্ডার করুন — ৳২৪,৫০০ <i aria-hidden="true">→</i></button>
      <small className="form-note"><Svg><path d="M12 22s7-3.5 7-10V5l-7-3-7 3v7c0 6.5 7 10 7 10z" /><path d="m9 12 2 2 4-4" /></Svg> ফর্ম জমা দিতে কোনো পেমেন্ট লাগবে না।</small>
      <p id="order-result" role="status">{result}</p>
    </form>
  );
}

export default function Landing({ offer }) {
  const heroActions = useRef(null);
  const formRef = useRef(null);
  const [sticky, setSticky] = useState(false);

  useEffect(() => {
    if (!('IntersectionObserver' in window)) return undefined;
    let heroPassed = false;
    let formVisible = true;
    const observer = new IntersectionObserver((entries) => {
      for (const entry of entries) {
        if (entry.target === heroActions.current) heroPassed = entry.boundingClientRect.bottom <= 0;
        else formVisible = entry.isIntersecting;
      }
      setSticky(heroPassed && !formVisible);
    });
    observer.observe(heroActions.current);
    observer.observe(formRef.current);
    return () => observer.disconnect();
  }, []);

  return (
    <>
      <header className="top"><div className="wrap nav">
        <a className="brand" href="/offer"><img src="/assets/growbard-logo.svg" width="200" height="40" alt="Growbard" /></a>
        <span className="nav-copy">ওয়েবসাইট + গুগল প্রোফাইল + লোকাল SEO</span>
        <div className="actions">
          <a className="btn outline wa" href={whatsapp} aria-label="হোয়াটসঅ্যাপে কথা বলুন"><WaIcon /><span>হোয়াটসঅ্যাপ</span></a>
          <a className="btn dark" href="#order">অর্ডার করুন</a>
        </div>
      </div></header>
      <main>
        <section className="hero"><div className="wrap hero-grid">
          <div className="hero-copy">
            <span className="pill hero-pill">লোকাল ব্যবসার জন্য সম্পূর্ণ অনলাইন প্যাকেজ</span>
            <h1 id="offer-headline">{offer ? offer.headline : <>গ্রাহক গুগলে খুঁজলেই<br />যেন পায় <em>আপনার ব্যবসা</em></>}</h1>
            <p id="offer-description">{offer ? offer.description : 'প্রফেশনাল ওয়েবসাইট, গুগল বিজনেস প্রোফাইল আর লোকাল SEO — এক প্যাকেজে। কাজ করবে আমাদের টিম, আর ব্যবসা সামলাবেন আপনি।'}</p>
            <div className="actions hero-actions" ref={heroActions}>
              <a className="btn dark rounded" href="#order"><span id="offer-button">{offer ? offer.button : 'অর্ডার করুন'}</span> <i aria-hidden="true">→</i></a>
              <a className="btn green rounded wa" href={whatsapp}><WaIcon />হোয়াটসঅ্যাপে কথা বলুন</a>
            </div>
            <ul className="checks hero-checks"><li>আনলিমিটেড পেজ</li><li>এক বছর ডোমেইন ও হোস্টিং</li><li>এক বছর সাপোর্ট</li><li>গুগল প্রোফাইল ও লোকাল SEO</li></ul>
            <div className="proof">
              <div><span className="proof-icon icon-brand"><img className="offer-icon" src="/assets/google-maps.svg" width="24" height="24" alt="" /></span><span><b>গুগল সার্চ ও ম্যাপ</b><small>ব্যবসার তথ্য সেটআপ</small></span></div>
              <div><span className="proof-icon"><Svg><circle cx="12" cy="12" r="9" /><path d="M12 7v5l3 2" /></Svg></span><span><b>৩–১০ দিনে প্রস্তুত</b><small>প্রয়োজনীয় তথ্য পাওয়ার পর</small></span></div>
            </div>
          </div>
          <Showcase />
        </div></section>

        <section className="wrap section" id="package">
          <div className="section-head">
            <span className="pill">যা যা পাচ্ছেন</span>
            <h2>আপনার ব্যবসার জন্য একটি পূর্ণ অনলাইন প্যাকেজ</h2>
            <p>ওয়েবসাইট, গুগল প্রোফাইল, SEO, ডোমেইন, হোস্টিং আর সাপোর্ট — সব একসাথে, আলাদা কোনো ঝামেলা ছাড়াই।</p>
          </div>
          <div className="features">
            <article className="card">
              <span className="feature-icon"><Svg><rect x="3" y="4.5" width="18" height="15" rx="2" /><path d="M3 9h18m-7 3-2 4m-2-4-2 2 2 2m6-4 2 2-2 2" /></Svg></span>
              <h3>প্রফেশনাল ওয়েবসাইট</h3>
              <p>আপনার ব্যবসার জন্য আলাদা করে বানানো, মোবাইলে দ্রুত খোলে এমন ওয়েবসাইট।</p>
              <ul className="checks"><li>আনলিমিটেড পেজের কাস্টম ডিজাইন</li><li>মোবাইল-ফ্রেন্ডলি ও দ্রুত লোড</li><li>কল, হোয়াটসঅ্যাপ ও ম্যাপ বাটন</li></ul>
            </article>
            <article className="card">
              <span className="feature-icon icon-brand"><img className="offer-icon" src="/assets/google-business-profile.svg" width="24" height="24" alt="" /></span>
              <h3>গুগল বিজনেস প্রোফাইল</h3>
              <p>গুগল ম্যাপ ও সার্চে আপনার ব্যবসা যেন সঠিক তথ্যসহ দেখায়।</p>
              <ul className="checks"><li>নতুন প্রোফাইল তৈরি বা পুরোনোটি ঠিক করা</li><li>ভেরিফিকেশনে সহায়তা</li><li>ছবি, সার্ভিস ও রিভিউ লিংক</li></ul>
            </article>
            <article className="card">
              <span className="feature-icon icon-brand"><img className="offer-icon" src="/assets/google-search-console.svg" width="24" height="24" alt="" /></span>
              <h3>লোকাল SEO</h3>
              <p>আপনার এলাকার মানুষ সার্চ করলে যেন আপনাকে খুঁজে পায়।</p>
              <ul className="checks"><li>এলাকাভিত্তিক কিওয়ার্ড</li><li>অন-পেজ SEO ও সার্চ কনসোল</li><li>লোকাল ডিরেক্টরিতে লিস্টিং</li></ul>
            </article>
          </div>
          <div className="bonus">
            <strong>প্রথম বছর সাথে সম্পূর্ণ ফ্রি</strong>
            <span><Svg><circle cx="12" cy="12" r="9" /><ellipse cx="12" cy="12" rx="4" ry="9" /><path d="M3 12h18" /></Svg> ফ্রি ডোমেইন</span>
            <span><Svg><rect x="3" y="4" width="18" height="7" rx="2" /><rect x="3" y="13" width="18" height="7" rx="2" /><path d="M7 7.5h.01M7 16.5h.01m4-9h6m-6 9h6" /></Svg> ফ্রি হোস্টিং</span>
            <span><Svg><path d="M4 14v-3a8 8 0 0 1 16 0v3m0 3v1a2 2 0 0 1-2 2h-5" /><rect x="3" y="11" width="4" height="6" rx="1" /><rect x="17" y="11" width="4" height="6" rx="1" /></Svg> ফ্রি সাপোর্ট</span>
          </div>
        </section>

        <section className="section wrap">
          <div className="section-head"><span className="pill">কীভাবে কাজ করে</span><h2>৪টি সহজ ধাপে আপনার ব্যবসা অনলাইনে</h2></div>
          <ol className="steps">
            <li><span>১</span><h3>ফর্ম পূরণ বা হোয়াটসঅ্যাপ</h3><p>ফর্মে তথ্য দিন বা হোয়াটসঅ্যাপে মেসেজ করুন। আমরা আপনার ব্যবসা ও লক্ষ্য বুঝে নেব।</p></li>
            <li><span>২</span><h3>ডিজাইন ও রিভিশন</h3><p>আপনার ব্যবসার জন্য ডিজাইন বানাব, তারপর আপনার মতামত অনুযায়ী সংশোধন করব।</p></li>
            <li><span>৩</span><h3>লাইভ ও গুগল সেটআপ</h3><p>প্রয়োজনীয় তথ্য পাওয়ার পর ৩–১০ দিনে ওয়েবসাইট প্রস্তুত। পাশাপাশি গুগল বিজনেস প্রোফাইল ও লোকাল SEO সেটআপ করব।</p></li>
            <li><span>৪</span><h3>১ বছর সাপোর্ট</h3><p>ওয়েবসাইট লাইভের পরও পুরো এক বছর হোয়াটসঅ্যাপে সহায়তা পাবেন।</p></li>
          </ol>
        </section>

        <section id="order" className="section order-section" tabIndex={-1}>
          <div className="wrap">
            <div className="section-head"><span className="pill">শুরু করুন</span><h2>আপনার প্যাকেজ আজই অর্ডার করুন</h2><p>ফর্ম পূরণের পর আমাদের টিম আপনার সাথে যোগাযোগ করবে। চাইলে সরাসরি হোয়াটসঅ্যাপেও কথা বলতে পারেন।</p></div>
            <div className="order-grid">
              <OrderForm formRef={formRef} />
              <aside>
                <div className="card whatsapp-card">
                  <h3>হোয়াটসঅ্যাপে সরাসরি কথা বলুন</h3>
                  <p>প্রশ্ন আছে? আপনার ব্যবসার নাম বা পছন্দের ওয়েবসাইটের লিংক পাঠান।</p>
                  <a className="btn full-button" href={whatsapp}><WaIcon />মেসেজ পাঠান</a>
                </div>
                <div className="card summary">
                  <h3>সম্পূর্ণ প্যাকেজ <strong>৳২৪,৫০০</strong></h3>
                  <ul className="checks"><li>আনলিমিটেড পেজের কাস্টম ওয়েবসাইট</li><li>Google Business Profile ও লোকাল SEO</li><li>এক বছরের ডোমেইন, হোস্টিং ও সাপোর্ট</li></ul>
                </div>
              </aside>
            </div>
          </div>
        </section>

        <section className="section wrap faq">
          <div className="section-head"><h2>সাধারণ প্রশ্ন</h2></div>
          {faqs.map(([question, answer]) => <details key={question}><summary>{question}</summary><p>{answer}</p></details>)}
        </section>

        <section className="wrap closing">
          <h2>গ্রাহক আজও আপনাকে খুঁজছে<br /><em>অনলাইনে চলে আসুন</em></h2>
          <div className="actions closing-actions">
            <a href="#order" className="btn rounded">অর্ডার করুন <i aria-hidden="true">→</i></a>
            <a href={whatsapp} className="btn green rounded"><WaIcon />হোয়াটসঅ্যাপে কথা বলুন</a>
          </div>
        </section>
      </main>
      <footer className="wrap footer"><a className="brand" href="/offer"><img src="/assets/growbard-logo.svg" width="200" height="40" alt="Growbard" /></a><span>© ২০২৬ Growbard</span></footer>
      <nav className="sticky-offer" aria-label="অফারের দ্রুত লিংক" hidden={!sticky}>
        <div className="wrap sticky-offer-inner">
          <p className="sticky-offer-copy"><strong>৩–১০ দিনে ওয়েবসাইট প্রস্তুত</strong><small>প্রয়োজনীয় তথ্য পাওয়ার পর</small></p>
          <div className="sticky-offer-actions">
            <a className="btn green" href={whatsapp}><WaIcon />হোয়াটসঅ্যাপ</a>
            <a className="btn dark" href="#order">অর্ডার করুন <i aria-hidden="true">→</i></a>
          </div>
        </div>
      </nav>
    </>
  );
}
