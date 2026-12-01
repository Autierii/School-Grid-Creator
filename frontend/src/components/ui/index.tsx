import { useEffect, useId, useRef, type ButtonHTMLAttributes, type HTMLAttributes, type InputHTMLAttributes, type ReactNode, type SelectHTMLAttributes } from 'react';
import { createPortal } from 'react-dom';
import { AlertTriangle, CheckCircle2, Info, Loader2, Search, X, XCircle, type LucideIcon } from 'lucide-react';

const cx = (...classes: (string | false | null | undefined)[]) => classes.filter(Boolean).join(' ');

/* ------------------------------------------------------------------ Botões */

// Brilho interno no topo dos botões cheios: dá o acabamento "em relevo".
const RELEVO = 'shadow-[inset_0_1px_0_rgb(255_255_255/0.22),0_1px_2px_rgb(0_0_0/0.12)]';

const VARIANTES = {
  primary: `bg-linear-to-b from-brand-500 to-brand-600 text-white ${RELEVO} hover:from-brand-500 hover:to-brand-500 hover:shadow-[inset_0_1px_0_rgb(255_255_255/0.22),0_6px_20px_-6px_var(--color-brand-500)]`,
  secondary: 'bg-surface text-slate-700 ring-1 ring-inset ring-slate-200 shadow-xs hover:bg-slate-50 hover:text-slate-900',
  ghost: 'text-slate-600 hover:bg-slate-100 hover:text-slate-900',
  danger: `bg-linear-to-b from-red-500 to-red-600 text-white ${RELEVO} hover:to-red-500`,
  success: `bg-linear-to-b from-emerald-500 to-emerald-600 text-white ${RELEVO} hover:to-emerald-500`,
  magic: `bg-linear-to-r from-violet-600 via-fuchsia-600 to-pink-500 bg-size-[200%_100%] text-white ${RELEVO} hover:bg-position-[100%_0]`,
};
const TAMANHOS = {
  sm: 'h-8 px-3 text-[13px] gap-1.5 rounded-lg',
  md: 'h-10 px-4 text-sm gap-2 rounded-xl',
  lg: 'h-11 px-5 text-sm gap-2 rounded-xl',
};

type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: keyof typeof VARIANTES;
  size?: keyof typeof TAMANHOS;
  icon?: LucideIcon;
  loading?: boolean;
};

export function Button({ variant = 'primary', size = 'md', icon: Icon, loading, className, children, disabled, ...props }: ButtonProps) {
  return (
    <button
      type="button"
      disabled={disabled || loading}
      className={cx(
        'inline-flex shrink-0 items-center justify-center font-medium whitespace-nowrap transition-all duration-200 active:scale-[0.98] disabled:opacity-45 disabled:pointer-events-none',
        VARIANTES[variant], TAMANHOS[size], className,
      )}
      {...props}
    >
      {loading ? <Loader2 size={17} className="animate-spin" /> : Icon && <Icon size={17} strokeWidth={2.2} />}
      {children}
    </button>
  );
}

/** Botão só com ícone: `label` vira tooltip e texto para leitores de tela. */
export function IconButton({ icon: Icon, label, tone = 'default', className, ...props }: ButtonHTMLAttributes<HTMLButtonElement> & {
  icon: LucideIcon;
  label: string;
  tone?: 'default' | 'danger';
}) {
  return (
    <button
      type="button"
      title={label}
      aria-label={label}
      className={cx(
        'inline-flex size-9 shrink-0 items-center justify-center rounded-lg text-slate-400 transition-colors',
        tone === 'danger' ? 'hover:bg-red-50 hover:text-red-600' : 'hover:bg-slate-100 hover:text-slate-900',
        className,
      )}
      {...props}
    >
      <Icon size={17} />
    </button>
  );
}

/* ------------------------------------------------------------- Formulários */

export const inputClass =
  'h-10 w-full rounded-xl border border-slate-200 bg-surface px-3.5 text-sm text-slate-900 shadow-xs placeholder:text-slate-400 transition hover:border-slate-300 focus:border-brand-400 focus:ring-4 focus:ring-brand-500/12 focus:outline-none disabled:bg-slate-50 disabled:text-slate-400';

export function Input({ className, ...props }: InputHTMLAttributes<HTMLInputElement>) {
  return <input className={cx(inputClass, className)} {...props} />;
}

