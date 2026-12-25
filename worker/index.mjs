const COURSE_ORIGIN = 'https://michaelzx71.github.io';
const WORKS = new Set(['jianggu', 'music-dream', 'dongdong', 'xinjiang-lantern', 'starship', 'drum', 'heartbeat', 'jiangxiang-blind-box', 'jiangzhou-four-arts']);
const CATEGORIES = new Set(['idea', 'technical', 'interaction']);
const VISITOR = /^[0-9a-f]{64}$/;
const REQUEST_ID = /^[0-9a-f-]{36}$/;
const PAGE_SIZE = 20;
const utf8 = new TextEncoder();

const hex = (bytes) => Array.from(new Uint8Array(bytes), (byte) => byte.toString(16).padStart(2, '0')).join('');
const digest = async (value) => hex(await crypto.subtle.digest('SHA-256', utf8.encode(value)));
const positiveId = (value) => typeof value === 'number' && Number.isSafeInteger(value) && value > 0;

function reply(data, status = 200) {
  return Response.json(data, {
    status,
    headers: {
      'Access-Control-Allow-Origin': COURSE_ORIGIN,
      'Cache-Control': 'no-store',
      'X-Content-Type-Options': 'nosniff',
    },
  });
}

async function counts(db, visitor, work = null) {
  const [likes, comments] = await db.batch([
    db.prepare(`SELECT work, COUNT(*) AS total, MAX(visitor = ?) AS liked
      FROM feedback_likes WHERE (? IS NULL OR work = ?) GROUP BY work`).bind(visitor, work, work),
    db.prepare(`SELECT work, COUNT(*) AS total FROM feedback_comments
      WHERE deleted = 0 AND (? IS NULL OR work = ?) GROUP BY work`).bind(work, work),
  ]);
  const results = Object.fromEntries(Array.from(work ? [work] : WORKS, (id) => [id, { likes: 0, comments: 0, liked: false }]));
  for (const row of likes.results) if (results[row.work]) Object.assign(results[row.work], { likes: row.total, liked: row.liked === 1 });
  for (const row of comments.results) if (results[row.work]) results[row.work].comments = row.total;
  return work ? results[work] : results;
}

async function listComments(db, work, visitor, before) {
  const { results } = await db.prepare(`SELECT c.id, c.category, c.name, c.body, c.created_at AS createdAt,
    c.visitor = ? AS mine, c.parent_id AS parentId, CASE WHEN p.deleted = 0 THEN p.name END AS parentName
    FROM feedback_comments c LEFT JOIN feedback_comments p ON c.parent_id = p.id
    WHERE c.work = ? AND c.deleted = 0 AND (? IS NULL OR c.id < ?)
    ORDER BY c.id DESC LIMIT ?`).bind(visitor, work, before, before, PAGE_SIZE + 1).all();
  const entries = results.slice(0, PAGE_SIZE).map((entry) => ({ ...entry, mine: entry.mine === 1 }));
  return { entries, before: results.length > PAGE_SIZE ? entries.at(-1).id : null };
}

