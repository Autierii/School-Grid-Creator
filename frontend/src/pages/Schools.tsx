import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, BookOpen, Layers, Plus, School as SchoolIcon, Trash2, Users } from 'lucide-react';
import AppShell, { NavItem, NavSection } from '../components/AppShell';
import { Alert, Button, EmptyState, PageHeader, QuickAdd, quickAddInputClass } from '../components/ui';
import { api, mensagemDeErro } from '../lib/api';
import { useDialogs } from '../lib/dialogs';
import type { School } from '../lib/types';

// Tons usados na "mini grade" decorativa de cada cartão.
const TONS = ['bg-brand-400', 'bg-fuchsia-400', 'bg-sky-400', 'bg-emerald-400', 'bg-amber-400', 'bg-rose-400'];

/** Células da mini grade 6×4, sorteadas (de forma fixa) pelo nome da escola. */
function celulasDa(seed: string) {
  let h = 0;
  for (const c of seed) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  return Array.from({ length: 24 }, () => {
    h = (h * 1103515245 + 12345) >>> 0;
    return (h >>> 8) % 10 < 6 ? TONS[(h >>> 4) % TONS.length] : null;
  });
}

function MiniGrade({ seed }: { seed: string }) {
  const celulas = celulasDa(seed);
  return (
    <div className="grid grid-cols-6 gap-1">
      {celulas.map((c, i) => (
        <span key={i} className={`h-3.5 rounded-[4px] transition-all duration-500 ${c ? `${c} opacity-70 group-hover:opacity-100` : 'bg-slate-200/70'}`} />
      ))}
    </div>
  );
}

export default function Schools() {
  const { confirm, toast } = useDialogs();
  const [schools, setSchools] = useState<School[] | null>(null);
  const [nome, setNome] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    api<School[]>('/schools').then(setSchools).catch(e => setError(mensagemDeErro(e)));
  }, []);

  const handleCreate = async () => {
    if (!nome.trim()) return;
    try {
      const nova = await api<School>('/schools', { method: 'POST', json: { name: nome } });
      setSchools(s => [...(s ?? []), nova]);
      setNome('');
      toast(`Escola "${nova.name}" criada.`);
    } catch (e) {
      toast(mensagemDeErro(e), 'error');
    }
  };

  const handleDelete = async (school: School) => {
    const ok = await confirm({
      title: `Excluir "${school.name}"?`,
      message: 'Todos os professores, disciplinas, turmas e grades salvas desta escola serão apagados. Essa ação não pode ser desfeita.',
      confirmLabel: 'Excluir escola',
      danger: true,
    });
    if (!ok) return;
    try {
      await api(`/schools/${school.id}`, { method: 'DELETE' });
      setSchools(s => s?.filter(x => x.id !== school.id) ?? null);
      toast('Escola excluída.');
    } catch (e) {
      toast(mensagemDeErro(e), 'error');
    }
  };

  return (
    <AppShell sidebar={<NavSection title="Menu"><NavItem to="/" end icon={SchoolIcon} label="Minhas escolas" badge={schools?.length} /></NavSection>}>
      <PageHeader eyebrow="Painel" title="Suas escolas" description="Cada escola tem seus próprios professores, disciplinas, turmas e grades. Crie uma nova ou continue de onde parou." />

      {error && <Alert tone="error" title="Não foi possível carregar as escolas" className="mb-6">{error}</Alert>}

      <QuickAdd onSubmit={handleCreate}>
        <input value={nome} onChange={e => setNome(e.target.value)} placeholder="Nome da nova escola..." aria-label="Nome da nova escola" className={quickAddInputClass} />
        <Button type="submit" size="lg" icon={Plus} disabled={!nome.trim()}>Criar escola</Button>
      </QuickAdd>

      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-3">
        {schools?.map(school => (
          <div key={school.id} className="group relative">
            <Link
              to={`/school/${school.id}`}
              className="flex h-full flex-col overflow-hidden rounded-2xl border border-slate-200/80 bg-surface shadow-[0_1px_2px_rgb(0_0_0/0.04)] transition-all duration-200 hover:-translate-y-0.5 hover:border-brand-300 hover:shadow-[0_16px_40px_-16px_rgb(0_0_0/0.2)]"
            >
              <div className="relative border-b border-slate-200/70 bg-slate-50 p-5">
                <div className="bg-dots absolute inset-0 text-slate-400 opacity-40" />
                <div className="relative"><MiniGrade seed={school.name} /></div>
              </div>
              <div className="flex flex-1 flex-col p-5">
                <h2 className="line-clamp-2 pr-8 text-[17px] leading-snug font-semibold text-slate-900">{school.name}</h2>
                <div className="mt-3 flex flex-wrap gap-1.5 text-xs text-slate-600">
                  <span className="flex items-center gap-1.5 rounded-md bg-slate-100 px-2 py-1"><Users size={13} className="text-slate-400" /> {school._count.teachers} professores</span>
                  <span className="flex items-center gap-1.5 rounded-md bg-slate-100 px-2 py-1"><BookOpen size={13} className="text-slate-400" /> {school._count.subjects}</span>
                  <span className="flex items-center gap-1.5 rounded-md bg-slate-100 px-2 py-1"><Layers size={13} className="text-slate-400" /> {school._count.classes} turmas</span>
                </div>
                <span className="mt-auto flex items-center gap-1 pt-6 text-sm font-medium text-brand-600">
                  Abrir painel <ArrowRight size={15} className="transition-transform group-hover:translate-x-1" />
                </span>
              </div>
            </Link>
            <button
              onClick={() => handleDelete(school)}
              className="absolute right-3 bottom-4 rounded-lg p-2 text-slate-400 transition-all lg:opacity-0 lg:group-hover:opacity-100 hover:bg-red-50 hover:text-red-600 focus-visible:opacity-100"
              title="Excluir escola"
              aria-label={`Excluir ${school.name}`}
            >
              <Trash2 size={17} />
            </button>
          </div>
        ))}
        {schools?.length === 0 && (
          <EmptyState
            icon={SchoolIcon}
            title="Nenhuma escola ainda"
            description="Digite o nome da sua escola acima para começar. Dica: rode npm run seed no backend para criar uma escola de exemplo completa."
          />
        )}
      </div>
    </AppShell>
  );
}