export function Select({ className, children, ...props }: SelectHTMLAttributes<HTMLSelectElement>) {
  return (
    <select className={cx(inputClass, 'appearance-none bg-[url("data:image/svg+xml,%3Csvg%20xmlns=%27http://www.w3.org/2000/svg%27%20width=%2716%27%20height=%2716%27%20fill=%27none%27%20stroke=%27%23a1a1aa%27%20stroke-width=%272%27%3E%3Cpath%20d=%27m4%206%204%204%204-4%27/%3E%3C/svg%3E")] bg-position-[right_0.75rem_center] bg-no-repeat pr-9', className)} {...props}>
      {children}
    </select>
  );
}

export function Field({ label, hint, children }: { label: string; hint?: ReactNode; children: (id: string) => ReactNode }) {
  const id = useId();
  return (
    <div className="space-y-1.5">
      <label htmlFor={id} className="block text-[13px] font-medium text-slate-700">{label}</label>
      {children(id)}
      {hint && <p className="text-xs text-slate-500">{hint}</p>}
    </div>
  );
}

export function SearchInput({ value, onChange, placeholder = 'Buscar...' }: { value: string; onChange: (v: string) => void; placeholder?: string }) {
  return (
    <div className="relative w-full sm:w-64">
      <Search size={15} className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-slate-400" />
      <input
        type="search"
        value={value}
        onChange={e => onChange(e.target.value)}
        placeholder={placeholder}
        aria-label={placeholder}
        className={cx(inputClass, 'pl-9')}
      />
    </div>
  );
}

/** Barra "digite e adicione" usada no topo das listas de cadastro. */
export function QuickAdd({ children, onSubmit }: { children: ReactNode; onSubmit: () => void }) {
  return (
    <form
      onSubmit={e => { e.preventDefault(); onSubmit(); }}
      className="mb-8 flex flex-col gap-2 rounded-2xl border border-slate-200/80 bg-surface p-1.5 shadow-[0_1px_2px_rgb(0_0_0/0.04),0_8px_24px_-12px_rgb(0_0_0/0.08)] transition focus-within:border-brand-300 focus-within:ring-4 focus-within:ring-brand-500/10 sm:flex-row sm:items-center"
    >
      {children}
    </form>
  );
}

export const quickAddInputClass = 'h-11 min-w-0 flex-1 bg-transparent px-4 text-[15px] text-slate-900 placeholder:text-slate-400 focus:outline-none';

/* ------------------------------------------------------------ Layout/textos */

export function PageHeader({ title, description, actions, eyebrow }: { title: string; description?: ReactNode; actions?: ReactNode; eyebrow?: ReactNode }) {
  return (
    <div className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
      <div className="min-w-0">
        {eyebrow && <div className="mb-2 text-xs font-medium tracking-wide text-brand-600 uppercase">{eyebrow}</div>}
        <h1 className="text-[28px] leading-tight font-semibold text-slate-900 sm:text-[32px]">{title}</h1>
        {description && <p className="mt-2 max-w-2xl text-[15px] text-slate-500">{description}</p>}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </div>
  );
}

export const cardClass = 'rounded-2xl border border-slate-200/80 bg-surface shadow-[0_1px_2px_rgb(0_0_0/0.04)]';

export function Card({ className, children, ...props }: HTMLAttributes<HTMLDivElement>) {
  return <div className={cx(cardClass, className)} {...props}>{children}</div>;
}

/** Cartão clicável das listas (professores, turmas, disciplinas...). */
export function TileButton({ className, children, warning, ...props }: ButtonHTMLAttributes<HTMLButtonElement> & { warning?: boolean }) {
  return (
    <button
      type="button"
      className={cx(
        'group relative flex w-full flex-col rounded-2xl border bg-surface p-5 shadow-[0_1px_2px_rgb(0_0_0/0.04)] transition-all duration-200 hover:-translate-y-0.5 hover:shadow-[0_12px_32px_-12px_rgb(0_0_0/0.15)]',
        warning ? 'border-red-300 hover:border-red-400' : 'border-slate-200/80 hover:border-brand-300',
        !className?.includes('text-center') && 'text-left',
        className,
      )}
      {...props}
    >
      {children}
    </button>
  );
}

