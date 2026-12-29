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
      strokeWidth="1.3"
      stroke="currentColor"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M4 12h16m-7-7 7 7-7 7" />
    </svg>
  );
}
export function Layout({
  home = false,
  children,
  title,
  desc = 'Fulgari 的个人网站，收集 Web 开发、AI 产品和交互设计的作品与笔记。',
}: {
  home?: boolean;
  children: ReactNode;
  title?: string;
  desc?: string;
}) {
  useEffect(() => {
    const bar = document.querySelector('.top')!;
    function onScroll() {
      bar.classList.toggle('scrolled', window.scrollY > 32);
    }
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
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
    return () => {
      io.disconnect();
      window.removeEventListener('scroll', onScroll);
    };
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
        <title>{title ? title + ' · Fulgari' : 'Fulgari · 手记与作品'}</title>
        {home && <link rel="preload" href="/graphite.webp" as="image" />}
        <meta name="description" content={desc} />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
      </Head>
      <a className="skip" href="#main">
        跳至内容
      </a>
      <header className={home ? 'top coverNav' : 'top'}>
        <div className="shell nav">
          <Link href="/" prefetch={false}>
            <a className="brand">
              <span>Fulgari</span>
            </a>
          </Link>
          <nav aria-label="站点导航">
            <Link href="/#writing" prefetch={false}>
              <a>手记</a>
            </Link>
            <Link href="/#projects" prefetch={false}>
              <a>作品</a>
            </Link>
            <Link href="/about" prefetch={false}>
              <a>关于我</a>
            </Link>
          </nav>
          <div className="tools">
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
      <main id="main" className={home ? 'home' : 'shell'}>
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
