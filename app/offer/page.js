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

export default async function OfferPage() {
  return <Landing offer={await loadOffer()} />;
}
