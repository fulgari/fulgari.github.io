import Link from 'next/link';
import Head from 'next/head';
import { ReactNode, useEffect } from 'react';
export function Arrow({ dir = 'right' }: { dir?: string }) {
  return (
    <svg
      aria-hidden="true"
      className={'arrow ' + dir}
      width="20"
      height="20"
      fill="none"
      viewBox="0 0 24 24"
      strokeWidth="1.7"
      stroke="currentColor"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M4 12h16m-7-7 7 7-7 7" />
    </svg>
  );
}
export function Layout({
  children,
  title,
  desc = 'Fulgari 的个人网站，收集 Web 开发、AI 产品和交互设计的作品与笔记。',
}: {
  children: ReactNode;
  title?: string;
  desc?: string;
}) {
  useEffect(() => {
    const io = new IntersectionObserver(
      (entries) =>
        entries.forEach((e) => {
          if (e.isIntersecting) {
            e.target.classList.add('seen');
            io.unobserve(e.target);
          }
        }),
      { rootMargin: '0px 0px 45px' },
    );
    document.querySelectorAll('.reveal').forEach((el) => io.observe(el));
    return () => io.disconnect();
  }, []);
  function theme() {
    const root = document.documentElement;
    root.dataset.theme = root.dataset.theme === 'dark' ? 'light' : 'dark';
    try {
      localStorage.setItem('fulgari-theme', root.dataset.theme);
    } catch {}
  }
  return (
    <>
      <Head>
        <title>{title ? title + ' · Fulgari' : 'Fulgari · 作品与笔记'}</title>
        <meta name="description" content={desc} />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
      </Head>
      <a className="skip" href="#main">
        跳至内容
      </a>
      <header className="top">
        <div className="shell nav">
          <Link href="/" prefetch={false}>
            <a className="brand">
              <span>Fulgari</span>
            </a>
          </Link>
          <nav aria-label="站点导航">
            <Link href="/#writing" prefetch={false}>
              <a>文章</a>
            </Link>
            <Link href="/#projects" prefetch={false}>
              <a>小项目</a>
            </Link>
            <Link href="/about" prefetch={false}>
              <a>关于我</a>
            </Link>
          </nav>
          <div className="tools">
            <a href="https://github.com/fulgari" className="github" aria-label="GitHub 主页">
              <svg width="21" height="21" viewBox="0 0 24 24" fill="currentColor">
                <path d="M12 .6A11.6 11.6 0 0 0 8.33 23.2c.58.1.79-.25.79-.56v-2.02c-3.24.7-3.92-1.38-3.92-1.38-.53-1.35-1.29-1.7-1.29-1.7-1.06-.72.08-.71.08-.71 1.17.08 1.78 1.2 1.78 1.2 1.04 1.78 2.72 1.27 3.39.97.1-.75.4-1.27.74-1.56-2.58-.29-5.3-1.29-5.3-5.76 0-1.27.46-2.31 1.2-3.13-.12-.29-.51-1.48.12-3.09 0 0 .98-.31 3.2 1.2a11.1 11.1 0 0 1 5.84 0c2.22-1.51 3.2-1.2 3.2-1.2.63 1.61.24 2.8.12 3.09.75.82 1.2 1.86 1.2 3.13 0 4.48-2.73 5.46-5.32 5.75.43.36.79 1.08.79 2.17v3.04c0 .31.21.67.8.56A11.6 11.6 0 0 0 12 .6Z" />
              </svg>
            </a>
            <button aria-label="切换明暗主题" className="theme" onClick={theme}>
              <svg
                width="21"
                height="21"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.65"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <path className="moon" d="M20.8 14A9 9 0 0 1 10 3.2 9 9 0 1 0 20.8 14Z" />
                <g className="sun">
                  <circle cx="12" cy="12" r="4.2" />
                  <path d="M12 1v2M12 21v2M1 12h2M21 12h2M4 4l1.5 1.5M18.5 18.5 20 20M4 20l1.5-1.5M18.5 5.5 20 4" />
                </g>
              </svg>
            </button>
          </div>
        </div>
      </header>
      <main id="main" className="shell">
        {children}
      </main>
      <footer className="shell">
        <span>© {new Date().getFullYear()} Fulgari</span>
        <Link href="/contact" prefetch={false}>
          <a>联系我</a>
        </Link>
        <a href="#main">
          回到顶部 <Arrow dir="up" />
        </a>
      </footer>
    </>
  );
}
