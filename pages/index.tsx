import Link from 'next/link';
import { useState } from 'react';
import { Layout, Arrow } from '../layout/layout';
import { getAllPosts } from '../lib/api';
import { Knot } from '../components/Knot';

type Post = { title: string; slug: string; date: string };
export default function Home({ allPosts }: { allPosts: Post[] }) {
  const [expanded, show] = useState(false);
  return (
    <Layout>
      <section className="hero">
        <div className="intro">
          <h1>
            嗨，我是{' '}
            <span>
              Fulgari
              <svg
                aria-hidden="true"
                viewBox="0 0 200 21"
                fill="none"
                stroke="currentColor"
                strokeLinecap="round"
                strokeWidth="4"
              >
                <path pathLength="1" d="M4 16Q72 -1 194 6Q151 6 119 15" />
              </svg>
            </span>
          </h1>
          <p>
            我是一名 Web 开发者，喜欢设计。以前常写
            <Link href="/blog/yjs" prefetch={false}>
              <a>协同编辑</a>
            </Link>
            和
            <Link href="/blog/rust-wasm-for-web" prefetch={false}>
              <a>浏览器技术</a>
            </Link>
            ，最近在折腾 AI 助手。
          </p>
          <p>平时弹吉他、玩滑板，也爱打 PS4。</p>
          <div className="social">
            <a href="https://github.com/fulgari">
              GitHub <Arrow dir="out" />
            </a>
            <a href="https://juejin.cn/user/1345457963935086">
              掘金 <Arrow dir="out" />
            </a>
          </div>
        </div>
        <Knot />
      </section>
      <section className="block writing" id="writing">
        <div className="sectionTop">
          <h2>{expanded ? '全部文章' : '最近在写'}</h2>
          <button
            className="more"
            aria-controls="articles"
            aria-expanded={expanded}
            onClick={() => show(!expanded)}
          >
            {expanded ? '收起' : '全部 ' + allPosts.length + ' 篇'}{' '}
            <Arrow dir={expanded ? 'up' : 'down'} />
          </button>
        </div>
        <div id="articles">
          {allPosts.map((p, index) => (
            <a
              key={p.slug}
              className="postrow"
              hidden={index >= 5 && !expanded}
              href={'/blog/' + p.slug}
            >
              <span>{p.title}</span>
              <time dateTime={p.date}>{p.date.replace(/-/g, '.')}</time>
              <Arrow dir="out" />
            </a>
          ))}
        </div>
      </section>
      <section className="block reveal" id="projects">
        <h2>业余小项目</h2>
        <div className="projects">
          <Link href="/home-cfo" prefetch={false}>
            <a className="project">
              <span className="mini cfo-icon">
                <svg
                  width="42"
                  height="42"
                  viewBox="0 0 40 40"
                  fill="none"
                  stroke="white"
                  strokeWidth="3.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <path d="M4 22 20 7l16 15M10 27l7-7 5 5 8-8M10 34h20" />
                </svg>
              </span>
              <div>
                <h3>
                  Home CFO <Arrow dir="out" />
                </h3>
                <p>每月多存一点，十年后会差多少？我把家庭资产规划做成了一张能调的图表。</p>
              </div>
            </a>
          </Link>
          <a className="project" href="/crownfall/">
            <span className="mini game-icon" />
            <div>
              <h3>
                落冠之城 <Arrow dir="out" />
              </h3>
              <p>把对游戏和 Web 图形的兴趣放到一起。打开浏览器，带着剑走进一座沉默的王城。</p>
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
