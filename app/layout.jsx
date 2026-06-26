import '../src/index.css';
import ToastProvider from '../src/components/providers/ToastProvider';

export const metadata = {
  title: 'Gullak Guru Admin',
  description: 'Admin panel for Gullak Guru',
  icons: {
    icon: '/gullak-guru-icon.png',
    shortcut: '/gullak-guru-icon.png',
    apple: '/gullak-guru-icon.png'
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
