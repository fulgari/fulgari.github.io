import { Html, Head, Main, NextScript } from 'next/document';
export default function Document() {
  return (
    <Html lang="zh-CN">
      <Head>
        <link rel="icon" href="/mark.svg" type="image/svg+xml" />
        <meta name="referrer" content="no-referrer" />
        <script
          dangerouslySetInnerHTML={{
            __html:
              "try{document.documentElement.dataset.theme=localStorage.getItem('fulgari-theme')||(matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light')}catch(e){}",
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
