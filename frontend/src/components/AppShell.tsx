import { useState, type ReactNode } from 'react';
import { Link, NavLink } from 'react-router-dom';
import { Menu, Monitor, Moon, Sparkles, Sun, X, type LucideIcon } from 'lucide-react';
import AiConfigModal from './AiConfigModal';
import { useTema, type Tema } from '../lib/theme';

function Logo() {
  return (
    <Link to="/" className="flex items-center gap-3 rounded-xl px-2 py-1">
      <img src="/favicon.svg" alt="" className="size-9 rounded-[11px] shadow-[0_4px_14px_-4px_var(--color-brand-500)]" />
      <div className="leading-tight">
        <div className="font-display text-[15px] font-semibold tracking-tight text-slate-900">Grid Creator</div>
        <div className="text-xs text-slate-500">Grade horária escolar</div>
      </div>
    </Link>
  );
}

export function NavSection({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="space-y-0.5">
      <div className="px-3 pb-1.5 text-[11px] font-medium tracking-wider text-slate-400 uppercase">{title}</div>
      {children}
    </div>
  );
}

export function NavItem({ to, icon: Icon, label, end, badge }: { to: string; icon: LucideIcon; label: string; end?: boolean; badge?: ReactNode }) {
  return (
    <NavLink
      to={to}
      end={end}
      className={({ isActive }) =>
        `group relative flex items-center gap-3 rounded-xl px-3 py-2 text-sm font-medium transition-all ${
          isActive
            ? 'bg-surface text-slate-900 shadow-[0_1px_2px_rgb(0_0_0/0.06),0_2px_8px_-2px_rgb(0_0_0/0.06)] ring-1 ring-slate-200/80'
            : 'text-slate-500 hover:bg-slate-200/50 hover:text-slate-900'
        }`
      }
    >
      {({ isActive }) => (
        <>
          <Icon size={17} className={isActive ? 'text-brand-600' : 'text-slate-400 group-hover:text-slate-600'} />
          <span className="flex-1 truncate">{label}</span>
          {badge !== undefined && (
            <span className={`rounded-md px-1.5 py-0.5 font-mono text-[11px] tabular-nums ${isActive ? 'bg-brand-50 text-brand-700' : 'text-slate-400'}`}>{badge}</span>
          )}
        </>
      )}
    </NavLink>
  );
}

const TEMAS: { value: Tema; label: string; icon: LucideIcon }[] = [
  { value: 'claro', label: 'Tema claro', icon: Sun },
  { value: 'escuro', label: 'Tema escuro', icon: Moon },
  { value: 'sistema', label: 'Seguir o sistema', icon: Monitor },
];

function SeletorTema() {
  const [tema, setTema] = useTema();
  return (
    <div role="radiogroup" aria-label="Tema" className="flex rounded-xl bg-slate-200/50 p-1 ring-1 ring-inset ring-slate-200/60">
      {TEMAS.map(({ value, label, icon: Icon }) => (
        <button
          key={value}
          role="radio"
          aria-checked={tema === value}
          title={label}
          aria-label={label}
          onClick={() => setTema(value)}
          className={`flex h-7 flex-1 items-center justify-center rounded-lg transition-all ${
            tema === value ? 'bg-surface text-slate-900 shadow-[0_1px_2px_rgb(0_0_0/0.1)]' : 'text-slate-400 hover:text-slate-700'
          }`}
        >
          <Icon size={15} />
        </button>
      ))}
    </div>
  );
}

/** Estrutura das telas: menu lateral (gaveta no celular) + conteúdo. */
export default function AppShell({ sidebar, children }: { sidebar: ReactNode; children: ReactNode }) {
  const [menuAberto, setMenuAberto] = useState(false);
  const [configAberta, setConfigAberta] = useState(false);

  const conteudoMenu = (
    <div className="flex h-full flex-col gap-7 border-r border-slate-200/70 bg-slate-100/60 p-4 backdrop-blur-xl">
      <div className="pt-1"><Logo /></div>
      {/* Fecha a gaveta ao navegar (no celular) */}
      <nav className="-mx-1 flex flex-1 flex-col gap-6 overflow-y-auto px-1" onClick={e => (e.target as HTMLElement).closest('a') && setMenuAberto(false)}>
        {sidebar}
      </nav>
      <div className="space-y-2">
        <button
          onClick={() => { setConfigAberta(true); setMenuAberto(false); }}
          className="group flex w-full items-center gap-3 rounded-xl bg-surface px-3 py-2.5 text-sm font-medium text-slate-700 shadow-[0_1px_2px_rgb(0_0_0/0.05)] ring-1 ring-slate-200/80 transition-all hover:ring-fuchsia-300"
        >
          <span className="flex size-6 items-center justify-center rounded-md bg-linear-to-br from-violet-500 to-fuchsia-500 text-white">
            <Sparkles size={13} />
          </span>
          Configurações de IA
        </button>
        <SeletorTema />
      </div>
    </div>
  );

  return (
    <div className="min-h-screen lg:flex">
      {/* Menu fixo (desktop) */}
      <aside className="sticky top-0 hidden h-screen w-68 shrink-0 lg:block">{conteudoMenu}</aside>

      {/* Barra superior + gaveta (celular/tablet) */}
      <header className="sticky top-0 z-30 flex items-center justify-between border-b border-slate-200/70 bg-surface/80 px-4 py-2.5 backdrop-blur-xl lg:hidden">
        <Logo />
        <button onClick={() => setMenuAberto(true)} className="rounded-lg p-2 text-slate-500 hover:bg-slate-100" aria-label="Abrir menu">
          <Menu size={22} />
        </button>
      </header>
      {menuAberto && (
        <div className="fixed inset-0 z-40 lg:hidden">
          <div className="absolute inset-0 bg-slate-950/40 backdrop-blur-sm animate-fade-in" onClick={() => setMenuAberto(false)} />
          <div className="relative h-full w-72 max-w-[85vw] bg-canvas animate-slide-in">
            {conteudoMenu}
            <button onClick={() => setMenuAberto(false)} className="absolute top-5 right-3 rounded-lg p-2 text-slate-400 hover:bg-slate-200/60" aria-label="Fechar menu">
              <X size={20} />
            </button>
          </div>
        </div>
      )}

      <main className="min-w-0 flex-1 px-4 py-8 sm:px-8 lg:px-12 lg:py-12">
        <div className="mx-auto max-w-6xl animate-fade-in">{children}</div>
      </main>

      {configAberta && <AiConfigModal onClose={() => setConfigAberta(false)} />}
    </div>
  );
}
