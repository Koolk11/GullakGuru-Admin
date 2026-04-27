import { NextResponse } from 'next/server';

const DEFAULT_DEV_ALLOWED_ORIGINS = [
  'http://localhost:3000',
  'http://localhost:3001',
  'http://127.0.0.1:3000',
  'http://127.0.0.1:3001',
  'http://localhost:5173',
  'http://127.0.0.1:5173'
];

const normalizeOrigin = (value) => String(value || '').trim().replace(/\/+$/, '');

const getAllowedOrigins = () => {
  const raw = process.env.WEB_CORS_ORIGINS;
  if (!raw) {
    return process.env.NODE_ENV === 'production' ? [] : DEFAULT_DEV_ALLOWED_ORIGINS;
  }

  const origins = raw
    .split(',')
    .map((part) => normalizeOrigin(part))
    .filter(Boolean);

  return origins;
};

const buildCorsHeaders = (allowOrigin) => {
  const headers = new Headers();
  headers.set('Access-Control-Allow-Origin', allowOrigin);
  headers.set('Access-Control-Allow-Methods', 'GET, POST, PUT, PATCH, DELETE, OPTIONS');
  headers.set('Access-Control-Allow-Headers', 'Content-Type, Authorization');
  headers.set('Access-Control-Allow-Credentials', 'true');
  headers.set('Access-Control-Max-Age', '86400');
  headers.set('Vary', 'Origin');
  return headers;
};

const resolveAllowedOrigin = (requestOrigin, allowedOrigins) => {
  if (!requestOrigin) return null;
  if (allowedOrigins.includes('*')) return requestOrigin;

  const normalizedRequestOrigin = normalizeOrigin(requestOrigin);
  return allowedOrigins.includes(normalizedRequestOrigin) ? requestOrigin : null;
};

export function middleware(request) {
  const allowedOrigins = getAllowedOrigins();
  const requestOrigin = request.headers.get('origin');
  const allowedOrigin = resolveAllowedOrigin(requestOrigin, allowedOrigins);

  if (requestOrigin && !allowedOrigin) {
    return NextResponse.json({ error: 'CORS origin is not allowed.' }, { status: 403 });
  }

  if (request.method === 'OPTIONS') {
    if (requestOrigin && !allowedOrigin) {
      return NextResponse.json({ error: 'CORS origin is not allowed.' }, { status: 403 });
    }

    const preflightHeaders = buildCorsHeaders(allowedOrigin || requestOrigin || 'null');
    const requestedHeaders = request.headers.get('access-control-request-headers');
    if (requestedHeaders) {
      preflightHeaders.set('Access-Control-Allow-Headers', requestedHeaders);
    }
    return new NextResponse(null, { status: 204, headers: preflightHeaders });
  }

  const response = NextResponse.next();
  if (requestOrigin) {
    const corsHeaders = buildCorsHeaders(allowedOrigin || requestOrigin || '*');
    corsHeaders.forEach((value, key) => response.headers.set(key, value));
  }

  return response;
}

export const config = {
  matcher: ['/api/web/v1/:path*']
};
