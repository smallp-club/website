import { Link } from '@/i18n/navigation';

/** Leiser Hinweis am Ende einer Seite: Was hier gelesen wurde, muss niemand sehen. */
export function Spuren({
  className,
  linkClassName,
}: {
  className?: string;
  linkClassName?: string;
}) {
  return (
    <p className={className}>
      nutzt noch jemand dein handy?{' '}
      <Link href="/privacy/anonym-bleiben#verlauf" className={linkClassName}>
        so löschst du diese seite aus dem verlauf
      </Link>
    </p>
  );
}
