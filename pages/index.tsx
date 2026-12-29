import Link from 'next/link';
import { useRef, useState } from 'react';
import { Layout, Arrow } from '../layout/layout';
import { getAllPosts } from '../lib/api';

type Post = { title: string; slug: string; date: string };
function Frontispiece() {
  const image = useRef<HTMLDivElement>(null);
  return (
    <section
      className="front"
      onPointerMove={(e) => {
        if (e.pointerType !== 'mouse' || matchMedia('(prefers-reduced-motion: reduce)').matches)
          return;
        const r = e.currentTarget.getBoundingClientRect();
        image.current!.style.transform =
          'translate3d(' +
          (e.clientX / r.width - 0.5) * -20 +
          'px,' +
          ((e.clientY - r.top) / r.height - 0.5) * -14 +
          'px,0)';
      }}
      onPointerLeave={() => {
        image.current!.style.transform = '';
      }}
    >
      <div className="fold" ref={image} aria-hidden="true" />
      <div className="shell intro">
        <h1>Fulgari</h1>
        <p>
          我是一名喜欢设计的 Web 开发者。
          <br />
          写些关于编辑器、图形和 AI 的手记。
          <br />
          平时弹吉他、玩滑板，也爱打 PS4。
        </p>
        <div className="social">
          <a href="https://github.com/fulgari">
            GitHub <Arrow dir="out" />
          </a>
          <a href="https://juejin.cn/user/1345457963935086">
            掘金 <Arrow dir="out" />
          </a>
        </div>
      </div>
    </section>
  );
}
export default function Home({ allPosts }: { allPosts: Post[] }) {
  const [expanded, show] = useState(false);
  return (
    <Layout home>
      <Frontispiece />
      <section className="shell block writing" id="writing">
        <div className="sectionTop">
          <h2>
            手记<em>Journal</em>
          </h2>
          <button
            className="more"
            aria-controls="articles"
            aria-expanded={expanded}
            onClick={() => show(!expanded)}
          >
            {expanded ? '收起' : '全部 ' + allPosts.length + ' 篇'}
            <Arrow dir={expanded ? 'up' : 'down'} />
          </button>
        </div>
        <div id="articles">
          {allPosts.map((p, i) => (
            <Link key={p.slug} href={'/blog/' + p.slug} prefetch={false}>
              <a className="postrow" hidden={i >= 5 && !expanded}>
                <time dateTime={p.date}>{p.date.replace(/-/g, '.')}</time>
                <span>{p.title}</span>
                <Arrow dir="out" />
              </a>
            </Link>
          ))}
        </div>
      </section>
      <section className="shell block reveal" id="projects">
        <div className="sectionTop">
          <h2>
            作品<em>Works</em>
          </h2>
        </div>
        <div className="projects">
          <Link href="/home-cfo" prefetch={false}>
            <a className="project">
              <small>01</small>
              <div>
                <h3>
                  Home CFO <Arrow dir="out" />
                </h3>
                <p>每月多存一点，十年后会差多少？我把家庭资产规划做成了一张可以调整的图表。</p>
              </div>
            </a>
          </Link>
          <a className="project" href="/crownfall/">
            <small>02</small>
            <div>
              <h3>
                Crownfall <Arrow dir="out" />
              </h3>
              <p>落冠之城。一次关于 Web 图形的实验，也是一个可以在浏览器里玩的骑士冒险故事。</p>
            </div>
          </a>
        </div>
      </section>
    </Layout>
  );
}
export async function getStaticProps() {
  return { props: { allPosts: getAllPosts(['title', 'date', 'slug']) } };
}
