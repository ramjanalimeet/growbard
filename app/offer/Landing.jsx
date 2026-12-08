'use client';

import { useEffect, useRef, useState } from 'react';
import './landing.css';

const whatsapp = 'https://wa.me/8801577789618';

function Svg({ children }) {
  return (
    <svg className="offer-icon" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
      {children}
    </svg>
  );
}

const WaIcon = () => <span className="wa-icon" aria-hidden="true" />;

const icons = {
  clock: <Svg><circle cx="12" cy="12" r="9" /><path d="M12 7v5l3 2" /></Svg>,
  pages: <Svg><rect x="4" y="3" width="13" height="16" rx="2" /><path d="M8 21h10a2 2 0 0 0 2-2V7M8 8h5m-5 4h5" /></Svg>,
  shield: <Svg><path d="M12 22s7-3.5 7-10V5l-7-3-7 3v7c0 6.5 7 10 7 10z" /><path d="m9 12 2 2 4-4" /></Svg>,
  lock: <Svg><rect x="5" y="11" width="14" height="10" rx="2" /><path d="M8 11V7a4 4 0 0 1 8 0v4" /></Svg>,
  phone: <Svg><path d="M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1.9.4 1.8.7 2.7a2 2 0 0 1-.5 2.1L8 9.8a16 16 0 0 0 6 6l1.3-1.3a2 2 0 0 1 2.1-.4c.9.3 1.8.6 2.7.7a2 2 0 0 1 1.7 2z" /></Svg>,
  user: <Svg><circle cx="12" cy="8" r="4" /><path d="M4 21a8 8 0 0 1 16 0" /></Svg>,
  check: <Svg><path d="m5 12.5 4.5 4.5L19 7.5" /></Svg>,
  store: <Svg><path d="M3 9.5 4.5 4h15L21 9.5M3 9.5h18M3 9.5a3 3 0 0 0 6 0 3 3 0 0 0 6 0 3 3 0 0 0 6 0M5 12v8h14v-8M10 20v-5h4v5" /></Svg>,
  msg: <Svg><path d="M21 12a8 8 0 0 1-11.6 7.1L4 20.5l1.4-5A8 8 0 1 1 21 12z" /></Svg>,
  web: <Svg><rect x="3" y="4.5" width="18" height="15" rx="2" /><path d="M3 9h18M7 6.8h.01M10 6.8h.01" /></Svg>,
};

const previews = [
  { id: 'preview-hospital', label: 'হাসপাতাল', site: 'সিটি কেয়ার হাসপাতাল', image: '/assets/hero-hospital.webp', width: 1672, height: 941, alt: 'সিটি কেয়ার হাসপাতাল ওয়েবসাইটের নমুনা, চিকিৎসক ও হাসপাতালের ছবি', lazy: true },
  { id: 'preview-interior', label: 'ইন্টেরিয়র', site: 'আরবান স্পেস', image: '/assets/hero-interior.webp', width: 1672, height: 941, alt: 'আরবান স্পেস ওয়েবসাইটের নমুনা, সাজানো বসার ঘরের ছবি' },
  { id: 'preview-dental', label: 'ডেন্টাল ক্লিনিক', site: 'স্মাইল কেয়ার ডেন্টাল ক্লিনিক', image: '/assets/hero-dental.webp', width: 1672, height: 941, alt: 'স্মাইল কেয়ার ডেন্টাল ক্লিনিক ওয়েবসাইটের নমুনা, ডেন্টিস্ট ও সেবার তালিকা' },
  { id: 'preview-skincare', label: 'স্কিনকেয়ার', site: 'GlowSkin BD', image: '/assets/hero-skincare.webp', width: 1752, height: 897, alt: 'GlowSkin BD ওয়েবসাইটের নমুনা, স্কিনকেয়ার সিরামের ছবি', lazy: true },
];

