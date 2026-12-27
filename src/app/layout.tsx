import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "FALSEWAVE — Official Site | Silver Tide",
  description:
    'FALSEWAVE is a heavy rock / post-hardcore project out of Redlands, CA — original lyrics & guitar, built out in suno. New single "Bright Little Earthquake" arrives January 15, 2027, leading into the full-length album "Silver Tide" this spring.',
  icons: {
    icon: "/favicon.ico",
  },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <head>
        <meta property="og:title" content="FALSEWAVE — Official Site | Silver Tide" />
        <meta
          property="og:description"
          content='New single "Bright Little Earthquake" arrives January 15, 2027, leading into the full-length album "Silver Tide" this spring.'
        />
        <meta property="og:image" content="/og.jpg" />
        <meta property="og:image:type" content="image/jpeg" />
        <meta property="og:image:width" content="1200" />
        <meta property="og:image:height" content="630" />
        <meta name="twitter:card" content="summary_large_image" />
        <meta name="twitter:title" content="FALSEWAVE — Official Site | Silver Tide" />
        <meta name="twitter:image" content="/og.jpg" />
      </head>
      <body>{children}</body>
    </html>
  );
}