export function IconBadge({ icon: Icon, tone = 'brand', size = 'md' }: { icon: LucideIcon; tone?: 'brand' | 'amber' | 'emerald' | 'violet' | 'slate' | 'red'; size?: 'sm' | 'md' | 'lg' }) {
  const tons = {
    brand: 'bg-linear-to-b from-brand-50 to-brand-100 text-brand-600 ring-brand-200/70 group-hover:from-brand-500 group-hover:to-brand-600 group-hover:text-white group-hover:ring-brand-600',
    amber: 'bg-linear-to-b from-amber-50 to-amber-100 text-amber-600 ring-amber-200/70',
    emerald: 'bg-linear-to-b from-emerald-50 to-emerald-100 text-emerald-600 ring-emerald-200/70',
    violet: 'bg-linear-to-b from-violet-50 to-violet-100 text-violet-600 ring-violet-200/70',
    slate: 'bg-slate-100 text-slate-500 ring-slate-200',
    red: 'bg-linear-to-b from-red-50 to-red-100 text-red-600 ring-red-200/70',
  };
  const tamanhos = { sm: 'size-9 rounded-lg', md: 'size-10 rounded-xl', lg: 'size-13 rounded-2xl' };
  return (
    <div className={cx('flex shrink-0 items-center justify-center ring-1 ring-inset transition-all duration-200', tons[tone], tamanhos[size])}>
      <Icon size={size === 'lg' ? 24 : size === 'md' ? 19 : 17} />
    </div>
  );
}

// Gradientes dos avatares: o mesmo nome sempre ganha a mesma cor.
const AVATARES = [
  'from-violet-500 to-indigo-500',
  'from-sky-500 to-cyan-400',
  'from-emerald-500 to-teal-400',
  'from-amber-500 to-orange-400',
  'from-rose-500 to-pink-400',
  'from-fuchsia-500 to-purple-500',
  'from-blue-500 to-sky-400',
  'from-lime-500 to-emerald-400',
];

export function Avatar({ name, size = 'md' }: { name: string; size?: 'sm' | 'md' | 'lg' }) {
  let h = 0;
  for (const c of name) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  const partes = name.trim().split(/\s+/);
  const iniciais = ((partes[0]?.[0] ?? '') + (partes.length > 1 ? partes[partes.length - 1][0] : '')).toUpperCase();
  const tamanhos = { sm: 'size-8 text-xs', md: 'size-10 text-sm', lg: 'size-12 text-base' };
  return (
    <div className={cx('flex shrink-0 items-center justify-center rounded-full bg-linear-to-br font-semibold text-white shadow-[inset_0_1px_0_rgb(255_255_255/0.3)] ring-2 ring-surface', AVATARES[h % AVATARES.length], tamanhos[size])}>
      {iniciais || '?'}
    </div>
  );
}

export function Badge({ tone = 'slate', children, className }: { tone?: 'slate' | 'brand' | 'red' | 'amber' | 'emerald'; children: ReactNode; className?: string }) {
  const tons = {
    slate: 'bg-slate-100 text-slate-600 ring-slate-200/70',
    brand: 'bg-brand-50 text-brand-700 ring-brand-200/70',
    red: 'bg-red-50 text-red-700 ring-red-200',
    amber: 'bg-amber-50 text-amber-800 ring-amber-200',
    emerald: 'bg-emerald-50 text-emerald-700 ring-emerald-200',
  };
  return <span className={cx('inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-xs font-medium ring-1 ring-inset', tons[tone], className)}>{children}</span>;
}

export function EmptyState({ icon: Icon, title, description, action }: { icon: LucideIcon; title: string; description?: ReactNode; action?: ReactNode }) {
  return (
    <div className="relative col-span-full flex flex-col items-center overflow-hidden rounded-2xl border border-dashed border-slate-300/80 bg-surface/50 px-6 py-16 text-center">
      <div className="bg-dots pointer-events-none absolute inset-0 text-slate-400 [mask-image:radial-gradient(closest-side,black,transparent)] opacity-60" />
      <div className="relative mb-5 flex size-14 items-center justify-center rounded-2xl bg-surface text-slate-400 shadow-[0_1px_2px_rgb(0_0_0/0.06),0_8px_24px_-8px_rgb(0_0_0/0.12)] ring-1 ring-slate-200">
        <Icon size={26} />
      </div>
      <h3 className="relative font-semibold text-slate-900">{title}</h3>
      {description && <p className="relative mt-1.5 max-w-sm text-sm text-slate-500">{description}</p>}
      {action && <div className="relative mt-6">{action}</div>}
    </div>
  );
}

const ALERTAS = {
  error: { icon: XCircle, cls: 'bg-red-50 text-red-800 ring-red-200', iconCls: 'text-red-500' },
  warning: { icon: AlertTriangle, cls: 'bg-amber-50 text-amber-900 ring-amber-200', iconCls: 'text-amber-500' },
  success: { icon: CheckCircle2, cls: 'bg-emerald-50 text-emerald-800 ring-emerald-200', iconCls: 'text-emerald-500' },
  info: { icon: Info, cls: 'bg-brand-50 text-brand-900 ring-brand-200', iconCls: 'text-brand-500' },
};

