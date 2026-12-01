import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { AlertTriangle, CalendarDays, FileSpreadsheet, Hand, Layers, Printer, Users, X } from 'lucide-react';
import { choquesDa, exportarExcel, horariosDaGrade, porDia, porProfessor, porTurma, trocaLivre, trocarAulas, type Bloqueios } from '../lib/grade';
import type { Grade, School } from '../lib/types';
import { Alert, Button, SearchInput, Tabs } from './ui';

type Modo = 'turma' | 'dia' | 'professor';
type Selecao = { turma: string; dia: string; hora: string };

const ICONES = { turma: Layers, dia: CalendarDays, professor: Users };
const PREFIXOS = { turma: 'Turma ', dia: '', professor: 'Professor(a) ' };

/** Cabeçalho oficial que só aparece na impressão / PDF. */
function CabecalhoImpresso({ school, titulo }: { school?: School | null; titulo: string }) {
  return (
    <div className="print-only mb-3 border-b border-slate-300 pb-2 text-center">
      {school?.orgao && <div className="text-[10px] font-semibold tracking-wide uppercase">{school.orgao}</div>}
      {school?.dre && <div className="text-[10px]">{school.dre}</div>}
      {school && <div className="text-sm font-bold">{school.name}</div>}
      <div className="text-xs">Grade horária{school?.ano ? ` ${school.ano}` : ''} · {titulo}</div>
    </div>
  );
}

