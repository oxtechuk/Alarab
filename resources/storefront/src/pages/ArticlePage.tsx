import { Link, useParams } from 'react-router-dom';
import { useI18n } from '@/i18n/I18nProvider';
import { useAsync } from '@/hooks/useAsync';
import { getArticle, getArticles } from '@/services/content';
import { Breadcrumb, ButtonLink, ErrorState, Eyebrow, Img } from '@/components/ui';
import { ArticleSkeleton } from '@/components/ui/Skeleton';
import { formatDate } from '@/lib/format';
import { routes } from '@/routes';
import NotFound from './NotFound';

export default function ArticlePage() {
  const { slug = '' } = useParams();
  const { d, l, fmt, lang } = useI18n();
  const { data: article, loading, error, reload } = useAsync(() => getArticle(slug), [slug]);
  // Demo data has no related list; the API sends one with the article.
  const { data: all } = useAsync(() => (article && !article.related ? getArticles() : Promise.resolve([])), [article]);

  if (loading) return <ArticleSkeleton />;
  if (error) return <ErrorState onRetry={reload} />;
  if (!article) return <NotFound message={d.blog.notFound} />;

  const related = (article.related ?? all ?? []).filter((a) => a.slug !== article.slug).slice(0, 1);

  return (
    <div>
      <section className="container-x pt-10 md:pt-[52px]">
        <Breadcrumb
          items={[
            { label: d.common.home, to: routes.home },
            { label: d.nav.blog, to: routes.blog },
            { label: l(article.category) },
          ]}
        />
        <div className="grid items-center gap-10 pt-8 lg:grid-cols-[minmax(0,1fr)_592px]">
          <div className="flex flex-col gap-4">
            <Eyebrow className="text-brand-dark">{l(article.category)}</Eyebrow>
            <h1 className="text-[28px] leading-[40px] font-bold sm:text-[34px] sm:leading-[46px] md:text-h1 md:leading-[56px]">{l(article.title)}</h1>
            <p className="text-lead text-graphite">{l(article.excerpt)}</p>
            <div className="mt-2 h-px bg-silver" />
            <p className="text-xs text-graphite">
              {formatDate(article.publishedAt, lang)} · {fmt(d.blog.readTime, { n: article.readMinutes })}
            </p>
          </div>
          <Img src={article.image} alt={l(article.title)} loading="eager" className="aspect-[592/390] w-full object-cover" />
        </div>
      </section>

      <article className="mx-auto w-full max-w-[1088px] px-5 pt-14 md:px-10">
        {article.sections.map((s) => (
          <section key={s.number} className="grid gap-6 border-t border-silver py-12 lg:grid-cols-[minmax(0,1fr)_660px] lg:gap-12">
            <div className="flex flex-col gap-2">
              <span className="text-lead font-bold text-brand-dark">{s.number}</span>
              <h2 className="text-[28px] leading-[40px] font-bold md:text-[36px] md:leading-[46px]">{l(s.title)}</h2>
            </div>
            <div className="flex flex-col">
              {s.items?.map((it, i) => (
                <div key={i} className="border-b border-silver py-4 first:pt-0 last:border-0">
                  <h3 className="text-h3 font-bold">{l(it.title)}</h3>
                  <p className="text-lead text-graphite">{l(it.subtitle)}</p>
                </div>
              ))}
              {s.paragraphs?.map((p, i) => (
                <p key={i} className="mb-4 text-lead text-graphite last:mb-0">
                  {l(p)}
                </p>
              ))}
            </div>
          </section>
        ))}
        {article.note && (
          <div className="border-t border-silver py-8">
            <p className="text-sm font-semibold">{l(article.note.title)}</p>
            <p className="text-xs text-graphite">{l(article.note.body)}</p>
          </div>
        )}
      </article>

      <section className="mt-6 bg-neutral">
        <div className="mx-auto flex w-full max-w-[1088px] flex-col gap-6 px-5 py-14 md:flex-row md:items-center md:justify-between md:px-10">
          <div>
            <h2 className="text-[28px] leading-[40px] font-bold md:text-h2 md:leading-h2">{d.blog.nextTitle}</h2>
            <p className="text-lead text-graphite">{d.blog.nextText}</p>
          </div>
          <div className="flex gap-3">
            <ButtonLink to={routes.calculator} variant="outline" className="min-w-[186px] border-ink">
              {d.car.calculator}
            </ButtonLink>
            <ButtonLink to={routes.offers} variant="dark" className="min-w-[194px]">
              {d.blog.exploreFinance}
            </ButtonLink>
          </div>
        </div>
      </section>

      {related.length > 0 && (
        <section className="mx-auto w-full max-w-[1088px] px-5 py-14 md:px-10">
          <div className="flex items-end justify-between border-b border-silver pb-5">
            <h2 className="text-[28px] leading-[40px] font-bold md:text-h2 md:leading-h2">{d.blog.alsoRead}</h2>
            <Link to={routes.blog} className="text-sm font-semibold hover:text-brand-dark">
              {d.blog.allArticles}
            </Link>
          </div>
          {related.map((a) => (
            <Link key={a.id} to={routes.article(a.slug)} className="group grid gap-6 pt-6 md:grid-cols-[340px_minmax(0,1fr)] md:gap-12">
              <Img src={a.image} alt={l(a.title)} className="aspect-[340/176] w-full object-cover" />
              <div className="flex flex-col gap-2">
                <p className="text-xs text-graphite">
                  {formatDate(a.publishedAt, lang)} · {fmt(d.blog.minutes, { n: a.readMinutes })}
                </p>
                <h3 className="text-h3 font-bold group-hover:text-brand-dark">{l(a.title)}</h3>
                <p className="text-lead text-graphite">{l(a.excerpt)}</p>
                <span className="text-base font-semibold text-brand-dark">{d.common.readMore}</span>
              </div>
            </Link>
          ))}
        </section>
      )}
    </div>
  );
}
