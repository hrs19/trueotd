import { THEMES, useTheme } from '../lib/theme';

export type Route = 'calc' | 'value';

export function Header({ route }: { route: Route }) {
  const { theme, setTheme, mode, toggleMode } = useTheme();
  return (
    <header className="topbar">
      <div className="wrap">
        <div className="brand"><span className="brand-mark" /><span className="brand-name">TrueOTD</span></div>
        <nav className="nav" aria-label="Pages">
          <a href="#" aria-current={route === 'calc' ? 'page' : undefined}>Calculator</a>
          <a href="#/value" aria-current={route === 'value' ? 'page' : undefined}>Value check</a>
        </nav>
        <div className="tools">
          <div className="seg" role="group" aria-label="Visual style">
            {THEMES.map((t) => <button key={t.id} type="button" aria-pressed={theme === t.id} onClick={() => setTheme(t.id)}>{t.label}</button>)}
          </div>
          <button type="button" className="btn" onClick={toggleMode} aria-label="Toggle dark mode">{mode === 'light' ? '☾' : '☀'}</button>
        </div>
      </div>
    </header>
  );
}
