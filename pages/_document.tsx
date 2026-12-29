import { Html, Head, Main, NextScript } from 'next/document';
export default function Document() {
  return (
    <Html lang="zh-CN">
      <Head>
        <link
          rel="preload"
          href="/fonts/cormorant-garamond-latin-400-normal.woff2"
          as="font"
          type="font/woff2"
          crossOrigin="anonymous"
        />
        <link rel="icon" href="/mark.svg?v=2" type="image/svg+xml" />
        <meta name="referrer" content="no-referrer" />
        <script
          dangerouslySetInnerHTML={{
            __html:
              "try{document.documentElement.dataset.theme=localStorage.getItem('fulgari-theme')||'dark'}catch(e){}",
          }}
        />
      </Head>
      <body>
        <Main />
        <NextScript />
      </body>
    </Html>
  );
}
