const upstream = 'https://arduino-course-feedback.zxy15848244482.chatgpt.site';

const routes = [
  ['GET', /^\/api\/counts$/],
  ['POST', /^\/api\/works\/[\w-]+\/like$/],
  ['GET', /^\/api\/works\/[\w-]+\/comments$/],
  ['POST', /^\/api\/works\/[\w-]+\/comments$/],
  ['DELETE', /^\/api\/works\/[\w-]+\/comments\/\d+$/],
];

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const origin = request.headers.get('Origin');
    const preflight = request.method === 'OPTIONS';
    const method = preflight ? request.headers.get('Access-Control-Request-Method') : request.method;
    const headers = new Headers({ 'Cache-Control': 'no-store', Vary: 'Origin' });

    if (origin !== env.COURSE_ORIGIN && (origin || preflight)) {
      return new Response(null, { status: 403, headers });
    }
    if (origin) headers.set('Access-Control-Allow-Origin', origin);

    if (!routes.some(([allowed, path]) => allowed === method && path.test(url.pathname))) {
      return new Response(null, { status: 404, headers });
    }

    if (preflight) {
      headers.set('Access-Control-Allow-Methods', method);
      headers.set('Access-Control-Allow-Headers', 'Content-Type, X-Course-Visitor');
      return new Response(null, { status: 204, headers });
    }

    const visitor = request.headers.get('X-Course-Visitor') ?? '';
    if (!/^[0-9a-f]{64}$/.test(visitor)) {
      return Response.json({ error: '访客标识无效。' }, { status: 400, headers });
    }

    const forwarded = new Headers({ 'X-Course-Visitor': visitor });
    const contentType = request.headers.get('Content-Type');
    if (contentType) forwarded.set('Content-Type', contentType);

    try {
      const response = await fetch(upstream + url.pathname + url.search, {
        method,
        headers: forwarded,
        body: request.body,
        redirect: 'error',
        cache: 'no-store',
        signal: AbortSignal.timeout(10000),
      });
      headers.set('Content-Type', response.headers.get('Content-Type') ?? 'application/json');
      return new Response(response.body, { status: response.status, headers });
    } catch {
      return Response.json({ error: '互动服务暂时不可用，请稍后重试。' }, { status: 502, headers });
    }
  },
};