const services = [
  {
    icon: icons.web, title: 'প্রফেশনাল ওয়েবসাইট', text: 'আপনার ব্যবসার জন্য আলাদা করে বানানো, মোবাইলে দ্রুত খোলে।',
    points: ['আনলিমিটেড পেজ', 'মোবাইল-ফ্রেন্ডলি ও দ্রুত', 'কল, হোয়াটসঅ্যাপ ও ম্যাপ বাটন'],
  },
  {
    image: '/assets/google-business-profile.svg', title: 'গুগল বিজনেস প্রোফাইল', text: 'গুগল ম্যাপ ও সার্চে সঠিক তথ্যসহ আপনার ব্যবসা।',
    points: ['প্রোফাইল তৈরি বা ঠিক করা', 'ভেরিফিকেশনে সহায়তা', 'ছবি, সার্ভিস ও রিভিউ লিংক'],
  },
  {
    image: '/assets/google-search-console.svg', title: 'লোকাল SEO', text: 'এলাকার মানুষ সার্চ করলে যেন আপনাকে খুঁজে পায়।',
    points: ['এলাকাভিত্তিক কিওয়ার্ড', 'অন-পেজ SEO ও সার্চ কনসোল', 'লোকাল ডিরেক্টরিতে লিস্টিং'],
  },
];

const memo = [
  { icon: 'web', label: 'ওয়েবসাইট ডিজাইন', note: 'আনলিমিটেড পেজ, মোবাইল-ফ্রেন্ডলি', price: '৳২০,০০০' },
  { image: '/assets/google-business-profile.svg', label: 'Google Business Profile', note: 'সেটআপ ও ভেরিফিকেশনে সহায়তা', price: '৳৮,০০০' },
  { image: '/assets/google-search-console.svg', label: 'লোকাল SEO', note: '৳৮,০০০ × ৩ মাস', price: '৳২৪,০০০' },
];

const faqs = [
  ['কাজ শেষ হতে কত দিন লাগবে?', 'ব্যবসার তথ্য, ছবি ও পেজে কী রাখতে চান তা পাওয়ার পর ৩–১০ দিনের মধ্যে ওয়েবসাইট প্রস্তুত হবে। Google Business Profile ভেরিফিকেশনের সময় গুগলের পর্যালোচনার ওপর নির্ভর করে।'],
  ['পেমেন্ট কীভাবে করব?', 'ফর্ম জমা দিতে পেমেন্ট লাগে না। আপনার প্রয়োজন নিয়ে কথা বলার পর পেমেন্টের সময় ও পদ্ধতি ঠিক করা হবে।'],
  ['ডোমেইন, হোস্টিং ও সাপোর্ট কতদিন থাকবে?', 'প্রথম বছরের ডোমেইন, হোস্টিং ও সাপোর্ট অন্তর্ভুক্ত। কাজ নিশ্চিত করার আগে পরের বছরের নবায়নের শর্ত জেনে নিতে পারবেন।'],
  ['আগে থেকেই Google Business Profile থাকলে কী হবে?', 'নতুন প্রোফাইল খোলার আগে বিদ্যমান প্রোফাইলটি দেখি। প্রয়োজন হলে ঠিকানা, সময়সূচি, সেবা ও যোগাযোগের তথ্য আপডেট করতে সহায়তা করি।'],
  ['গুগলে ১ নম্বরে আসার গ্যারান্টি আছে?', 'সার্চের শব্দ, গ্রাহকের অবস্থান ও অন্য ব্যবসার প্রতিযোগিতা ফলাফলে প্রভাব ফেলে। আমরা আপনার প্রোফাইল ও ওয়েবসাইটের তথ্য এমনভাবে সাজাই, যাতে গুগল আপনার সেবা ও এলাকা বুঝতে পারে।'],
];

const toLatin = (value) => value.replace(/[০-৯]/g, (digit) => String(digit.charCodeAt(0) - 2534)).replace(/[\s()-]/g, '');
const validPhone = (value) => /^(?:\+?880|0)1[3-9]\d{8}$/.test(toLatin(value));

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

