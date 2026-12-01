import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowRight, BookOpen, CalendarCheck, Laptop, Layers, Plus, School as SchoolIcon, Sparkles, Trash2, Users, Wand2 } from 'lucide-react';
import AppShell, { NavItem, NavSection } from '../components/AppShell';
import { Alert, Button, EmptyState, PageHeader, QuickAdd, quickAddInputClass } from '../components/ui';
import { api, mensagemDeErro } from '../lib/api';
import { linkOutroAparelho } from '../lib/dono';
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

const COMO_FUNCIONA = [
  { icon: BookOpen, titulo: 'Cadastre', texto: 'Disciplinas, professores e turmas. Ou cole uma lista ou foto e a IA cadastra para você.' },
  { icon: CalendarCheck, titulo: 'Marque os bloqueios', texto: 'Clique nos horários em que cada professor não pode dar aula.' },
  { icon: Wand2, titulo: 'Gere a grade', texto: 'O sistema distribui 100% das aulas em segundos, sem choque de professor.' },
  { icon: Sparkles, titulo: 'Ajuste e imprima', texto: 'Troque aulas com um clique, imprima com o cabeçalho da escola ou exporte para o Excel.' },
];

function ComoFunciona({ onExemplo, criando }: { onExemplo: () => void; criando: boolean }) {
  return (
    <section className="mb-8 overflow-hidden rounded-2xl border border-slate-200/80 bg-surface shadow-[0_1px_2px_rgb(0_0_0/0.04)]">
      <div className="flex flex-col gap-4 border-b border-slate-200/70 p-5 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="font-semibold text-slate-900">Como funciona</h2>
          <p className="text-sm text-slate-500">Gratuito, sem cadastro e sem instalar nada. Suas escolas ficam salvas neste navegador.</p>
        </div>
        <Button variant="secondary" icon={Sparkles} loading={criando} onClick={onExemplo}>Ver escola de exemplo</Button>
      </div>
      <ol className="grid divide-y divide-slate-200/60 sm:grid-cols-2 sm:divide-y-0 lg:grid-cols-4 lg:divide-x">
        {COMO_FUNCIONA.map(({ icon: Icon, titulo, texto }, i) => (
          <li key={titulo} className="flex gap-3 p-5">
            <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-brand-50 text-brand-600 ring-1 ring-inset ring-brand-200/70"><Icon size={16} /></span>
            <div>
              <div className="text-sm font-semibold text-slate-900"><span className="text-slate-400">{i + 1}.</span> {titulo}</div>
              <p className="mt-0.5 text-[13px] leading-relaxed text-slate-500">{texto}</p>
            </div>
          </li>
        ))}
      </ol>
    </section>
  );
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
  const navigate = useNavigate();
  const [criandoExemplo, setCriandoExemplo] = useState(false);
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

  const handleExemplo = async () => {
    setCriandoExemplo(true);
    try {
      const { id } = await api<{ id: string }>('/schools/exemplo', { method: 'POST' });
      toast('Escola de exemplo criada. Vá em "Gerar grade" para ver o resultado.');
      navigate(`/school/${id}`);
    } catch (e) {
      toast(mensagemDeErro(e), 'error');
      setCriandoExemplo(false);
    }
  };

  const handleOutroAparelho = async () => {
    try {
      await navigator.clipboard.writeText(linkOutroAparelho());
      toast('Link copiado. Abra-o no outro aparelho para ver as mesmas escolas. Não compartilhe com outras pessoas.');
    } catch {
      toast('Não foi possível copiar o link neste navegador.', 'error');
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
      <PageHeader
        eyebrow="Painel"
        title="Suas escolas"
        description="Monte a grade horária da escola em minutos, sem choque de professores. Cada escola tem seus próprios professores, disciplinas, turmas e grades."
        actions={schools && schools.length > 0 && <Button variant="ghost" icon={Laptop} onClick={handleOutroAparelho}>Usar em outro aparelho</Button>}
      />

      <ComoFunciona onExemplo={handleExemplo} criando={criandoExemplo} />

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
            {school.minha && <button
              onClick={() => handleDelete(school)}
              className="absolute right-3 bottom-4 rounded-lg p-2 text-slate-400 transition-all lg:opacity-0 lg:group-hover:opacity-100 hover:bg-red-50 hover:text-red-600 focus-visible:opacity-100"
              title="Excluir escola"
              aria-label={`Excluir ${school.name}`}
            >
              <Trash2 size={17} />
            </button>}
          </div>
        ))}
        {schools?.length === 0 && (
          <EmptyState
            icon={SchoolIcon}
            title="Nenhuma escola ainda"
            description="Digite o nome da sua escola acima para começar, ou experimente antes com a escola de exemplo."
            action={<Button variant="secondary" icon={Sparkles} loading={criandoExemplo} onClick={handleExemplo}>Criar escola de exemplo</Button>}
          />
        )}
      </div>
    </AppShell>
  );
}
