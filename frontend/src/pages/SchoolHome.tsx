import { Link } from 'react-router-dom';
import { ArrowRight, ArrowUpRight, BookOpen, CalendarClock, Check, Clock, Layers, Pencil, Printer, Users, Wand2, type LucideIcon } from 'lucide-react';
import { Button, Card, PageHeader } from '../components/ui';
import { api, DIAS } from '../lib/api';
import { useDialogs } from '../lib/dialogs';
import { useAction, useSchool } from '../lib/hooks';

function Stat({ icon: Icon, label, value, to }: { icon: LucideIcon; label: string; value: number | string; to: string }) {
  return (
    <Link
      to={to}
      className="group relative overflow-hidden rounded-2xl border border-slate-200/80 bg-surface p-5 shadow-[0_1px_2px_rgb(0_0_0/0.04)] transition-all duration-200 hover:-translate-y-0.5 hover:border-brand-300 hover:shadow-[0_12px_32px_-12px_rgb(0_0_0/0.15)]"
    >
      <div className="flex items-center justify-between">
        <span className="flex items-center gap-2 text-[13px] font-medium text-slate-500">
          <Icon size={15} className="text-slate-400 transition-colors group-hover:text-brand-500" /> {label}
        </span>
        <ArrowUpRight size={16} className="text-slate-300 transition-all group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-brand-500" />
      </div>
      <div className="mt-3 font-display text-[34px] leading-none font-semibold tracking-tight text-slate-900 tabular-nums">{value}</div>
    </Link>
  );
}

function Passo({ n, feito, atual, titulo, descricao, to, acao }: { n: number; feito: boolean; atual: boolean; titulo: string; descricao: string; to: string; acao: string }) {
  return (
    <li className="group relative flex items-start gap-4 px-5 py-4">
      <div className={`flex size-7 shrink-0 items-center justify-center rounded-full text-[13px] font-semibold ${
        feito ? 'bg-linear-to-b from-emerald-400 to-emerald-500 text-white shadow-[inset_0_1px_0_rgb(255_255_255/0.3)]'
          : atual ? 'bg-brand-50 text-brand-700 ring-2 ring-brand-300'
          : 'bg-slate-100 text-slate-400 ring-1 ring-slate-200'
      }`}>
        {feito ? <Check size={14} strokeWidth={3} /> : n}
      </div>
      <div className="min-w-0 flex-1">
        <div className={`font-medium ${feito ? 'text-slate-400 line-through decoration-slate-300' : 'text-slate-900'}`}>{titulo}</div>
        <p className="text-sm text-slate-500">{descricao}</p>
      </div>
      {/* No celular o link cobre a linha inteira (o botão vira só a seta). */}
      <Link
        to={to}
        aria-label={acao}
        className={`flex shrink-0 items-center gap-1 self-center rounded-lg px-2 py-1.5 text-[13px] font-medium transition-colors after:absolute after:inset-0 sm:px-3 sm:after:hidden ${
          atual ? 'bg-brand-600 text-white hover:bg-brand-500' : 'text-slate-500 hover:bg-slate-100 hover:text-slate-900'
        }`}
      >
        <span className="hidden sm:inline">{acao}</span> <ArrowRight size={14} />
      </Link>
    </li>
  );
}

