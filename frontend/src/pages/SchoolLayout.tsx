import { useCallback, useEffect, useState } from 'react';
import { Link, Outlet, useParams } from 'react-router-dom';
import { BookOpen, CalendarClock, ChevronLeft, LayoutDashboard, Layers, Users, Wand2 } from 'lucide-react';
import AppShell, { NavItem, NavSection } from '../components/AppShell';
import { Alert } from '../components/ui';
import { api, mensagemDeErro } from '../lib/api';
import type { SchoolContext } from '../lib/hooks';
import type { School } from '../lib/types';

/** Painel de uma escola: menu com as seções e as páginas filhas no <Outlet>. */
export default function SchoolLayout() {
  const { schoolId } = useParams();
  const [school, setSchool] = useState<School | null>(null);
  const [error, setError] = useState('');

  const reloadSchool = useCallback(() => {
    api<School>(`/schools/${schoolId}`)
      .then(s => { setSchool(s); setError(''); })
      .catch(e => setError(mensagemDeErro(e)));
  }, [schoolId]);

  useEffect(reloadSchool, [reloadSchool]);

  const base = `/school/${schoolId}`;
  const c = school?._count;

  const sidebar = (
    <>
      <div className="space-y-2">
        <Link to="/" className="flex items-center gap-1 px-3 text-[13px] font-medium text-slate-500 transition-colors hover:text-slate-900">
          <ChevronLeft size={15} /> Todas as escolas
        </Link>
        <div className="flex items-center gap-3 rounded-xl border border-slate-200/80 bg-surface/70 px-3 py-2.5" title={school?.name}>
          <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-linear-to-br from-brand-500 to-fuchsia-500 text-sm font-semibold text-white shadow-[inset_0_1px_0_rgb(255_255_255/0.25)]">
            {school?.name.trim()[0]?.toUpperCase() ?? '·'}
          </span>
          <div className="min-w-0">
            <div className="truncate text-sm font-semibold text-slate-900">{school?.name ?? '...'}</div>
            <div className="text-xs text-slate-500">{school ? `${school.horarios.length} horários por dia` : 'Carregando'}</div>
          </div>
        </div>
      </div>
      <NavSection title="Escola">
        <NavItem to={base} end icon={LayoutDashboard} label="Visão geral" />
      </NavSection>
      <NavSection title="Cadastros">
        <NavItem to={`${base}/teachers`} icon={Users} label="Professores" badge={c?.teachers} />
        <NavItem to={`${base}/subjects`} icon={BookOpen} label="Disciplinas" badge={c?.subjects} />
        <NavItem to={`${base}/classes`} icon={Layers} label="Turmas" badge={c?.classes} />
      </NavSection>
      <NavSection title="Grades">
        <NavItem to={`${base}/generate`} icon={Wand2} label="Gerar nova grade" />
        <NavItem to={`${base}/schedules`} icon={CalendarClock} label="Histórico" badge={c?.schedules} />
      </NavSection>
    </>
  );

  return (
    <AppShell sidebar={sidebar}>
      {error && !school ? (
        <Alert tone="error" title="Não foi possível abrir esta escola">
          {error} <Link to="/" className="font-semibold underline">Voltar para a lista de escolas</Link>.
        </Alert>
      ) : (
        <Outlet context={{ school, reloadSchool } satisfies SchoolContext} />
      )}
    </AppShell>
  );
}
