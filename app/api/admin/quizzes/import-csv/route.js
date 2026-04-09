import { NextResponse } from 'next/server';
import { getAdminProfileBySessionToken } from '../../../../../src/server/admin/auth/service';
import { getAccessTokenFromRequest } from '../../../../../src/server/admin/auth/getAccessTokenFromRequest';
import { importQuizzesFromCsvForAdmin } from '../../../../../src/server/admin/quizzes/service';

export const runtime = 'nodejs';

const MAX_SIZE_BYTES = 2 * 1024 * 1024;

const ensureAdminAuth = async (request) => {
  const sessionToken = getAccessTokenFromRequest(request);
  const admin = await getAdminProfileBySessionToken(sessionToken);
  if (!admin.ok || !admin.user?.id) {
    return { ok: false, response: NextResponse.json({ error: admin.error || 'Unauthorized access. Please login again.' }, { status: 401 }) };
  }
  return { ok: true, admin: admin.user };
};

export async function POST(request) {
  try {
    const auth = await ensureAdminAuth(request);
    if (!auth.ok) return auth.response;

    const formData = await request.formData();
    const file = formData.get('file');

    if (!file || typeof file === 'string') {
      return NextResponse.json({ error: 'Please upload a CSV file.' }, { status: 400 });
    }

    const fileName = String(file.name || '').toLowerCase();
    if (!fileName.endsWith('.csv')) {
      return NextResponse.json({ error: 'Only CSV files are allowed.' }, { status: 400 });
    }

    if (file.size > MAX_SIZE_BYTES) {
      return NextResponse.json({ error: 'CSV file size must be 2MB or less.' }, { status: 400 });
    }

    const csvText = await file.text();
    const result = await importQuizzesFromCsvForAdmin({ csvText });

    if (!result.ok) {
      return NextResponse.json(
        {
          error: result.error,
          csvErrors: Array.isArray(result.csvErrors) ? result.csvErrors : []
        },
        { status: result.status || 400 }
      );
    }

    return NextResponse.json(result);
  } catch (error) {
    console.error(error);
    return NextResponse.json({ error: 'Unable to import quizzes right now. Please try again.' }, { status: 500 });
  }
}
