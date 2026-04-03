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
  return decodeURIComponent(tokenCookie.split('=').slice(1).join('=') || '');
};
