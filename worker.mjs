import { handleApi, setSecurityHeaders } from './api.mjs';

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    let upstream;
    if (url.pathname.startsWith('/api/')) {
      upstream = await handleApi(request, {
        db: env.DB,
        password: env.DASHBOARD_PASSWORD,
        address: request.headers.get('CF-Connecting-IP') || 'local',
        secure: url.protocol === 'https:',
      });
    } else {
      if (url.pathname === '/') {
        url.pathname = '/offer';
        return Response.redirect(url, 308);
      }
      if (url.pathname === '/offer' || url.pathname === '/offer/') url.pathname = '/index.html';
      if (url.pathname === '/dashboard' || url.pathname === '/dashboard/') url.pathname = '/dashboard.html';
      upstream = await env.ASSETS.fetch(new Request(url, request));
    }
    const response = new Response(upstream.body, upstream);
    setSecurityHeaders(response.headers);
    return response;
  },
};