function Memo() {
  return (
    <div className="lp-memo-wrap">
      <aside className="lp-memo" aria-label="প্যাকেজের দামের মেমো">
        <header className="lp-memo-head">
          <img src="/assets/growbard-logo.svg" width="200" height="40" alt="Growbard" />
          <span className="lp-memo-title"><b>প্যাকেজ মেমো</b><small>সম্পূর্ণ অনলাইন প্যাকেজ</small></span>
        </header>
        <ul className="lp-memo-lines">
          {memo.map((line) => (
            <li key={line.label}>
              <span className={'lp-memo-icon' + (line.image ? ' is-brand' : '')}>{line.image ? <img className="offer-icon" src={line.image} width="20" height="20" alt="" /> : icons[line.icon]}</span>
              <span className="lp-memo-item"><b>{line.label}</b><small>{line.note}</small></span>
              <span className="lp-memo-price">{line.price}</span>
            </li>
          ))}
          <li className="is-free">
            <span className="lp-memo-icon">{icons.check}</span>
            <span className="lp-memo-item"><b>ডোমেইন, হোস্টিং ও সাপোর্ট</b><small>প্রথম ১ বছর</small></span>
            <span className="lp-memo-price">ফ্রি</span>
          </li>
        </ul>
        <div className="lp-memo-total"><span>মোট মূল্য</span><s>৳৫২,০০০</s></div>
        <div className="lp-memo-offer">
          <span><small>অফার মূল্য</small><strong>৳২৪,৮০০</strong></span>
          <span className="lp-memo-save">সাশ্রয়<b>৳২৭,২০০</b></span>
        </div>
        <p className="lp-memo-note">{icons.shield}সব কিছু সহ এককালীন মূল্য — কোনো লুকানো খরচ নেই</p>
      </aside>
    </div>
  );
}

