import Link from 'next/link';
import { useEffect, useRef } from 'react';
import { Layout, Arrow } from '../../layout/layout';
import { getAllPosts, getPostBySlug } from '../../lib/api';
import markdownToHtml from '../../lib/markdownToHtml';
type Post = { date: string; slug: string; title: string; content: string; excerpt?: string };
export default function Blogpost({
  post,
  next,
  toc,
  minutes,
}: {
  post: Post;
  next: Post;
  toc: string[];
  minutes: number;
}) {
  const progress = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const scroll = () => {
      const len = document.documentElement.scrollHeight - innerHeight;
      if (progress.current)
        progress.current.style.transform =
          'scaleX(' + Math.max(0, Math.min(1, len ? scrollY / len : 1)) + ')';
    };
    scroll();
    window.addEventListener('scroll', scroll, { passive: true });
    if (document.querySelector('pre code'))
      import('highlight.js').then(({ default: hljs }) => {
        document
          .querySelectorAll<HTMLElement>('pre code')
          .forEach((el) => hljs.highlightElement(el));
      });
    return () => window.removeEventListener('scroll', scroll);
  }, []);
  return (
    <Layout title={post.title} desc={post.excerpt}>
      <div className="progress" aria-hidden="true" ref={progress} />
      <article className="prose">
        <Link href="/#writing" prefetch={false}>
          <a className="back">
            <Arrow dir="left" /> 所有文章
          </a>
        </Link>
        <h1>{post.title}</h1>
        <div className="meta">
          Fulgari　·　<time>{post.date}</time>　·　约 {minutes} 分钟
        </div>
        {toc.length >= 3 && (
          <details className="toc">
            <summary>文章目录</summary>
            {toc.map((name, i) => (
              <a href={'#part-' + (i + 1)} key={i}>
                {name}
              </a>
            ))}
          </details>
        )}
        <div className="bodyCopy" dangerouslySetInnerHTML={{ __html: post.content }} />
        <Link href={'/blog/' + next.slug} prefetch={false}>
          <a className="continue">
            <small>接着读</small>
            <b>
              {next.title} <Arrow />
            </b>
          </a>
        </Link>
      </article>
    </Layout>
  );
}
export async function getStaticProps({ params }: { params: { slug: string } }) {
  const post = getPostBySlug(params.slug, ['title', 'date', 'slug', 'content', 'excerpt']);
  const posts = getAllPosts(['title', 'date', 'slug']) as Post[];
  const next = posts[(posts.findIndex((p) => p.slug === post.slug) + 1) % posts.length];
  const raw = await markdownToHtml(post.content || '');
  const minutes = Math.max(1, Math.ceil(raw.replace(/<[^>]*>|\s/g, '').length / 380));
  const toc: string[] = [];
  const content = raw.replace(/<h2>(.*?)<\/h2>/g, (_, heading) => {
    toc.push(heading.replace(/<[^>]*>/g, '').replace(/&amp;/g, '&'));
    return '<h2 id="part-' + toc.length + '">' + heading + '</h2>';
  });
  return { props: { post: { ...post, content }, next, toc, minutes } };
}
export async function getStaticPaths() {
  return {
    paths: getAllPosts(['slug']).map(({ slug }: { slug: string }) => ({ params: { slug } })),
    fallback: false,
  };
}
