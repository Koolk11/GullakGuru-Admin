export const getAccessTokenFromRequest = (request) => {
  const authHeader = request.headers.get('authorization') || request.headers.get('Authorization') || '';
  if (authHeader.toLowerCase().startsWith('bearer ')) {
    return authHeader.slice(7).trim();
  }

  const cookieHeader = request.headers.get('cookie') || '';
  const tokenCookie = cookieHeader
    .split(';')
    .map((part) => part.trim())
    .find((part) => part.startsWith('auth_session='));

  if (!tokenCookie) return '';
  const rawToken = tokenCookie.split('=').slice(1).join('=') || '';

  try {
    return decodeURIComponent(rawToken);
  } catch (_error) {
    // Fallback to raw cookie value when token is already plain text or malformed-encoded.
    return rawToken;
  }
};
