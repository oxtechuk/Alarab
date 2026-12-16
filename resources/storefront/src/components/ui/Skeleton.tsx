import type { ReactNode } from 'react';
import { useI18n } from '@/i18n/I18nProvider';
import { cn } from '@/lib/format';

/**
 * Loading placeholders. Each one keeps the size of the real block it replaces,
 * so the page does not jump when the data arrives.
 */

export function Skeleton({ className }: { className?: string }) {
  return <span aria-hidden className={cn('block animate-pulse rounded-[6px] bg-neutral', className)} />;
}

/** Wrapper announcing the loading state once to screen readers */
function Busy({ children, className }: { children: ReactNode; className?: string }) {
  const { d } = useI18n();
  return (
    <div role="status" aria-busy="true" className={className}>
      <span className="sr-only">{d.common.loading}</span>
      {children}
    </div>
  );
}

/* ---------------- Cars ---------------- */
function CarCardShape() {
  return (
    <div className="flex flex-col overflow-hidden rounded-[10px] border border-silver bg-white">
      <Skeleton className="h-[204px] rounded-none" />
      <div className="flex flex-col gap-3 px-[18px] pt-4 pb-[13px]">
        <div className="flex justify-between">
          <Skeleton className="h-3 w-16" />
          <Skeleton className="h-3 w-24" />
        </div>
        <Skeleton className="h-6 w-2/3" />
        <Skeleton className="h-3 w-3/4" />
        <div className="my-1 h-px bg-neutral" />
        <div className="flex justify-between">
          <Skeleton className="h-9 w-24" />
          <Skeleton className="h-9 w-24" />
        </div>
        <div className="flex justify-between pt-2">
          <Skeleton className="h-4 w-28" />
          <Skeleton className="h-4 w-16" />
        </div>
      </div>
    </div>
  );
}

export function CarGridSkeleton({ count = 6, className }: { count?: number; className?: string }) {
  return (
    <Busy className={cn('grid gap-6 sm:grid-cols-2 lg:grid-cols-3', className)}>
      {Array.from({ length: count }, (_, i) => (
        <CarCardShape key={i} />
      ))}
    </Busy>
  );
}

export function CarDetailsSkeleton() {
  return (
    <Busy>
      <section className="bg-neutral/60 pb-8">
        <div className="container-x flex flex-col gap-6 pt-6">
          <div className="flex flex-col gap-3">
            <Skeleton className="h-5 w-40 bg-silver/50" />
            <Skeleton className="h-14 w-2/3 max-w-[520px] bg-silver/50" />
          </div>
          <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_186px] lg:gap-8">
            <Skeleton className="aspect-[920/507] rounded-[8px] bg-silver/50" />
            <div className="grid grid-cols-4 gap-2.5 lg:grid-cols-1 lg:content-start">
              {Array.from({ length: 4 }, (_, i) => (
                <Skeleton key={i} className="aspect-[200/120] bg-silver/50" />
              ))}
            </div>
          </div>
        </div>
      </section>
      <section className="container-x flex flex-col gap-6 border-b border-silver py-6 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex gap-8">
          <Skeleton className="h-16 w-48" />
          <Skeleton className="h-16 w-36" />
        </div>
        <div className="flex gap-3">
          <Skeleton className="h-11 w-[172px]" />
          <Skeleton className="h-11 w-[158px]" />
        </div>
      </section>
      <section className="container-x grid gap-x-12 pt-14 md:grid-cols-2">
        {Array.from({ length: 2 }, (_, col) => (
          <div key={col} className="flex flex-col gap-4">
            {Array.from({ length: 4 }, (_, i) => (
              <Skeleton key={i} className="h-6" />
            ))}
          </div>
        ))}
      </section>
    </Busy>
  );
}

/** Rows of the home page "by budget" table */
export function TableRowsSkeleton({ rows = 3 }: { rows?: number }) {
  return (
    <Busy className="flex flex-col">
      {Array.from({ length: rows }, (_, i) => (
        <div key={i} className="flex items-center gap-4 border-b border-neutral px-4 py-3">
          <Skeleton className="h-[58px] w-28" />
          <Skeleton className="h-5 flex-1" />
          <Skeleton className="h-5 w-32" />
          <Skeleton className="h-5 w-32" />
        </div>
      ))}
    </Busy>
  );
}

/* ---------------- Home ---------------- */
export function HeroSkeleton() {
  return (
    <Busy className="relative h-[460px] overflow-hidden bg-ink md:h-[584px]">
      <div className="container-x flex h-full items-end pb-8 md:pb-[33px]">
        <div className="flex w-full max-w-[460px] flex-col gap-3">
          <span className="block h-12 w-4/5 animate-pulse rounded-[6px] bg-white/10" />
          <span className="block h-6 w-3/5 animate-pulse rounded-[6px] bg-white/10" />
        </div>
      </div>
    </Busy>
  );
}

