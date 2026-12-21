import { useTranslation } from 'react-i18next';
import { Link, NavLink } from 'react-router';
import { IconData, Logo } from '@/components/shell/icons';
import { LanguageToggle } from '@/components/shell/LanguageToggle';
import { NAV } from '@/constants/nav';
import { ROUTES } from '@/constants/routes';
import { useFormatters } from '@/hooks/useFormatters';
import { useTraining } from '@/hooks/useTraining';
import { cn } from '@/utils/cn';

const link = ({ isActive }: { isActive: boolean }) =>
  cn(
    'flex h-11 items-center gap-3 rounded px-3 text-[15px]',
    isActive ? 'bg-surface font-semibold text-volt' : 'text-muted hover:text-chalk',
  );

export function Sidebar() {
  const { t } = useTranslation();
  const f = useFormatters();
  const { today, isDemo, sync } = useTraining();
  const status = isDemo ? t('status.demo', { date: f.day(today) }) : sync?.at ? t('status.hevy', { time: f.time(sync.at) }) : t('status.hevyNever');
  return (
    <aside className="sticky top-0 flex h-screen max-w-60 flex-[1_1_220px] flex-col gap-7 border-r border-border bg-bg px-4 py-7">
      <Link to={ROUTES.today} className="flex items-center gap-2.5 px-2">
        <Logo size={32} />
        <span className="font-display text-[26px] font-bold">OVERLOAD</span>
      </Link>
      <nav className="flex flex-col gap-1">
        {NAV.map(({ to, label, Icon }) => (
          <NavLink key={to} to={to} end={to === ROUTES.today} className={link}>
            <Icon size={20} />
            {t(label)}
          </NavLink>
        ))}
      </nav>
      <div className="mt-auto flex flex-col gap-2">
        <NavLink to={ROUTES.data} className={link}>
          <IconData size={20} />
          {t('nav.data')}
        </NavLink>
        <span className={`px-3 font-mono text-[11.5px] ${sync?.error ? 'text-down' : 'text-quiet'}`}>{status}</span>
        <LanguageToggle className="mx-3 mt-2 self-start" />
      </div>
    </aside>
  );
}
