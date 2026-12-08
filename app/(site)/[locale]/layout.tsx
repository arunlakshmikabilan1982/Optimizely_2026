import '@/app/globals.css'
import { Footer } from '@/components/layout/footer'
import { Header } from '@/components/layout/header'
import { LOCALES } from '@/lib/optimizely/utils/language'
import { Geist, Geist_Mono } from 'next/font/google'
import Script from "next/script"

const geistSans = Geist({
  variable: '--font-geist-sans',
  subsets: ['latin'],
})

const geistMono = Geist_Mono({
  variable: '--font-geist-mono',
  subsets: ['latin'],
})

export function generateStaticParams() {
  try {
    return LOCALES.map((locale) => ({ locale }))
  } catch (e) {
    console.error(e)
    return []
  }
}

export default async function RootLayout({
  children,
  params,
}: Readonly<{
  children: React.ReactNode
  params: Promise<{ locale: string }>
}>) {
  const { locale } = await params
  return (
    <html lang={locale}>

      <body
        className={`${geistSans.variable} ${geistMono.variable} antialiased`}
      >
        <Script
          src="https://cdn.optimizely.com/js/6545243844116480.js"
          strategy="beforeInteractive"
        />
        <Header locale={locale} />
        <main className="w-full min-h-screen bg-black">{children}</main>
        <Footer locale={locale} />

        <script
          dangerouslySetInnerHTML={{
            __html: `
      var zaius = window['zaius'] || (window['zaius'] = []);

      zaius.methods = [
        'initialize',
        'onload',
        'customer',
        'entity',
        'event',
        'subscribe',
        'unsubscribe',
        'consent',
        'identify',
        'anonymize',
        'dispatch'
      ];

      zaius.factory = function(method) {
        return function() {
          var args = Array.prototype.slice.call(arguments);
          args.unshift(method);
          zaius.push(args);
          return zaius;
        };
      };

      (function() {
        for (var i = 0; i < zaius.methods.length; i++) {
          var method = zaius.methods[i];
          zaius[method] = zaius.factory(method);
        }

        var script = document.createElement('script');
        script.type = 'text/javascript';
        script.async = true;

        script.src =
          'https://tag.odp.optimizely.com/v2/VHC4N0sbUqoXP8uSEMwaNQ/zaius.js';

        var firstScript = document.getElementsByTagName('script')[0];

        firstScript.parentNode.insertBefore(script, firstScript);
      })();

      zaius.event('pageview');
    `
          }}
        />

      </body>
    </html>
  )
}
