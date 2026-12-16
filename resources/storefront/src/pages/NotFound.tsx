import { useI18n } from '@/i18n/I18nProvider';
import { ButtonLink } from '@/components/ui';
import { routes } from '@/routes';

export default function NotFound({ message }: { message?: string }) {
  const { d } = useI18n();
  return (
    <section className="container-x flex flex-col items-center gap-5 py-32 text-center">
      <p className="latin text-[96px] leading-none font-black text-neutral">404</p>
      <h1 className="text-h2 font-bold">{message ?? d.notFound.title}</h1>
      <p className="text-graphite">{d.notFound.text}</p>
      <ButtonLink to={routes.home} size="lg">
        {d.notFound.back}
      </ButtonLink>
    </section>
  );
}
