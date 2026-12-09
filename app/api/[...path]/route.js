import { getCloudflareContext } from '@opennextjs/cloudflare';
import { handleApi } from '../../../lib/server/api.mjs';

export const dynamic = 'force-dynamic';

async function handler(request) {
  const { env } = await getCloudflareContext({ async: true });
  const url = new URL(request.url);
  return handleApi(request, {
    db: env.DB,
    password: env.DASHBOARD_PASSWORD,
    ownerUsername: env.DASHBOARD_OWNER_USERNAME,
    address: request.headers.get('CF-Connecting-IP') || 'local',
    secure: url.protocol === 'https:',
    calKey: env.CAL_API_KEY,
  });
}

export { handler as GET, handler as POST, handler as PATCH, handler as PUT, handler as DELETE };