export function Alert({ tone = 'info', title, children, className }: { tone?: keyof typeof ALERTAS; title?: ReactNode; children?: ReactNode; className?: string }) {
  const { icon: Icon, cls, iconCls } = ALERTAS[tone];
  return (
    <div role={tone === 'error' ? 'alert' : undefined} className={cx('flex gap-3 rounded-xl p-4 text-sm ring-1 ring-inset', cls, className)}>
      <Icon size={19} className={cx('mt-px shrink-0', iconCls)} />
      <div className="min-w-0 flex-1">
        {title && <div className="font-semibold">{title}</div>}
        {children && <div className={title ? 'mt-1 opacity-90' : ''}>{children}</div>}
      </div>
    </div>
  );
}

export function Tabs<T extends string>({ value, onChange, tabs }: {
  value: T;
  onChange: (v: T) => void;
  tabs: { value: T; label: string; icon?: LucideIcon; count?: number }[];
}) {
  return (
    <div role="tablist" className="inline-flex max-w-full overflow-x-auto rounded-xl bg-slate-100 p-1 ring-1 ring-inset ring-slate-200/60">
      {tabs.map(({ value: v, label, icon: Icon, count }) => (
        <button
          key={v}
          role="tab"
          type="button"
          aria-selected={value === v}
          onClick={() => onChange(v)}
          className={cx(
            'flex shrink-0 items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-[13px] font-medium whitespace-nowrap transition-all sm:gap-2 sm:px-3.5 sm:text-sm',
            value === v ? 'bg-surface text-slate-900 shadow-[0_1px_2px_rgb(0_0_0/0.08),0_1px_6px_-1px_rgb(0_0_0/0.06)]' : 'text-slate-500 hover:text-slate-800',
          )}
        >
          {Icon && <Icon size={15} className="hidden shrink-0 sm:block" />} {label}
          {count !== undefined && (
            <span className={cx('rounded-full px-1.5 font-mono text-[11px]', value === v ? 'bg-brand-100 text-brand-700' : 'bg-slate-200 text-slate-500')}>{count}</span>
          )}
        </button>
      ))}
    </div>
  );
}

/* ------------------------------------------------------------------- Modal */

export function Modal({ title, subtitle, icon, headerActions, footer, size = 'md', onClose, children }: {
  title: ReactNode;
  subtitle?: ReactNode;
  icon?: ReactNode;
  headerActions?: ReactNode;
  footer?: ReactNode;
  size?: 'sm' | 'md' | 'lg' | 'xl';
  onClose: () => void;
  children: ReactNode;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const titleId = useId();
  // Guarda o onClose mais recente sem refazer o efeito (que roubaria o foco a cada render).
  const fechar = useRef(onClose);
  useEffect(() => { fechar.current = onClose; });

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && fechar.current();
    document.addEventListener('keydown', onKey);
    const overflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    // Foca o primeiro campo, ou o próprio diálogo.
    const alvo = ref.current?.querySelector<HTMLElement>('input, select, textarea') ?? ref.current;
    alvo?.focus();
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = overflow;
    };
  }, []);

  const larguras = { sm: 'max-w-md', md: 'max-w-lg', lg: 'max-w-3xl', xl: 'max-w-5xl' };

  return createPortal(
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-slate-950/40 p-0 backdrop-blur-[6px] animate-fade-in sm:items-center sm:p-4" onMouseDown={onClose}>
      <div
        ref={ref}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        tabIndex={-1}
        onMouseDown={e => e.stopPropagation()}
        className={cx('flex max-h-[92vh] w-full flex-col overflow-hidden rounded-t-3xl border border-slate-200/80 bg-surface shadow-[0_24px_64px_-16px_rgb(0_0_0/0.35)] outline-none animate-pop-in sm:rounded-3xl', larguras[size])}
      >
        <div className="flex items-start gap-4 border-b border-slate-200/70 px-6 py-5">
          {icon}
          <div className="min-w-0 flex-1">
            <h2 id={titleId} className="truncate text-lg font-semibold text-slate-900">{title}</h2>
            {subtitle && <div className="mt-0.5 text-sm text-slate-500">{subtitle}</div>}
          </div>
          <div className="-mr-2 flex items-center gap-1">
            {headerActions}
            <IconButton icon={X} label="Fechar" onClick={onClose} />
          </div>
        </div>
        <div className="flex-1 overflow-y-auto">{children}</div>
        {footer && <div className="flex flex-wrap justify-end gap-2 border-t border-slate-200/70 bg-slate-50/70 px-6 py-4">{footer}</div>}
      </div>
    </div>,
    document.body,
  );
}
