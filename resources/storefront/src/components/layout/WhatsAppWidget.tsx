import { useI18n } from '@/i18n/I18nProvider';
import { useAsync } from '@/hooks/useAsync';
import { getSettings } from '@/services/content';

export default function WhatsAppWidget() {
  const { d } = useI18n();
  const { data: settings } = useAsync(getSettings, []);

  const rawNumber = settings?.whatsapp || settings?.phone || '';
  const whatsappNumber = rawNumber.replace(/\D/g, '').replace(/^0/, '966');

  if (!whatsappNumber) {
    return null;
  }

  const label = d.contact.whatsapp;
  const href = `https://wa.me/${whatsappNumber}`;

  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      aria-label={label}
      title={label}
      className="fixed bottom-4 start-4 z-[999] flex size-14 items-center justify-center rounded-full bg-[#25D366] text-white shadow-[0_8px_24px_rgba(37,211,102,0.4)] transition-transform duration-200 hover:scale-110 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#25D366]"
    >
      <svg viewBox="0 0 32 32" className="size-7 fill-current" aria-hidden="true">
        <path d="M16.04 3C8.84 3 3 8.82 3 16c0 2.29.6 4.53 1.74 6.5L3 29l6.68-1.74A13.02 13.02 0 0 0 16.04 29C23.23 29 29.08 23.18 29.08 16S23.23 3 16.04 3Zm0 23.62c-2.02 0-4-.54-5.73-1.57l-.41-.24-3.96 1.03 1.06-3.86-.27-.4a10.6 10.6 0 0 1-1.63-5.58c0-5.86 4.91-10.63 10.94-10.63 6.02 0 10.93 4.77 10.93 10.63s-4.91 10.62-10.93 10.62Zm6-7.95c-.33-.17-1.95-.96-2.25-1.07-.3-.11-.52-.17-.74.16-.22.33-.85 1.07-1.04 1.29-.19.22-.38.25-.71.08-.33-.17-1.39-.51-2.64-1.63-.98-.87-1.64-1.94-1.83-2.27-.19-.33-.02-.51.15-.67.15-.15.33-.39.5-.58.16-.19.22-.33.33-.55.11-.22.05-.41-.03-.58-.08-.17-.74-1.78-1.01-2.44-.27-.64-.54-.55-.74-.56h-.63c-.22 0-.58.08-.88.41-.3.33-1.15 1.12-1.15 2.74 0 1.61 1.18 3.17 1.34 3.39.17.22 2.32 3.54 5.62 4.96.78.34 1.4.54 1.88.69.79.25 1.51.21 2.08.13.63-.09 1.95-.8 2.22-1.57.28-.77.28-1.43.2-1.57-.09-.13-.31-.22-.64-.38Z" />
      </svg>
    </a>
  );
}
