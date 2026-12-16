import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { useI18n } from '@/i18n/I18nProvider';
import { useAsync } from '@/hooks/useAsync';
import { getArticles } from '@/services/content';
import { ArrowLink, Breadcrumb, ErrorState, Img } from '@/components/ui';
import { BlogSkeleton } from '@/components/ui/Skeleton';
import { cn, formatDate } from '@/lib/format';
import { routes } from '@/routes';
import type { Article, ArticleTag } from '@/types';

const TAGS: ('all' | ArticleTag)[] = ['all', 'popular', 'exclusive', 'new', 'limited'];

export function ArticleCard({ article }: { article: Article }) {
  const { d, l } = useI18n();
  return (
    <article className="group flex flex-col gap-3">
      <Link to={routes.article(article.slug)} className="overflow-hidden rounded-[12px]">
        <Img src={article.image} alt={l(article.title)} sizes="(min-width: 1024px) 370px, (min-width: 640px) 50vw, 100vw" className="aspect-[368/208] w-full object-cover transition-transform duration-500 group-hover:scale-[1.03]" />
      </Link>
      <p className="mt-2 text-xs text-graphite">{l(article.category)}</p>
      <h3 className="text-h3 leading-[34px] font-bold">
        <Link to={routes.article(article.slug)} className="hover:text-brand-dark">
          {l(article.title)}
        </Link>
      </h3>
      <ArrowLink to={routes.article(article.slug)} tone="brand" className="mt-auto pt-4">
        {d.common.readMore}
      </ArrowLink>
    </article>
  );
}

export default function Blog() {
  const { d, l, fmt, lang } = useI18n();
  const { data: articles, loading, error, reload } = useAsync(getArticles, []);
  const [tag, setTag] = useState<(typeof TAGS)[number]>('all');
  const [q, setQ] = useState('');

  const filtered = useMemo(() => {
    const term = q.trim().toLowerCase();
    return (articles ?? []).filter(
      (a) =>
        (tag === 'all' || a.tags.includes(tag)) &&
        (!term || `${a.title.ar} ${a.title.en} ${a.excerpt.ar} ${a.excerpt.en}`.toLowerCase().includes(term)),
    );
  }, [articles, tag, q]);
  const featured = filtered.find((a) => a.isFeatured) ?? filtered[0];
  const others = filtered.filter((a) => a !== featured);

  return (
    <div>
      <section className="container-x pt-14 md:pt-[80px]">
        <Breadcrumb items={[{ label: d.blog.breadcrumb }]} />
        <div className="mt-3 flex flex-col gap-3 md:flex-row md:items-end md:justify-between">
          <h1 className="text-[36px] leading-[48px] font-black sm:text-[44px] sm:leading-[56px] md:text-display md:leading-[84px]">{d.blog.title}</h1>
          <p className="text-lead text-graphite md:mb-4 md:me-14">{d.blog.subtitle}</p>
        </div>

        <div className="mt-6 flex flex-col-reverse gap-4 border-t border-silver pt-3 md:flex-row md:items-center md:justify-between">
          <div className="no-scrollbar flex gap-2 overflow-x-auto pb-1">
            {TAGS.map((t) => (
              <button
                key={t}
                onClick={() => setTag(t)}
                className={cn(
                  'h-10 shrink-0 rounded-[8px] px-4 text-sm transition-colors',
                  tag === t ? 'bg-neutral font-semibold text-ink' : 'text-graphite hover:text-ink',
                )}
              >
                {d.enums.articleTag[t]}
              </button>
            ))}
          </div>
          <label className="flex h-[42px] items-center gap-2 rounded-[8px] border border-silver px-4 md:w-[344px]">
            <svg width="17" height="17" viewBox="0 0 24 24" fill="none" aria-hidden>
              <circle cx="11" cy="11" r="7" stroke="currentColor" strokeWidth="2" />
              <path d="M20 20l-3.5-3.5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
            </svg>
            <input value={q} onChange={(e) => setQ(e.target.value)} placeholder={d.blog.search} className="h-full flex-1 bg-transparent text-sm outline-none placeholder:text-graphite" />
          </label>
        </div>
      </section>

      {loading ? (
        <BlogSkeleton />
      ) : error ? (
        <ErrorState onRetry={reload} />
      ) : !featured ? (
        <p className="container-x py-20 text-center text-graphite">{d.common.noResults}</p>
      ) : (
        <>
          <section className="container-x pt-6">
            <Link to={routes.article(featured.slug)} className="group block overflow-hidden rounded-[12px]">
              <Img
                src={featured.image}
                alt={l(featured.title)}
                priority
                sizes="(min-width: 1280px) 1152px, 100vw"
                className="aspect-[1152/520] w-full object-cover transition-transform duration-700 group-hover:scale-[1.02]"
              />
            </Link>
            <div className="grid gap-6 py-8 lg:grid-cols-[minmax(0,1fr)_400px] lg:gap-16">
              <div className="flex flex-col gap-3">
                <p className="flex flex-wrap items-center gap-2 text-xs text-graphite">
                  <span className="text-sm font-semibold text-brand-dark">{d.blog.pick}</span>·<span>{l(featured.category)}</span>·
                  <span>{formatDate(featured.publishedAt, lang)}</span>·<span>{fmt(d.blog.minutes, { n: featured.readMinutes })}</span>
                </p>
                <h2 className="text-[30px] leading-[42px] font-bold md:text-h1 md:leading-[56px]">
                  <Link to={routes.article(featured.slug)} className="hover:text-brand-dark">
                    {l(featured.title)}
                  </Link>
                </h2>
              </div>
              <div className="flex flex-col gap-4 lg:pt-6">
                <p className="text-lead text-graphite">{l(featured.excerpt)}</p>
                <ArrowLink to={routes.article(featured.slug)} tone="brand" className="text-base font-semibold">
                  {d.common.readMore}
                </ArrowLink>
              </div>
            </div>
          </section>

          {others.length > 0 && (
            <section className="container-x flex flex-col gap-6 border-t border-silver pt-6 pb-20">
              <h2 className="text-[28px] leading-[40px] font-bold md:text-h2 md:leading-h2">{d.blog.others}</h2>
              <div className="grid gap-x-6 gap-y-12 sm:grid-cols-2 lg:grid-cols-3">
                {others.map((a) => (
                  <ArticleCard key={a.id} article={a} />
                ))}
              </div>
            </section>
          )}
        </>
      )}
    </div>
  );
}
