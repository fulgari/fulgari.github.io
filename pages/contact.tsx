import Link from 'next/link';
import { Layout, Arrow } from '../layout/layout';
export default function Contact() {
  return (
    <Layout title="联系我">
      <article className="prose short">
        <Link href="/" prefetch={false}>
          <a className="back">
            <Arrow dir="left" /> 首页
          </a>
        </Link>
        <h1>联系我</h1>
        <p>想讨论文章里的一个细节，或者一起研究个小项目？这两个地方都能找到我。</p>
        <a className="postrow" href="https://github.com/fulgari">
          <span>GitHub · fulgari</span>
          <Arrow dir="out" />
        </a>
        <a className="postrow" href="https://juejin.cn/user/1345457963935086">
          <span>掘金 · Fulgari</span>
          <Arrow dir="out" />
        </a>
      </article>
    </Layout>
  );
}
