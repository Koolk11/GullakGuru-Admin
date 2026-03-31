import { redirect } from 'next/navigation';

// Question Bank is intentionally disabled for now, but the original implementation is
// preserved below so we can restore it quickly in a future release.
// 'use client';
// import QuestionBankPage from '../../../src/features/question-bank/QuestionBankPage';
// export default function QuestionBankRoutePage() {
//   return <QuestionBankPage />;
// }

export default function QuestionBankRoutePage() {
  redirect('/');
}