function OrderForm({ formRef }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [done, setDone] = useState('');
  const [phone, setPhone] = useState('');
  const phoneOk = validPhone(phone);

  async function submit(event) {
    event.preventDefault();
    const form = event.currentTarget;
    setBusy(true);
    setError('');
    try {
      const response = await fetch('/api/orders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(Object.fromEntries(new FormData(form))),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error);
      form.reset();
      setPhone('');
      setDone(data.reference);
    } catch (problem) {
      setError(problem.message === 'Failed to fetch' ? 'সংযোগে সমস্যা হয়েছে। আবার চেষ্টা করুন।' : problem.message || 'কিছু একটা ভুল হয়েছে। আবার চেষ্টা করুন।');
    } finally {
      setBusy(false);
    }
  }

  return (
    <form id="order-form" className="lp-form" ref={formRef} onSubmit={submit}>
      {done ? (
        <div className="lp-success" id="order-result" role="status">
          <span className="lp-success-icon">{icons.check}</span>
          <h3>ধন্যবাদ! অর্ডার পেয়েছি।</h3>
          <p>আমাদের টিম শীঘ্রই আপনাকে কল করবে। আপনার রেফারেন্স:</p>
          <strong className="lp-ref">{done}</strong>
          <div className="lp-success-actions">
            <a className="lp-btn lp-btn-green" href={whatsapp + '?text=' + encodeURIComponent('আমার অর্ডার রেফারেন্স: ' + done)}><WaIcon />হোয়াটসঅ্যাপে জানান</a>
            <button type="button" className="lp-btn lp-btn-ghost" onClick={() => setDone('')}>নতুন অর্ডার</button>
          </div>
        </div>
      ) : (
        <>
          <div className="lp-form-head">
            <span className="lp-form-icon">{icons.phone}</span>
            <span><h3>অর্ডার করুন</h3><p className="lp-form-sub">নাম ও নম্বর দিন — আমরা কল করে বাকিটা জেনে নেব।</p></span>
          </div>
          <div className="lp-fields">
            <label className="lp-field">
              <span className="lp-label">আপনার নাম</span>
              <span className="lp-input">{icons.user}<input name="name" required maxLength={100} autoComplete="name" placeholder="যেমন, রাকিব হাসান" /></span>
            </label>
            <label className="lp-field">
              <span className="lp-label">মোবাইল / হোয়াটসঅ্যাপ</span>
              <span className="lp-input" data-valid={phoneOk ? 'true' : undefined}>
                {icons.phone}
                <input name="phone" type="tel" inputMode="tel" required maxLength={24} autoComplete="tel" placeholder="01XXXXXXXXX"
                  value={phone} onChange={(event) => setPhone(event.target.value)} />
                {phoneOk && <span className="lp-input-ok" aria-label="নম্বর ঠিক আছে">✓</span>}
              </span>
            </label>
            <label className="lp-field is-wide">
              <span className="lp-label">ব্যবসার নাম <small>ঐচ্ছিক</small></span>
              <span className="lp-input">{icons.store}<input name="business" maxLength={120} placeholder="যেমন, প্রগতি ডেন্টাল কেয়ার" /></span>
            </label>
            <label className="lp-field is-wide">
              <span className="lp-label">কিছু জানাতে চাইলে <small>ঐচ্ছিক</small></span>
              <textarea name="message" rows={2} maxLength={1000} placeholder="যেমন, কোন এলাকায় ব্যবসা বা কী ধরনের ওয়েবসাইট চান" />
            </label>
          </div>
          {error && <p className="lp-error" id="order-result" role="alert">{error}</p>}
          <button className="lp-btn lp-btn-primary lp-submit" type="submit" disabled={busy}>
            {busy ? <><span className="lp-spin" aria-hidden="true" />পাঠানো হচ্ছে…</> : <>অর্ডার করুন — ৳২৪,৮০০ <i aria-hidden="true">→</i></>}
          </button>
          <p className="lp-form-note">{icons.shield}ফর্ম জমা দিতে কোনো পেমেন্ট লাগবে না</p>
          <a className="lp-form-wa" href={whatsapp}><WaIcon />ফর্ম ছাড়াই হোয়াটসঅ্যাপে অর্ডার করুন</a>
        </>
      )}
    </form>
  );
}

export default function Landing({ offer }) {
  const heroActions = useRef(null);
  const orderRef = useRef(null);
  const formRef = useRef(null);
  const [sticky, setSticky] = useState(false);

  useEffect(() => {
    if (!('IntersectionObserver' in window)) return undefined;
    let heroPassed = false;
    let orderVisible = false;
    const observer = new IntersectionObserver((entries) => {
      for (const entry of entries) {
        if (entry.target === heroActions.current) heroPassed = entry.boundingClientRect.bottom <= 0;
        else orderVisible = entry.isIntersecting;
      }
      setSticky(heroPassed && !orderVisible);
    });
    observer.observe(heroActions.current);
    observer.observe(orderRef.current);
    return () => observer.disconnect();
  }, []);

  return (
    <div className="lp">
      <header className="lp-top">
        <div className="lp-wrap lp-nav">
          <a className="lp-brand" href="/offer"><img src="/assets/growbard-logo.svg" width="200" height="40" alt="Growbard" /></a>
          <nav className="lp-links" aria-label="পেজের অংশ">
            <a href="#package">সেবা</a>
            <a href="#order">দাম ও অর্ডার</a>
            <a href="#faq">প্রশ্ন</a>
          </nav>
          <div className="lp-nav-actions">
            <a className="lp-btn lp-btn-wa" href={whatsapp} aria-label="হোয়াটসঅ্যাপে কথা বলুন"><WaIcon /><span>হোয়াটসঅ্যাপ</span></a>
            <a className="lp-btn lp-btn-primary" href="#order">অর্ডার করুন</a>
          </div>
        </div>
      </header>

      <main>
        <section className="lp-hero">
          <div className="lp-wrap lp-hero-grid">
            <div className="lp-hero-copy">
              <span className="lp-eyebrow">লোকাল ব্যবসার জন্য সম্পূর্ণ অনলাইন প্যাকেজ</span>
              <h1 id="offer-headline">{offer ? offer.headline : <>গ্রাহক গুগলে খুঁজলেই<br />যেন পায় <em>আপনার ব্যবসা</em></>}</h1>
              <p id="offer-description">{offer ? offer.description : 'প্রফেশনাল ওয়েবসাইট, গুগল বিজনেস প্রোফাইল আর লোকাল SEO — এক প্যাকেজে। কাজ করবে আমাদের টিম, আর ব্যবসা সামলাবেন আপনি।'}</p>
              <div className="lp-hero-actions" ref={heroActions}>
                <a className="lp-btn lp-btn-primary lp-btn-lg" href="#order"><span id="offer-button">{offer ? offer.button : 'অর্ডার করুন'}</span> <i aria-hidden="true">→</i></a>
                <a className="lp-btn lp-btn-green lp-btn-lg" href={whatsapp}><WaIcon />হোয়াটসঅ্যাপে কথা বলুন</a>
              </div>
              <ul className="lp-checks lp-hero-checks"><li>আনলিমিটেড পেজ</li><li>এক বছর ডোমেইন ও হোস্টিং</li><li>এক বছর সাপোর্ট</li><li>গুগল প্রোফাইল ও লোকাল SEO</li></ul>
              <div className="lp-proof">
                <div><span className="lp-proof-icon is-brand"><img className="offer-icon" src="/assets/google-maps.svg" width="24" height="24" alt="" /></span><span><b>গুগল সার্চ ও ম্যাপ</b><small>ব্যবসার তথ্য সেটআপ</small></span></div>
                <div><span className="lp-proof-icon">{icons.clock}</span><span><b>৩–১০ দিনে প্রস্তুত</b><small>প্রয়োজনীয় তথ্য পাওয়ার পর</small></span></div>
              </div>
            </div>
            <Showcase />
          </div>
        </section>

        <section className="lp-section lp-wrap" id="package">
          <div className="lp-head">
            <span className="lp-kicker">যা যা পাচ্ছেন</span>
            <h2>এক প্যাকেজে আপনার ব্যবসা অনলাইনে</h2>
            <p>ওয়েবসাইট বানানো থেকে গুগলে খুঁজে পাওয়া পর্যন্ত — সব কাজ আমাদের টিম করবে।</p>
          </div>
          <div className="lp-services">
            {services.map((service) => (
              <article key={service.title} className="lp-service">
                <span className={'lp-service-icon' + (service.image ? ' is-brand' : '')}>{service.image ? <img className="offer-icon" src={service.image} width="26" height="26" alt="" /> : service.icon}</span>
                <h3>{service.title}</h3>
                <p>{service.text}</p>
                <ul className="lp-checks">{service.points.map((point) => <li key={point}>{point}</li>)}</ul>
              </article>
            ))}
          </div>
          <div className="lp-bonus">
            <strong>প্রথম বছর সাথে সম্পূর্ণ ফ্রি</strong>
            <span><Svg><circle cx="12" cy="12" r="9" /><ellipse cx="12" cy="12" rx="4" ry="9" /><path d="M3 12h18" /></Svg> ফ্রি ডোমেইন</span>
            <span><Svg><rect x="3" y="4" width="18" height="7" rx="2" /><rect x="3" y="13" width="18" height="7" rx="2" /><path d="M7 7.5h.01M7 16.5h.01m4-9h6m-6 9h6" /></Svg> ফ্রি হোস্টিং</span>
            <span><Svg><path d="M4 14v-3a8 8 0 0 1 16 0v3m0 3v1a2 2 0 0 1-2 2h-5" /><rect x="3" y="11" width="4" height="6" rx="1" /><rect x="17" y="11" width="4" height="6" rx="1" /></Svg> ফ্রি সাপোর্ট</span>
          </div>
        </section>

        <section className="lp-order" id="order" ref={orderRef} tabIndex={-1}>
          <div className="lp-wrap">
            <div className="lp-head">
              <span className="lp-kicker">দাম ও অর্ডার</span>
              <h2>পুরো প্যাকেজ, <em>বিশেষ অফার মূল্যে</em></h2>
              <p>মেমোতে প্রতিটি সেবার দাম দেখুন, তারপর শুধু নাম ও নম্বর দিয়ে অর্ডার করুন।</p>
            </div>
            <div className="lp-checkout">
              <Memo />
              <OrderForm formRef={formRef} />
            </div>
          </div>
        </section>

        <section className="lp-section lp-wrap lp-faq" id="faq">
          <div className="lp-head"><span className="lp-kicker">প্রশ্ন ও উত্তর</span><h2>সাধারণ প্রশ্ন</h2></div>
          {faqs.map(([question, answer]) => <details key={question}><summary>{question}</summary><p>{answer}</p></details>)}
          <p className="lp-faq-more">আরও প্রশ্ন আছে? <a href={whatsapp}><WaIcon />হোয়াটসঅ্যাপে জিজ্ঞেস করুন</a></p>
        </section>
      </main>

      <footer className="lp-footer">
        <div className="lp-wrap lp-footer-inner">
          <a className="lp-brand" href="/offer"><img src="/assets/growbard-logo.svg" width="200" height="40" alt="Growbard" /></a>
          <a href={whatsapp} className="lp-footer-wa"><WaIcon />+৮৮০ ১৫৭৭-৭৮৯৬১৮</a>
          <span>© ২০২৬ Growbard</span>
        </div>
      </footer>

      <nav className="lp-sticky" aria-label="দ্রুত অর্ডার" data-show={sticky ? "true" : undefined} inert={!sticky}>
        <a className="lp-btn lp-btn-green" href={whatsapp}><WaIcon />হোয়াটসঅ্যাপ</a>
        <a className="lp-btn lp-btn-primary" href="#order">অর্ডার করুন <i aria-hidden="true">→</i></a>
      </nav>
    </div>
  );
}
