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
  web: <Svg><path d="m8 7-5 5 5 5M16 7l5 5-5 5M14 4l-4 16" /></Svg>,
};

const previews = [
  { id: 'preview-hospital', label: 'হাসপাতাল', site: 'সিটি কেয়ার হাসপাতাল', image: '/assets/hero-hospital.webp', width: 1672, height: 941, alt: 'সিটি কেয়ার হাসপাতাল ওয়েবসাইটের নমুনা, চিকিৎসক ও হাসপাতালের ছবি', lazy: true },
  { id: 'preview-interior', label: 'ইন্টেরিয়র', site: 'আরবান স্পেস', image: '/assets/hero-interior.webp', width: 1672, height: 941, alt: 'আরবান স্পেস ওয়েবসাইটের নমুনা, সাজানো বসার ঘরের ছবি' },
  { id: 'preview-dental', label: 'ডেন্টাল ক্লিনিক', site: 'স্মাইল কেয়ার ডেন্টাল ক্লিনিক', image: '/assets/hero-dental.webp', width: 1672, height: 941, alt: 'স্মাইল কেয়ার ডেন্টাল ক্লিনিক ওয়েবসাইটের নমুনা, ডেন্টিস্ট ও সেবার তালিকা' },
  { id: 'preview-skincare', label: 'স্কিনকেয়ার', site: 'GlowSkin BD', image: '/assets/hero-skincare.webp', width: 1752, height: 897, alt: 'GlowSkin BD ওয়েবসাইটের নমুনা, স্কিনকেয়ার সিরামের ছবি', lazy: true },
];

const memo = [
  { icon: 'web', label: 'কাস্টম ওয়েবসাইট', price: '৳২০,০০০', points: ['আনলিমিটেড পেজ', 'Fast loading ও মোবাইল-ফ্রেন্ডলি', 'কল, হোয়াটসঅ্যাপ ও ম্যাপ বাটন'] },
  { image: '/assets/google-business-profile.svg', label: 'গুগল বিজনেস প্রোফাইল', price: '৳৮,০০০', points: ['পুরো প্রোফাইল সেটআপ', 'ভেরিফিকেশন সাপোর্ট', 'ছবি, সার্ভিস ও রিভিউ লিংক'] },
  { image: '/assets/google-search-console.svg', label: 'লোকাল SEO', note: '৳৮,০০০ × ৩ মাস', price: '৳২৪,০০০', points: ['Local keyword রিসার্চ', 'On-page SEO ও Search Console', 'Local directory listing'] },
];

const faqs = [
  ['ওয়েবসাইট তৈরি হতে কত দিন লাগে?', 'ব্যবসার তথ্য, ছবি আর কোন কোন পেজ চান — এগুলো পেলে ৩–১০ দিনের মধ্যে ওয়েবসাইট লাইভ হয়ে যায়। গুগল প্রোফাইলের ভেরিফিকেশন অবশ্য গুগলের নিজস্ব সময়ের ওপর নির্ভর করে।'],
  ['টাকা কখন ও কীভাবে দেব?', 'অর্ডার করতে এখন কোনো টাকা লাগে না। আগে আমরা কল করে আপনার প্রয়োজন বুঝব, তারপর আলোচনা করে পেমেন্টের সময় ও মাধ্যম ঠিক করব।'],
  ['ডোমেইন, হোস্টিং আর সাপোর্ট কত দিন ফ্রি?', 'প্রথম পুরো এক বছর ফ্রি। পরের বছর থেকে রিনিউ করতে কত খরচ হবে, তা কাজ শুরুর আগেই জানিয়ে দেব — পরে কোনো লুকানো খরচ থাকবে না।'],
  ['আগে থেকেই গুগল প্রোফাইল থাকলে কী হবে?', 'নতুন করে খোলার দরকার নেই। আপনার আগের প্রোফাইলটিই অপটিমাইজ করে দেব — ঠিকানা, খোলার সময়, সার্ভিস, ছবি আর যোগাযোগের তথ্য আপডেট করে।'],
  ['গুগলে ১ নম্বরে আসার গ্যারান্টি দেন?', 'সততার সাথে বলি — কেউই এই গ্যারান্টি দিতে পারে না। র‍্যাংকিং নির্ভর করে গ্রাহক কী লিখে খুঁজছেন, কোথা থেকে খুঁজছেন আর আশপাশের প্রতিযোগিতার ওপর। আমরা আপনার ওয়েবসাইট ও প্রোফাইল এমনভাবে সাজাই, যাতে গুগল সহজে বোঝে আপনি কী সার্ভিস দেন এবং কোথায়।'],
];

// Keep the green accent on "আপনার ব্যবসা" when the headline comes from the dashboard editor.
function highlight(headline) {
  const accent = 'আপনার ব্যবসা';
  const at = headline.lastIndexOf(accent);
  const lead = at < 0 ? headline : headline.slice(0, at);
  const breakAt = lead.indexOf('খুঁজলেই ');
  const first = breakAt < 0 ? lead : <>{lead.slice(0, breakAt + 7)}<br />{lead.slice(breakAt + 8)}</>;
  if (at < 0) return first;
  return <>{first}<em>{accent}</em>{headline.slice(at + accent.length)}</>;
}