async function rateLimit(request, env, visitor, action, limitPerVisitor, limitPerConnection) {
  const minute = Math.floor(Date.now() / 60000);
  const address = request.headers.get('CF-Connecting-IP');
  const targets = [[`${action}:visitor:${visitor}`, limitPerVisitor]];
  if (address && env.FEEDBACK_SECRET) {
    const key = await crypto.subtle.importKey('raw', utf8.encode(env.FEEDBACK_SECRET), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
    const stamp = hex(await crypto.subtle.sign('HMAC', key, utf8.encode(`${minute}:${address}`)));
    targets.push([`${action}:connection:${stamp}`, limitPerConnection]);
  }
  const consume = (scope, limit) => env.DB.prepare(`INSERT INTO feedback_limits (scope, window)
    VALUES (?, ?) ON CONFLICT (scope, window) DO UPDATE SET count = count + 1
    WHERE count < ? RETURNING count`).bind(scope, minute, limit);
  const [, ...used] = await env.DB.batch([
    env.DB.prepare('DELETE FROM feedback_limits WHERE window < ?').bind(minute - 2),
    ...targets.map(([scope, limit]) => consume(scope, limit)),
  ]);
  return used.every((result) => result.results.length === 1);
}

async function readBody(request) {
  if (!request.headers.get('content-type')?.startsWith('application/json')) return null;
  if (Number(request.headers.get('content-length')) > 8192) return null;
  try {
    const source = await request.text();
    if (source.length > 4096) return null;
    const data = JSON.parse(source);
    return data && typeof data === 'object' && !Array.isArray(data) ? data : null;
  } catch {
    return null;
  }
}

async function addComment(request, env, work, visitor, data) {
  const { requestId, category, parentId } = data;
  const name = typeof data.name === 'string' ? data.name.trim() || '课程访客' : '课程访客';
  const body = typeof data.body === 'string' ? data.body.trim() : '';
  if (typeof requestId !== 'string' || !REQUEST_ID.test(requestId) || !CATEGORIES.has(category) ||
      name.length > 24 || body.length < 5 || body.length > 500 || (parentId !== null && !positiveId(parentId))) {
    return reply({ error: '请检查昵称、评论类别和内容（5–500 字）。' }, 400);
  }
  if (!await rateLimit(request, env, visitor, 'comment', 6, 100)) return reply({ error: '留言较频繁，请稍等片刻。' }, 429);
  const saved = await env.DB.prepare(`INSERT INTO feedback_comments
    (work, visitor, request_id, parent_id, category, name, body, created_at)
    SELECT ?, ?, ?, ?, ?, ?, ?, ?
    WHERE ? IS NULL OR EXISTS (
      SELECT 1 FROM feedback_comments WHERE id = ? AND work = ? AND deleted = 0 AND parent_id IS NULL
    ) ON CONFLICT (visitor, request_id) DO NOTHING RETURNING id`).bind(
    work, visitor, requestId, parentId, category, name, body, Date.now(), parentId, parentId, work,
  ).first();
  const existing = saved ?? await env.DB.prepare(
    'SELECT id FROM feedback_comments WHERE visitor = ? AND request_id = ? AND work = ? AND deleted = 0',
  ).bind(visitor, requestId, work).first();
  if (!existing) return reply({ error: '这条留言已无法回复，请刷新后重试。' }, 409);
  return reply({ id: existing.id, summary: await counts(env.DB, visitor, work) }, saved ? 201 : 200);
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const origin = request.headers.get('Origin');
    if (request.method === 'OPTIONS') {
      if (origin !== COURSE_ORIGIN) return reply({ error: '来源不受支持。' }, 403);
      return new Response(null, { status: 204, headers: {
        'Access-Control-Allow-Origin': COURSE_ORIGIN,
        'Access-Control-Allow-Methods': 'GET, POST, DELETE, OPTIONS',
        'Access-Control-Allow-Headers': 'Content-Type, X-Course-Visitor',
        'Access-Control-Max-Age': '600',
      } });
    }
    if (url.pathname === '/' && request.method === 'GET') {
      return Response.redirect(COURSE_ORIGIN + '/arduino-course/#/showcase', 302);
    }
    const read = request.method === 'GET';
    if ((origin && origin !== COURSE_ORIGIN) || (!read && origin !== COURSE_ORIGIN)) {
      return reply({ error: '请从课程网站发起操作。' }, 403);
    }
    const token = request.headers.get('X-Course-Visitor') ?? '';
    const visitor = VISITOR.test(token) ? await digest(token) : '';
    if (!read && !visitor) return reply({ error: '请刷新课程页面后重试。' }, 401);

    try {
      if (read && url.pathname === '/api/counts') return reply(await counts(env.DB, visitor));
      const match = /^\/api\/works\/([a-z-]+)\/(comments|like)(?:\/(\d+))?$/.exec(url.pathname);
      if (!match || !WORKS.has(match[1])) return reply({ error: '未找到该作品。' }, 404);
      const [, work, section, id] = match;
      if (read && section === 'comments' && !id) {
        const cursor = url.searchParams.get('before');
        if (cursor !== null && !positiveId(Number(cursor))) return reply({ error: '无效的评论页码。' }, 400);
        return reply(await listComments(env.DB, work, visitor, cursor === null ? null : Number(cursor)));
      }
      if (request.method === 'DELETE' && section === 'comments' && positiveId(Number(id))) {
        await env.DB.prepare(`UPDATE feedback_comments SET deleted = 1, name = '', body = ''
          WHERE id = ? AND work = ? AND visitor = ? AND deleted = 0`).bind(Number(id), work, visitor).run();
        return reply({ summary: await counts(env.DB, visitor, work) });
      }
      if (request.method !== 'POST' || id) return reply({ error: '该操作不受支持。' }, 405);
      const data = await readBody(request);
      if (!data) return reply({ error: '请求格式有误。' }, 400);
      if (section === 'comments') return await addComment(request, env, work, visitor, data);
      if (typeof data.liked !== 'boolean') return reply({ error: '无效的点赞状态。' }, 400);
      if (!await rateLimit(request, env, visitor, 'like', 30, 360)) return reply({ error: '点赞较频繁，请稍等片刻。' }, 429);
      const sql = data.liked ? 'INSERT OR IGNORE INTO feedback_likes (work, visitor) VALUES (?, ?)'
        : 'DELETE FROM feedback_likes WHERE work = ? AND visitor = ?';
      await env.DB.prepare(sql).bind(work, visitor).run();
      return reply({ summary: await counts(env.DB, visitor, work) });
    } catch (error) {
      console.error('Course feedback failed', error instanceof Error ? error.message : 'Unknown database error');
      return reply({ error: '互动暂时不可用，请稍后重试。' }, 503);
    }
  },
};