export function GradeView({ grade, horarios, nome, school, bloqueios, onChange }: {
  grade: Grade;
  horarios?: string[];
  nome: string;
  school?: School | null;
  bloqueios?: Bloqueios;
  /** Quando informado, dá para trocar aulas de lugar clicando (na visão por turma). */
  onChange?: (grade: Grade) => void;
}) {
  const [modo, setModo] = useState<Modo>('turma');
  const [busca, setBusca] = useState('');
  const [selecao, setSelecao] = useState<Selecao | null>(null);
  const horas = useMemo(() => (horarios?.length ? horarios : horariosDaGrade(grade)), [grade, horarios]);
  const choques = useMemo(() => choquesDa(grade, horas, bloqueios), [grade, horas, bloqueios]);
  const tabelas = useMemo(
    () => (modo === 'turma' ? porTurma(grade, horas, choques) : modo === 'dia' ? porDia(grade, horas, choques) : porProfessor(grade, horas)),
    [grade, horas, modo, choques],
  );
  const visiveis = tabelas.filter(t => t.nome.toLowerCase().includes(busca.trim().toLowerCase()));
  const editavel = Boolean(onChange) && modo === 'turma';
  const Icone = ICONES[modo];

  // Esc cancela a seleção antes de fechar a tela da grade.
  const temSelecao = useRef(false);
  useEffect(() => { temSelecao.current = selecao !== null; });
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape' || !temSelecao.current) return;
      e.stopPropagation();
      setSelecao(null);
    };
    document.addEventListener('keydown', onKey, true);
    return () => document.removeEventListener('keydown', onKey, true);
  }, []);

  const clicar = (turma: string, dia: string, hora: string) => {
    if (!onChange) return;
    if (!selecao || selecao.turma !== turma) {
      setSelecao({ turma, dia, hora });
    } else if (selecao.dia === dia && selecao.hora === hora) {
      setSelecao(null);
    } else {
      onChange(trocarAulas(grade, turma, selecao, { dia, hora }));
      setSelecao(null);
    }
  };

  return (
    <div className="mx-auto w-full max-w-[1400px]">
      <div className="no-print mb-4 flex flex-wrap items-center justify-between gap-3">
        <Tabs
          value={modo}
          onChange={m => { setModo(m); setBusca(''); setSelecao(null); }}
          tabs={[
            { value: 'turma', label: 'Por turma', icon: Layers, count: Object.keys(grade).length },
            { value: 'dia', label: 'Por dia', icon: CalendarDays },
            { value: 'professor', label: 'Por professor', icon: Users },
          ]}
        />
        <div className="flex flex-wrap gap-2">
          {modo !== 'dia' && tabelas.length > 4 && <SearchInput value={busca} onChange={setBusca} placeholder={modo === 'turma' ? 'Filtrar turma...' : 'Filtrar professor...'} />}
          <Button variant="secondary" icon={FileSpreadsheet} onClick={() => exportarExcel(`${nome} - por ${modo}`, visiveis, horas)}>Excel</Button>
          <Button variant="secondary" icon={Printer} onClick={() => window.print()}>Imprimir / PDF</Button>
        </div>
      </div>

      {editavel && (
        <p className="no-print mb-4 flex items-start gap-2 rounded-xl bg-slate-50 px-4 py-3 text-sm text-slate-600 ring-1 ring-inset ring-slate-200/60">
          <Hand size={16} className="mt-0.5 shrink-0 text-brand-500" />
          <span>
            <strong className="font-medium text-slate-900">Ajuste manual:</strong> clique numa aula e depois em outro horário da mesma turma para trocar as duas de lugar.
            Os horários com borda <span className="font-medium text-emerald-700">verde</span> não criam choque. Esc cancela.
          </span>
        </p>
      )}
      {choques.size > 0 && modo !== 'professor' && (
        <Alert tone="error" className="no-print mb-4">
          {choques.size === 1 ? '1 aula está' : `${choques.size} aulas estão`} em vermelho: o professor tem outra turma no mesmo horário ou marcou o horário como bloqueado. Passe o mouse sobre a aula para ver o motivo.
        </Alert>
      )}

      <div className={`grid gap-6 ${modo === 'dia' ? '' : '2xl:grid-cols-2'}`}>
        {visiveis.map(t => {
          const largura = Math.max(640, 112 + t.colunas.length * (modo === 'dia' ? 104 : 120));
          return (
            <section key={t.nome} className="print-break overflow-hidden rounded-2xl border border-slate-200/80 bg-surface shadow-[0_1px_2px_rgb(0_0_0/0.04)] animate-fade-in">
              <CabecalhoImpresso school={school} titulo={`${PREFIXOS[modo]}${t.nome}`} />
              <header className="no-print flex items-center gap-3 border-b border-slate-200/70 px-5 py-3.5">
                <span className="flex size-8 items-center justify-center rounded-lg bg-linear-to-b from-brand-50 to-brand-100 text-brand-600 ring-1 ring-inset ring-brand-200/70">
                  <Icone size={16} />
                </span>
                <h3 className="text-base font-semibold text-slate-900">{t.nome}</h3>
              </header>
              <div className="overflow-x-auto">
                <table className="w-full table-fixed border-collapse text-left" style={{ minWidth: largura }}>
                  <thead>
                    <tr className="bg-slate-50/70">
                      <th className="w-28 px-4 py-2.5 text-[11px] font-medium tracking-wider text-slate-400 uppercase">Horário</th>
                      {t.colunas.map(col => (
                        <th key={col} className="truncate px-2 py-2.5 text-center text-[11px] font-medium tracking-wider text-slate-500 uppercase">{col}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {horas.map(hora => (
                      <tr key={hora} className="border-t border-slate-200/60">
                        <td className="px-4 py-2 text-xs font-medium text-slate-500 tabular-nums">{hora}</td>
                        {t.colunas.map(col => {
                          const c = t.celulas[col]?.[hora];
                          const sel = editavel && selecao?.turma === t.nome && selecao.dia === col && selecao.hora === hora;
                          const destino = editavel && selecao !== null && selecao.turma === t.nome && !sel;
                          const livre = destino && trocaLivre(grade, t.nome, selecao, { dia: col, hora }, bloqueios);
                          const destaque = sel ? 'ring-2 ring-brand-500 ring-offset-1' : destino ? (livre ? 'outline-2 outline-offset-1 outline-emerald-400 outline-dashed' : 'opacity-45') : '';
                          const conteudo = c ? (
                            <div className={`relative rounded-lg px-2 py-1.5 ring-inset transition-transform ${c.choque ? 'ring-2 ring-red-500' : 'ring-1'} ${editavel ? 'hover:scale-[1.04]' : ''} ${c.cor} ${destaque}`} title={c.choque ?? c.detalhe}>
                              {c.choque && <AlertTriangle size={12} className="absolute top-1 right-1 text-red-600" aria-label="Choque" />}
                              <div className="truncate text-[13px] font-semibold">{c.titulo}</div>
                              <div className="truncate text-[11px] font-medium opacity-75">{c.detalhe}</div>
                            </div>
                          ) : (
                            <div className={`flex h-[46px] items-center justify-center rounded-lg border border-dashed border-slate-200 text-[11px] text-slate-300 ${destaque}`}>vago</div>
                          );
                          return (
                            <td key={col} className="p-1.5 text-center align-middle">
                              {editavel ? (
                                <button type="button" className="block w-full cursor-pointer" onClick={() => clicar(t.nome, col, hora)} aria-pressed={sel} aria-label={`${t.nome}, ${col}, ${hora}`}>
                                  {conteudo}
                                </button>
                              ) : conteudo}
                            </td>
                          );
                        })}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          );
        })}
      </div>
    </div>
  );
}

/** Tela cheia usada para exibir uma grade (gerada ou do histórico). */
export function GradeModal({ titulo, subtitulo, icone, acoes, onClose, children }: {
  titulo: string;
  subtitulo?: ReactNode;
  icone?: ReactNode;
  acoes?: ReactNode;
  onClose: () => void;
  children: ReactNode;
}) {
  const fechar = useRef(onClose);
  useEffect(() => { fechar.current = onClose; });

  useEffect(() => {
    // Esc fecha, a menos que um diálogo (ex.: confirmação) esteja aberto por cima.
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && !document.querySelector('[role="dialog"][aria-labelledby]') && fechar.current();
    document.addEventListener('keydown', onKey);
    const overflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = overflow;
    };
  }, []);

  return createPortal(
    <div className="print-root fixed inset-0 z-50 flex bg-slate-950/60 backdrop-blur-sm animate-fade-in" role="dialog" aria-modal="true" aria-label={titulo}>
      <div className="flex h-full w-full flex-col bg-canvas">
        <div className="no-print z-10 flex shrink-0 flex-wrap items-center justify-between gap-4 border-b border-slate-200/70 bg-surface/80 px-4 py-4 backdrop-blur-xl sm:px-8">
          <div className="flex min-w-0 items-center gap-4">
            {icone}
            <div className="min-w-0">
              <h2 className="truncate text-xl font-semibold text-slate-900 sm:text-2xl">{titulo}</h2>
              {subtitulo && <div className="text-sm text-slate-500">{subtitulo}</div>}
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {acoes}
            <Button variant="ghost" icon={X} onClick={onClose}>Fechar</Button>
          </div>
        </div>
        <div className="print-scroll flex-1 overflow-y-auto p-4 sm:p-8">
          {children}
        </div>
      </div>
    </div>,
    document.body,
  );
}
