import Script from 'next/script';
import { getCloudflareContext } from '@opennextjs/cloudflare';
import { getOffer } from '../../lib/server/workspace-api.mjs';
import Landing from './Landing';

export const dynamic = 'force-dynamic';

export const metadata = {
  title: 'Growbard — ওয়েবসাইট, Google Business Profile ও লোকাল SEO',
  description: 'আনলিমিটেড পেজের ওয়েবসাইট, Google Business Profile ও লোকাল SEO একসাথে পান Growbard-এ। প্রয়োজনীয় তথ্য পাওয়ার পর ৩–১০ দিনে ওয়েবসাইট প্রস্তুত।',
};

async function loadOffer() {
  try {
    const { env } = await getCloudflareContext({ async: true });
    return env.DB ? await getOffer(env.DB) : null;
  } catch {
    return null;
  }
}

const metaPixelId = '3121295998222432';

export default async function OfferPage() {
  return (
    <>
      <Script id="meta-pixel" strategy="afterInteractive">{`
        !function(f,b,e,v,n,t,s)
        {if(f.fbq)return;n=f.fbq=function(){n.callMethod?
        n.callMethod.apply(n,arguments):n.queue.push(arguments)};
        if(!f._fbq)f._fbq=n;n.push=n;n.loaded=!0;n.version='2.0';
        n.queue=[];t=b.createElement(e);t.async=!0;
        t.src=v;s=b.getElementsByTagName(e)[0];
        s.parentNode.insertBefore(t,s)}(window, document,'script',
        'https://connect.facebook.net/en_US/fbevents.js');
        fbq('init', '${metaPixelId}');
        fbq('track', 'PageView');
      `}</Script>
      <noscript>
        <img alt="" height="1" width="1" style={{ display: 'none' }}
          src={`https://www.facebook.com/tr?id=${metaPixelId}&ev=PageView&noscript=1`} />
      </noscript>
      <Landing offer={await loadOffer()} />
    </>
  );
}