export function BrandsSkeleton() {
  return (
    <Busy className="grid grid-cols-3 gap-3 md:grid-cols-6">
      {Array.from({ length: 6 }, (_, i) => (
        <Skeleton key={i} className="h-[101px] rounded-[8px]" />
      ))}
    </Busy>
  );
}

/* ---------------- Offers / blog ---------------- */
export function FeaturedOfferSkeleton() {
  return (
    <Busy className="grid gap-8 lg:grid-cols-[minmax(0,824px)_360px] lg:justify-between">
      <Skeleton className="aspect-[824/519] rounded-[4px]" />
      <div className="flex flex-col gap-4">
        <Skeleton className="h-4 w-32" />
        <Skeleton className="h-12 w-full" />
        <Skeleton className="h-6 w-3/4" />
        <Skeleton className="my-6 h-20 w-full" />
        <Skeleton className="h-[52px] w-[214px]" />
      </div>
    </Busy>
  );
}

export function ArticleGridSkeleton({ count = 3 }: { count?: number }) {
  return (
    <Busy className="grid gap-x-6 gap-y-12 sm:grid-cols-2 lg:grid-cols-3">
      {Array.from({ length: count }, (_, i) => (
        <div key={i} className="flex flex-col gap-3">
          <Skeleton className="aspect-[368/208] rounded-[12px]" />
          <Skeleton className="mt-2 h-3 w-20" />
          <Skeleton className="h-7 w-full" />
          <Skeleton className="h-7 w-2/3" />
        </div>
      ))}
    </Busy>
  );
}

export function BlogSkeleton() {
  return (
    <Busy className="container-x flex flex-col gap-8 pt-6 pb-20">
      <Skeleton className="aspect-[1152/520] rounded-[12px]" />
      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_400px] lg:gap-16">
        <div className="flex flex-col gap-3">
          <Skeleton className="h-4 w-64" />
          <Skeleton className="h-12 w-full" />
        </div>
        <Skeleton className="h-20" />
      </div>
      <ArticleGridSkeleton />
    </Busy>
  );
}

export function ArticleSkeleton() {
  return (
    <Busy>
      <section className="container-x pt-10 md:pt-[52px]">
        <Skeleton className="h-3 w-48" />
        <div className="grid items-center gap-10 pt-8 lg:grid-cols-[minmax(0,1fr)_592px]">
          <div className="flex flex-col gap-4">
            <Skeleton className="h-3 w-24" />
            <Skeleton className="h-12 w-full" />
            <Skeleton className="h-12 w-3/4" />
            <Skeleton className="h-6 w-full" />
          </div>
          <Skeleton className="aspect-[592/390]" />
        </div>
      </section>
      <div className="mx-auto flex w-full max-w-[1088px] flex-col gap-4 px-5 pt-14 md:px-10">
        {Array.from({ length: 6 }, (_, i) => (
          <Skeleton key={i} className={cn('h-5', i % 3 === 2 ? 'w-2/3' : 'w-full')} />
        ))}
      </div>
    </Busy>
  );
}

/* ---------------- Steps (calculator / custom request) ---------------- */
export function StepsSkeleton() {
  return (
    <Busy className="container-x grid gap-10 py-10 lg:grid-cols-[minmax(0,1fr)_360px]">
      <div className="flex flex-col gap-5">
        <Skeleton className="h-9 w-2/3" />
        <Skeleton className="h-5 w-1/2" />
        <Skeleton className="mt-4 h-14" />
        <div className="grid gap-5 sm:grid-cols-2">
          <Skeleton className="h-14" />
          <Skeleton className="h-14" />
        </div>
        <Skeleton className="h-[52px]" />
      </div>
      <Skeleton className="h-72 rounded-[8px]" />
    </Busy>
  );
}

/* ---------------- Text lists (FAQ, contact details, footer) ---------------- */
export function LinesSkeleton({ lines = 4, className }: { lines?: number; className?: string }) {
  return (
    <Busy className={cn('flex flex-col gap-3', className)}>
      {Array.from({ length: lines }, (_, i) => (
        <Skeleton key={i} className={cn('h-5', i % 2 ? 'w-3/4' : 'w-full')} />
      ))}
    </Busy>
  );
}

/** Route-level fallback (lazy page chunk loading) */
export function PageSkeleton() {
  return (
    <Busy className="container-x flex min-h-[70vh] flex-col gap-6 pt-10 md:pt-[52px]">
      <Skeleton className="h-3 w-40" />
      <Skeleton className="h-16 w-2/3 max-w-[560px]" />
      <Skeleton className="h-6 w-1/2 max-w-[400px]" />
      <CarGridSkeleton count={3} className="pt-6" />
    </Busy>
  );
}