export default function SchoolHome() {
  const { school } = useSchool();
  const { prompt } = useDialogs();
  const run = useAction();

  if (!school) return null;
  const c = school._count;
  const slots = DIAS.length * school.horarios.length;

  const handleRename = async () => {
    const r = await prompt({ title: 'Renomear escola', fields: [{ name: 'nome', label: 'Nome da escola', value: school.name }] });
    if (r && r.nome !== school.name) run(() => api(`/schools/${school.id}`, { method: 'PUT', json: { name: r.nome } }), 'Escola renomeada.');
  };

  const handleCabecalho = async () => {
    const r = await prompt({
      title: 'Cabeçalho dos impressos',
      message: 'Aparece no topo da grade impressa e no PDF. Deixe em branco o que não quiser mostrar.',
      fields: [
        { name: 'orgao', label: 'Prefeitura / Secretaria', value: school.orgao ?? '', placeholder: 'Prefeitura do Município de São Paulo · Secretaria Municipal de Educação' },
        { name: 'dre', label: 'Diretoria Regional', value: school.dre ?? '', placeholder: 'DRE Penha' },
        { name: 'ano', label: 'Ano letivo', value: school.ano ?? '', placeholder: String(new Date().getFullYear() + 1), maxLength: 9 },
      ],
    });
    if (r) run(() => api(`/schools/${school.id}`, { method: 'PUT', json: r }), 'Cabeçalho salvo.');
  };

  const passos = [
    { feito: c.subjects > 0, titulo: 'Cadastre as disciplinas', descricao: 'Nome e sigla de cada matéria (ex.: Matemática / MAT).', to: 'subjects', acao: 'Disciplinas' },
    { feito: c.teachers > 0, titulo: 'Cadastre os professores', descricao: 'E marque os horários em que cada um não pode dar aula.', to: 'teachers', acao: 'Professores' },
    { feito: (school.totalAulas ?? 0) > 0, titulo: 'Monte as turmas', descricao: 'Para cada turma: professor + disciplina + aulas por semana.', to: 'classes', acao: 'Turmas' },
    { feito: c.schedules > 0, titulo: 'Gere e salve a grade', descricao: 'O sistema distribui as aulas sem choques de horário.', to: 'generate', acao: 'Gerar' },
  ];
  const pronto = passos.slice(0, 3).every(p => p.feito);
  const concluidos = passos.filter(p => p.feito).length;
  const atual = passos.findIndex(p => !p.feito);

  return (
    <>
      <PageHeader
        eyebrow="Visão geral"
        title={school.name}
        description="Acompanhe os cadastros e os próximos passos para montar a grade."
        actions={<Button variant="secondary" icon={Pencil} onClick={handleRename}>Renomear</Button>}
      />

      <div className="mb-6 grid grid-cols-2 gap-4 lg:grid-cols-4">
        <Stat icon={Users} label="Professores" value={c.teachers} to="teachers" />
        <Stat icon={BookOpen} label="Disciplinas" value={c.subjects} to="subjects" />
        <Stat icon={Layers} label="Turmas" value={c.classes} to="classes" />
        <Stat icon={CalendarClock} label="Grades salvas" value={c.schedules} to="schedules" />
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <Card className="overflow-hidden lg:col-span-2">
          <div className="flex items-center justify-between gap-4 border-b border-slate-200/70 px-5 py-4">
            <h2 className="font-semibold text-slate-900">Primeiros passos</h2>
            <div className="flex items-center gap-3">
              <div className="h-1.5 w-24 overflow-hidden rounded-full bg-slate-100" aria-hidden>
                <div className="h-full rounded-full bg-linear-to-r from-brand-500 to-fuchsia-500 transition-all duration-700" style={{ width: `${(concluidos / passos.length) * 100}%` }} />
              </div>
              <span className="font-mono text-xs text-slate-500">{concluidos}/{passos.length}</span>
            </div>
          </div>
          <ol className="divide-y divide-slate-200/60">
            {passos.map((p, i) => <Passo key={p.to} n={i + 1} atual={i === atual} {...p} />)}
          </ol>
        </Card>

        <div className="flex flex-col gap-6">
          {/* Cartão de destaque: sempre escuro, por isso usa white/xx em vez da paleta */}
          <div className="relative overflow-hidden rounded-2xl bg-brand-950 p-6 text-white shadow-[0_16px_40px_-16px_var(--color-brand-600)]">
            <div className="absolute -top-16 -right-10 size-48 rounded-full bg-brand-500/50 blur-3xl" />
            <div className="absolute -bottom-20 -left-10 size-44 rounded-full bg-fuchsia-500/30 blur-3xl" />
            <div className="bg-dots absolute inset-0 text-white opacity-25 [mask-image:linear-gradient(to_bottom,black,transparent)]" />
            <div className="relative">
              <span className="flex size-10 items-center justify-center rounded-xl bg-white/10 ring-1 ring-white/20 backdrop-blur">
                <Wand2 size={19} />
              </span>
              <h2 className="mt-5 text-xl font-semibold">{pronto ? 'Tudo pronto para gerar!' : 'Gerar a grade'}</h2>
              <p className="mt-1.5 text-sm text-white/65">
                {pronto ? 'Os cadastros básicos estão completos. A grade sai em segundos.' : 'Complete os passos ao lado e gere a grade em segundos.'}
              </p>
              <Link to="generate" className="mt-6 inline-flex h-10 items-center gap-2 rounded-xl bg-white px-4 text-sm font-medium text-slate-950 shadow-sm transition-all hover:gap-3 hover:bg-white/90">
                Gerar nova grade <ArrowRight size={15} />
              </Link>
            </div>
          </div>

          <Card className="p-5">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-sm font-semibold text-slate-900"><Printer size={16} className="text-slate-400" /> Cabeçalho dos impressos</div>
              <Button variant="ghost" size="sm" icon={Pencil} onClick={handleCabecalho}>Editar</Button>
            </div>
            {school.orgao || school.dre || school.ano ? (
              <div className="mt-3 rounded-xl bg-slate-50 p-3 text-center ring-1 ring-inset ring-slate-200/60">
                {school.orgao && <div className="text-[11px] font-medium tracking-wide text-slate-500 uppercase">{school.orgao}</div>}
                {school.dre && <div className="text-xs text-slate-500">{school.dre}</div>}
                <div className="mt-1 text-sm font-semibold text-slate-900">{school.name}</div>
                {school.ano && <div className="text-xs text-slate-500">Grade horária {school.ano}</div>}
              </div>
            ) : (
              <p className="mt-2 text-xs text-slate-500">Adicione a Prefeitura/Secretaria, a DRE e o ano letivo para sair na grade impressa.</p>
            )}
          </Card>

          <Card className="p-5">
            <div className="flex items-center gap-2 text-sm font-semibold text-slate-900"><Clock size={16} className="text-slate-400" /> Semana letiva</div>
            <div className="mt-4 grid grid-cols-2 gap-3">
              <div className="rounded-xl bg-slate-50 p-3 ring-1 ring-inset ring-slate-200/60">
                <div className="font-display text-2xl font-semibold text-slate-900 tabular-nums">{slots}</div>
                <div className="text-xs text-slate-500">aulas possíveis / turma</div>
              </div>
              <div className="rounded-xl bg-slate-50 p-3 ring-1 ring-inset ring-slate-200/60">
                <div className="font-display text-2xl font-semibold text-slate-900 tabular-nums">{school.totalAulas ?? 0}</div>
                <div className="text-xs text-slate-500">aulas atribuídas</div>
              </div>
            </div>
            <p className="mt-3 text-xs text-slate-500">{DIAS.length} dias × {school.horarios.length} horários por dia</p>
            <div className="mt-3 flex flex-wrap gap-1.5">
              {school.horarios.map(h => <span key={h} className="rounded-md bg-surface px-2 py-0.5 font-mono text-[11px] text-slate-600 ring-1 ring-slate-200">{h}</span>)}
            </div>
          </Card>
        </div>
      </div>
    </>
  );
}
