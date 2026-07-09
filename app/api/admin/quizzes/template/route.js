import { NextResponse } from 'next/server';
import { getAdminProfileBySessionToken } from '../../../../../src/server/admin/auth/service';
import { getAccessTokenFromRequest } from '../../../../../src/server/admin/auth/getAccessTokenFromRequest';
import { getQuizCsvTemplateContent } from '../../../../../src/server/admin/quizzes/service';

const ensureAdminAuth = async (request) => {
  const sessionToken = getAccessTokenFromRequest(request);
  const admin = await getAdminProfileBySessionToken(sessionToken);
  if (!admin.ok || !admin.user?.id) {
    return {
      ok: false,
      response: NextResponse.json({ error: admin.error || 'Unauthorized access. Please login again.' }, { status: 401 })
    };
  }
  return { ok: true, admin: admin.user };
};

export async function GET(request) {
  try {
    const auth = await ensureAdminAuth(request);
    if (!auth.ok) return auth.response;

    const csvContent = await getQuizCsvTemplateContent();
    return new NextResponse(csvContent, {
      status: 200,
      headers: {
        'Content-Type': 'text/csv; charset=utf-8',
        'Content-Disposition': 'attachment; filename="quiz-upload-template.csv"',
        'Cache-Control': 'no-store'
      }
    });
  } catch (error) {
    console.error(error);
    return NextResponse.json({ error: 'Unable to download quiz template right now. Please try again.' }, { status: 500 });
  }
}
