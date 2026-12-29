import Link from 'next/link';
import { Layout, Arrow } from '../layout/layout';
export default function About() {
  return (
    <Layout title="关于我">
      <article className="prose short">
        <Link href="/" prefetch={false}>
          <a className="back">
            <Arrow dir="left" /> 首页
          </a>
        </Link>
        <h1>关于我</h1>
        <p>
          嗨，我是 Fulgari，一名来自中国的 Web 开发者。这个站点从 2021
          年就有了文章，最早的一篇写的是{' '}
          <Link href="/blog/node-js-modules" prefetch={false}>
            <a>Node.js 怎么加载模块</a>
          </Link>
          。
        </p>
        <p>
          有段时间我很喜欢拆解编辑器。两个人同时在一段文字里插入内容，光标应该往哪儿走？一个看似细小的问题，足够让我一路读到{' '}
          <Link href="/blog/yjs" prefetch={false}>
            <a>Yjs 的设计</a>
          </Link>
          。
        </p>
        <p>
          现在我也在试着把 AI 放进日常工具。做{' '}
          <Link href="/home-cfo" prefetch={false}>
            <a>Home CFO</a>
          </Link>{' '}
          时，我最在意的是，一家人能不能看懂同一笔钱在不同假设下会发生什么。
        </p>
        <p>
          平时喜欢吉他、滑板和 PS4。对游戏和网页图形都感兴趣的朋友，也可以去
          <a href="/crownfall/">落冠之城</a>走走。
        </p>
        <p>
          <Link href="/contact" prefetch={false}>
            <a>和我聊聊 →</a>
          </Link>
        </p>
      </article>
    </Layout>
  );
}