// Bold the three services in the hero description so the offer reads at a glance.
function emphasize(text) {
  const terms = ['ওয়েবসাইট', 'গুগল বিজনেস প্রোফাইল', 'লোকাল SEO'];
  return text.split(new RegExp('(' + terms.join('|') + ')')).map((part, i) => terms.includes(part) ? <b key={i}>{part}</b> : part);
}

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
          <span><strong>গুগল ম্যাপে আপনার ব্যবসা</strong><small>ঠিকানা, খোলার সময় ও ছবি</small></span>
        </div>
        <div className="showcase-note showcase-note-chat">
          <span className="showcase-note-icon" aria-hidden="true"><WaIcon /></span>
          <span><strong>এক ক্লিকে হোয়াটসঅ্যাপ</strong><small>ওয়েবসাইট থেকে সরাসরি মেসেজ</small></span>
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
    <aside className="lp-memo" aria-label="প্যাকেজের দামের মেমো">
        <header className="lp-memo-head">
          <img src="/assets/growbard-logo.svg" width="200" height="40" alt="Growbard" />
          <span className="lp-memo-title"><b>প্যাকেজ মেমো</b><small>কী কী পাচ্ছেন, এক নজরে</small></span>
        </header>
        <ul className="lp-memo-lines">
          {memo.map((line) => (
            <li key={line.label}>
              <span className={'lp-memo-icon' + (line.image ? ' is-brand' : '')}>{line.image ? <img className="offer-icon" src={line.image} width="20" height="20" alt="" /> : icons[line.icon]}</span>
              <span className="lp-memo-item"><b>{line.label}</b>{line.note && <small>{line.note}</small>}</span>
              <span className="lp-memo-price">{line.price}</span>
              <span className="lp-memo-points">{line.points.map((point) => <span key={point}>{point}</span>)}</span>
            </li>
          ))}
          <li className="is-free">
            <span className="lp-memo-icon">{icons.check}</span>
            <span className="lp-memo-item"><b>প্রথম ১ বছর একদম ফ্রি</b></span>
            <span className="lp-memo-price">ফ্রি</span>
            <span className="lp-memo-points"><span>ডোমেইন</span><span>হোস্টিং</span><span>সাপোর্ট</span></span>
          </li>
        </ul>
        <div className="lp-memo-total"><span>আলাদাভাবে নিলে খরচ</span><s>৳৫২,০০০</s></div>
        <div className="lp-memo-offer">
          <span><small>পুরো প্যাকেজ মাত্র</small><strong>৳২৪,৮০০</strong></span>
          <span className="lp-memo-badge">{icons.check}বিশেষ অফার</span>
        </div>
        <p className="lp-memo-note">{icons.shield}সব সার্ভিসসহ একবারই পেমেন্ট, কোনো hidden charge নেই</p>
    </aside>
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
      const params = new URLSearchParams(window.location.search);
      const attribution = Object.fromEntries(
        ['utm_source', 'utm_medium', 'utm_campaign', 'utm_content', 'utm_term']
          .map((key) => [key, params.get(key)?.slice(0, 160)]),
      );
      const response = await fetch('/api/orders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...Object.fromEntries(new FormData(form)), ...attribution }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error);
      form.reset();
      setPhone('');
      setDone(data.reference);
      try {
        window.fbq?.('track', 'Lead', {}, { eventID: 'lead-' + data.reference });
      } catch {
        // Pixel failures must not affect an already-saved lead.
      }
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
          <h3>ধন্যবাদ! অর্ডারটি আমরা পেয়েছি।</h3>
          <p>খুব শিগগিরই আমাদের টিম আপনাকে কল করবে। আপনার রেফারেন্স নম্বর:</p>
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
            <span><h3>এখনই অর্ডার করুন</h3><p className="lp-form-sub">নাম আর নম্বর দিলেই হবে — বাকিটা আমরা ফোনে জেনে নেব।</p></span>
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
              <span className="lp-label">ব্যবসার নাম <small>অপশনাল</small></span>
              <span className="lp-input">{icons.store}<input name="business" maxLength={120} placeholder="যেমন, প্রগতি ডেন্টাল কেয়ার" /></span>
            </label>
            <label className="lp-field is-wide">
              <span className="lp-label">আর কিছু জানাতে চান? <small>অপশনাল</small></span>
              <textarea name="message" rows={2} maxLength={1000} placeholder="যেমন: কোন এলাকায় ব্যবসা, কেমন ওয়েবসাইট চান" />
            </label>
          </div>
          {error && <p className="lp-error" id="order-result" role="alert">{error}</p>}
          <button className="lp-btn lp-btn-primary lp-submit" type="submit" disabled={busy}>
            {busy ? <><span className="lp-spin" aria-hidden="true" />পাঠানো হচ্ছে…</> : <>অর্ডার করুন — ৳২৪,৮০০ <i aria-hidden="true">→</i></>}
          </button>
          <p className="lp-form-note">{icons.shield}এখন কোনো টাকা দিতে হবে না — আগে কথা, পরে কাজ</p>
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
            <a href="#order-form">দাম ও অর্ডার</a>
            <a href="#faq">প্রশ্ন</a>
          </nav>
          <div className="lp-nav-actions">
            <a className="lp-btn lp-btn-wa" href={whatsapp} aria-label="হোয়াটসঅ্যাপে কথা বলুন"><WaIcon /><span>হোয়াটসঅ্যাপ</span></a>
            <a className="lp-btn lp-btn-primary" href="#order-form">অর্ডার করুন</a>
          </div>
        </div>
      </header>

      <main>
        <section className="lp-hero">
          <div className="lp-wrap lp-hero-grid">
            <div className="lp-hero-copy">
              <span className="lp-eyebrow">দোকান, ক্লিনিক ও লোকাল ব্যবসার জন্য</span>
              <h1 id="offer-headline">{offer ? highlight(offer.headline) : <>গ্রাহক গুগলে খুঁজলেই<br />সহজে পাবে <em>আপনার ব্যবসা</em></>}</h1>
              <p id="offer-description">{emphasize(offer ? offer.description : 'ওয়েবসাইট, গুগল বিজনেস প্রোফাইল আর লোকাল SEO — সব এক প্যাকেজে। পুরো কাজ আমাদের টিম করবে, আপনি শুধু নতুন গ্রাহক সামলাবেন।')}</p>
              <div className="lp-hero-actions" ref={heroActions}>
                <a className="lp-btn lp-btn-primary lp-btn-lg" href="#order-form"><span id="offer-button">{offer ? offer.button : 'অর্ডার করুন'}</span> <i aria-hidden="true">→</i></a>
                <a className="lp-btn lp-btn-green lp-btn-lg" href={whatsapp}><WaIcon />হোয়াটসঅ্যাপে কথা বলুন</a>
              </div>
              <ul className="lp-checks lp-hero-checks"><li>আনলিমিটেড পেজ</li><li>ডোমেইন ও হোস্টিং ১ বছর ফ্রি</li><li>১ বছর সাপোর্ট ফ্রি</li><li>গুগল প্রোফাইল ও লোকাল SEO</li></ul>
              <div className="lp-proof">
                <div><span className="lp-proof-icon is-brand"><img className="offer-icon" src="/assets/google-maps.svg" width="24" height="24" alt="" /></span><span><b>গুগল সার্চ ও ম্যাপে</b><small>ঠিকানা, খোলার সময় ও ছবিসহ</small></span></div>
                <div><span className="lp-proof-icon">{icons.clock}</span><span><b>৩–১০ দিনে লাইভ</b><small>সব তথ্য পাওয়ার পর থেকে</small></span></div>
              </div>
            </div>
            <Showcase />
          </div>
        </section>

        <section className="lp-order" id="order" ref={orderRef} tabIndex={-1}>
          <div className="lp-wrap">
            <div className="lp-head">
              <span className="lp-kicker">প্যাকেজ ও দাম</span>
              <h2>অনলাইনে যা দরকার,<br /><em>সব এক প্যাকেজে</em></h2>
              <p>মেমোতে মিলিয়ে নিন কী কী পাচ্ছেন। পছন্দ হলে শুধু নাম আর নম্বর দিন — এক মিনিটেই অর্ডার কনফার্ম।</p>
            </div>
            <div className="lp-checkout">
              <Memo />
              <a className="lp-flow" href="#order-form" aria-label="অর্ডার ফর্মে যান"><Svg><path d="M5 12h14M13 6l6 6-6 6" /></Svg></a>
              <OrderForm formRef={formRef} />
            </div>
          </div>
        </section>

        <section className="lp-section lp-wrap lp-faq" id="faq">
          <div className="lp-head"><span className="lp-kicker">প্রশ্ন ও উত্তর</span><h2>অর্ডারের আগে যা জানতে চান</h2></div>
          {faqs.map(([question, answer]) => <details key={question}><summary>{question}</summary><p>{answer}</p></details>)}
          <p className="lp-faq-more">অন্য কোনো প্রশ্ন? <a href={whatsapp}><WaIcon />হোয়াটসঅ্যাপে জিজ্ঞেস করুন</a></p>
        </section>
      </main>

      <nav className="lp-sticky" aria-label="দ্রুত অর্ডার" data-show={sticky ? "true" : undefined} inert={!sticky}>
        <a className="lp-btn lp-btn-green" href={whatsapp}><WaIcon />হোয়াটসঅ্যাপ</a>
        <a className="lp-btn lp-btn-primary" href="#order-form">অর্ডার করুন <i aria-hidden="true">→</i></a>
      </nav>
    </div>
  );
}
