import { useEffect, useRef, useState } from 'react';
import { Link, Outlet, useLocation } from 'react-router';
import { useGetListsQuery } from '../api/api.ts';
import { HistoryControls } from '../features/history/HistoryControls.tsx';
import { Notification } from '../features/notifications/Notification.tsx';
import { QueryStatus } from '../components/QueryStatus.tsx';
import { Sidebar } from '../components/Sidebar.tsx';
import { useTheme } from '../theme/context.ts';
import styles from './Layout.module.css';

export function Layout() {
  const menuButtonRef = useRef<HTMLButtonElement>(null);
  const mainRef = useRef<HTMLElement>(null);
  const [menuOpen, setMenuOpen] = useState(false);
  const { theme, toggleTheme } = useTheme();
  const { pathname, state } = useLocation();
  const routeState: unknown = state;
  const focusId = typeof routeState === 'object' && routeState !== null &&
    'focusId' in routeState && typeof routeState.focusId === 'string' ? routeState.focusId : '';
  const listsQuery = useGetListsQuery();
  useEffect(() => {
    const focusPage = () => {
      const target =
        (focusId && document.getElementById(focusId)) ||
        document.querySelector<HTMLElement>('[data-page-title]');
      if (!target) return;
      target.focus();
      document.title = `${document.querySelector('[data-page-title]')?.textContent || 'Список дел'} — менеджер задач`;
      observer.disconnect();
    };
    const observer = new MutationObserver(focusPage);
    if (mainRef.current) observer.observe(mainRef.current, { childList: true, subtree: true });
    const frame = requestAnimationFrame(focusPage);
    return () => {
      observer.disconnect();
      cancelAnimationFrame(frame);
    };
  }, [pathname, focusId]);
  return (
    <div
      className={styles.appShell}
      onKeyDown={(event) => {
        if (menuOpen && event.key === 'Escape') {
          setMenuOpen(false);
          menuButtonRef.current?.focus();
        }
      }}
    >
      <a className={styles.skipLink} href="#main">
        К содержимому
      </a>
      <header className={styles.topbar}>
        <Link className={styles.brand} to="/">
          <span className={styles.brandMark} aria-hidden="true">
            ✓
          </span>
          <span>
            Список дел<span className={styles.brandCaption}>МЕНЕДЖЕР ЗАДАЧ</span>
          </span>
        </Link>
        <div className={styles.topbarActions}>
          <button
            ref={menuButtonRef}
            className={styles.menuToggle}
            aria-controls="sidebar"
            aria-expanded={menuOpen}
            onClick={() => setMenuOpen((open) => !open)}
          >
            {menuOpen ? 'Закрыть меню' : 'Списки'}
          </button>
          <button
            className={styles.themeToggle}
            onClick={toggleTheme}
            aria-label={theme === 'dark' ? 'Включить светлую тему' : 'Включить тёмную тему'}
          >
            <span aria-hidden="true">{theme === 'dark' ? '☀' : '◐'}</span>
            <span>{theme === 'dark' ? 'Светлая' : 'Тёмная'}</span>
          </button>
        </div>
      </header>
      <div className={styles.appBody}>
        <aside
          id="sidebar"
          className={menuOpen ? `${styles.sidebar} ${styles.isOpen}` : styles.sidebar}
          onKeyDown={(e) => {
            if (e.key === 'Escape') {
              setMenuOpen(false);
              menuButtonRef.current?.focus();
            }
          }}
        >
          <Sidebar onNavigate={() => setMenuOpen(false)} />
        </aside>
        <main id="main" className={styles.main} ref={mainRef}>
          <HistoryControls />
          <Notification />
          <QueryStatus query={listsQuery} label="списки" />
          {!listsQuery.isError && listsQuery.currentData && <Outlet />}
        </main>
      </div>
      <footer className={styles.footer}>
        <span>Меньше шума. Больше сделанного.</span>
        <span>REACT / ЛАБОРАТОРНАЯ №05</span>
      </footer>
    </div>
  );
}
