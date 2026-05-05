import './globals.css';
import { Providers } from './providers';

export const metadata = {
  title: 'Student Connect - Connect, Chat, Build Together',
  description: 'A platform where students randomly connect, chat in real-time, video call, and explore hackathons.',
};

export default function RootLayout({ children }) {
  return (
    <html lang="en" data-theme="dark" suppressHydrationWarning>
      <body suppressHydrationWarning>
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
