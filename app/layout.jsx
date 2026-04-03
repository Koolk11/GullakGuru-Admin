import '../src/index.css';
import ToastProvider from '../src/components/providers/ToastProvider';

export const metadata = {
  title: 'Gullak Guru Admin',
  description: 'Admin panel for Gullak Guru',
  icons: {
    icon: '/favicon.svg',
    shortcut: '/favicon.svg',
    apple: '/favicon.svg'
  }
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body>
        {children}
        <ToastProvider />
      </body>
    </html>
  );
}
