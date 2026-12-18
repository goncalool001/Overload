import { useTranslation } from 'react-i18next';
import { NavLink } from 'react-router';
import { NAV } from '@/constants/nav';
import { ROUTES } from '@/constants/routes';
import { cn } from '@/utils/cn';

export function BottomNav() {
  const { t } = useTranslation();
  return (
    <nav className="fixed inset-x-0 bottom-0 z-10 grid h-19 grid-cols-5 border-t border-border bg-surface pb-[env(safe-area-inset-bottom)] text-[11.5px]">
      {NAV.map(({ to, label, Icon }) => (
        <NavLink
          key={to}
          to={to}
          end={to === ROUTES.today}
          className={({ isActive }) => cn('flex flex-col items-center justify-center gap-1', isActive ? 'text-volt' : 'text-muted')}
        >
          <Icon />
          {t(label)}
        </NavLink>
      ))}
    </nav>
  );
}
