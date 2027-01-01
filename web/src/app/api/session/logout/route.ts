export function POST(request: Request): Response {
  // A cross-origin form cannot send this header, and this route grants no CORS access.
  if (request.headers.get('X-Careely-Logout') !== '1') {
    return new Response(null, { status: 403 });
  }

  const headers = new Headers({ 'Cache-Control': 'no-store' });
  headers.append('Set-Cookie', 'careely-refresh=; Path=/; Max-Age=0; HttpOnly; SameSite=Lax');
  headers.append(
    'Set-Cookie',
    '__Host-careely-refresh=; Path=/; Max-Age=0; HttpOnly; Secure; SameSite=None',
  );
  return new Response(null, { status: 204, headers });
}
