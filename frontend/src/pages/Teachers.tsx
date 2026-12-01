import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { BookOpen, CalendarDays, Clock, Info, Pencil, Plus, Star, Trash2, UserPlus, Users, X } from 'lucide-react';
import { Alert, Avatar, Badge, Button, EmptyState, IconButton, Modal, PageHeader, QuickAdd, SearchInput, Select, Tabs, TileButton, quickAddInputClass } from '../components/ui';
import { api, DIAS, mensagemDeErro, parseRestricoes, plural } from '../lib/api';
import { useDialogs } from '../lib/dialogs';
import { useAction, useSchool } from '../lib/hooks';
import type { Restricao, Subject, Teacher } from '../lib/types';

export default function Teachers() {
  const { school } = useSchool();
  const { confirm, prompt, toast } = useDialogs();
  const schoolId = school?.id;
  const horarios = school?.horarios ?? [];

  const [teachers, setTeachers] = useState<Teacher[] | null>(null);
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [nome, setNome] = useState('');
  const [busca, setBusca] = useState('');
  const [error, setError] = useState('');

  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [aba, setAba] = useState<'materias' | 'restricoes'>('materias');
  const [subjectToAdd, setSubjectToAdd] = useState('');

  const selected = teachers?.find(t => t.id === selectedId) ?? null;
  const restList = parseRestricoes(selected?.restrictions);
  const prefList = parseRestricoes(selected?.preferencias);
  // "Pincel" da grade de horários: o clique marca bloqueio ou preferência.
  const [pincel, setPincel] = useState<'bloquear' | 'preferir'>('bloquear');

  const fetchTeachers = useCallback(() => {
    if (!schoolId) return;
    api<Teacher[]>(`/schools/${schoolId}/teachers`).then(setTeachers).catch(e => setError(mensagemDeErro(e)));
  }, [schoolId]);

  useEffect(() => {
    if (!schoolId) return;
    fetchTeachers();
    api<Subject[]>(`/schools/${schoolId}/subjects`).then(setSubjects).catch(() => {});
  }, [schoolId, fetchTeachers]);

  const run = useAction(fetchTeachers);

  const handleCreate = () => {
    if (!nome.trim()) return;
    run(() => api(`/schools/${schoolId}/teachers`, { method: 'POST', json: { name: nome, restrictions: [] } }), 'Professor adicionado.');
    setNome('');
  };

  const linkSubject = () => {
    if (!selected || !subjectToAdd) return;
    run(() => api(`/teachers/${selected.id}/subjects/${subjectToAdd}`, { method: 'POST' }));
    setSubjectToAdd('');
  };

  const unlinkSubject = (subjectId: string) =>
    selected && run(() => api(`/teachers/${selected.id}/subjects/${subjectId}`, { method: 'DELETE' }));

  const saveHorarios = async (restricoes: Restricao[], preferencias: Restricao[]) => {
    if (!selected) return;
    // Atualização otimista para o clique na grade parecer instantâneo
    setTeachers(ts => ts?.map(t => (t.id === selected.id ? { ...t, restrictions: JSON.stringify(restricoes), preferencias: JSON.stringify(preferencias) } : t)) ?? null);
    try {
      await api(`/teachers/${selected.id}/restrictions`, { method: 'PUT', json: { restrictions: restricoes, preferencias } });
    } catch (e) {
      toast(mensagemDeErro(e), 'error');
      fetchTeachers();
    }
  };
  const saveRestrictions = (list: Restricao[]) => saveHorarios(list, prefList);

  const tem = (lista: Restricao[], dia: string, hora: string) => lista.some(r => r.dia === dia && r.hora === hora);
  const isBlocked = (dia: string, hora: string) => tem(restList, dia, hora);
  const isPreferred = (dia: string, hora: string) => tem(prefList, dia, hora);

  /**
   * Marca as células com o pincel atual; se todas já estão marcadas, volta para "livre".
   * Numa linha/coluna inteira, não mexe nas células que já têm a outra marcação.
   */
  const marcar = (todas: Restricao[], linha = false) => {
    const alvo = pincel === 'bloquear' ? restList : prefList;
    const outra = pincel === 'bloquear' ? prefList : restList;
    const celulas = linha ? todas.filter(c => !tem(outra, c.dia, c.hora)) : todas;
    const fora = (r: Restricao) => !tem(celulas, r.dia, r.hora);
    const novaAlvo = celulas.every(c => tem(alvo, c.dia, c.hora)) ? alvo.filter(fora) : [...alvo.filter(fora), ...celulas];
    const novaOutra = outra.filter(fora);
    if (pincel === 'bloquear') saveHorarios(novaAlvo, novaOutra);
    else saveHorarios(novaOutra, novaAlvo);
  };
  const toggle = (dia: string, hora: string) => marcar([{ dia, hora }]);
  const toggleDia = (dia: string) => marcar(horarios.map(hora => ({ dia, hora })), true);
  const toggleHora = (hora: string) => marcar(DIAS.map(dia => ({ dia, hora })), true);
  const outras = restList.filter(r => !horarios.includes(r.hora));

  const handleRename = async () => {
    if (!selected) return;
    const r = await prompt({ title: 'Renomear professor', fields: [{ name: 'nome', label: 'Nome', value: selected.name }] });
    if (r && r.nome !== selected.name) run(() => api(`/teachers/${selected.id}`, { method: 'PUT', json: { name: r.nome } }), 'Nome atualizado.');
  };

  const handleDelete = async () => {
    if (!selected) return;
    const ok = await confirm({
      title: `Excluir ${selected.name}?`,
      message: 'Todas as aulas atribuídas a este professor nas turmas também serão removidas.',
      confirmLabel: 'Excluir professor',
      danger: true,
    });
    if (!ok) return;
    setSelectedId(null);
    run(() => api(`/teachers/${selected.id}`, { method: 'DELETE' }), 'Professor excluído.');
  };

  const livresDe = (t: Teacher) => DIAS.length * horarios.length - parseRestricoes(t.restrictions).filter(r => horarios.includes(r.hora)).length;
  const filtrados = teachers?.filter(t => t.name.toLowerCase().includes(busca.trim().toLowerCase()));

  return (
    <>
      <PageHeader
        title="Professores"
        description="Cadastre o corpo docente, as disciplinas de cada um e os horários em que não podem dar aula."
        actions={teachers && teachers.length > 6 && <SearchInput value={busca} onChange={setBusca} placeholder="Buscar professor..." />}
      />
      {error && <Alert tone="error" className="mb-6">{error}</Alert>}

      <QuickAdd onSubmit={handleCreate}>
        <input value={nome} onChange={e => setNome(e.target.value)} placeholder="Nome do professor..." aria-label="Nome do professor" className={quickAddInputClass} />
        <Button type="submit" size="lg" icon={UserPlus} disabled={!nome.trim()}>Adicionar</Button>
      </QuickAdd>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
        {filtrados?.map(t => {
          const nRest = parseRestricoes(t.restrictions).length;
          const livres = livresDe(t);
          const sobrecarga = horarios.length > 0 && t.totalAulas > livres;
          return (
            <TileButton key={t.id} warning={sobrecarga} onClick={() => { setSelectedId(t.id); setAba('materias'); }}>
              <div className="flex w-full items-center gap-3">
                <Avatar name={t.name} />
                <div className="min-w-0">
                  <h3 className="truncate font-semibold text-slate-900" title={t.name}>{t.name}</h3>
                  <p className="truncate font-mono text-[11px] text-slate-500">{t.subjects.map(s => s.sigla).join(' · ') || 'Sem disciplinas'}</p>
                </div>
              </div>
              <div className="mt-4 w-full">
                <div className="mb-1.5 flex items-baseline justify-between text-xs">
                  <span className="text-slate-500">Carga semanal</span>
                  <span className={`font-mono ${sobrecarga ? 'font-semibold text-red-600' : 'text-slate-700'}`} title={sobrecarga ? 'Mais aulas do que horários disponíveis!' : 'Aulas / horários livres'}>
                    {t.totalAulas}<span className="text-slate-400">/{horarios.length ? livres : '?'}</span>
                  </span>
                </div>
                <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-100" aria-hidden>
                  <div
                    className={`h-full rounded-full ${sobrecarga ? 'bg-red-500' : 'bg-linear-to-r from-brand-400 to-brand-600'}`}
                    style={{ width: `${livres > 0 ? Math.min(100, (t.totalAulas / livres) * 100) : 0}%` }}
                  />
                </div>
                <div className="mt-3 flex items-center gap-1.5 text-xs">
                  {nRest > 0
                    ? <Badge tone="amber"><Clock size={12} /> {plural(nRest, 'restrição', 'restrições')}</Badge>
                    : <Badge tone="emerald"><CalendarDays size={12} /> Disponível sempre</Badge>}
                  {parseRestricoes(t.preferencias).length > 0 && <Badge tone="brand"><Star size={12} /> Tem preferências</Badge>}
                </div>
              </div>
            </TileButton>
          );
        })}
        {teachers?.length === 0 && (
          <EmptyState icon={Users} title="Nenhum professor cadastrado" description="Adicione o primeiro professor no campo acima." />
        )}
        {teachers && teachers.length > 0 && filtrados?.length === 0 && (
          <EmptyState icon={Users} title="Nenhum resultado" description={`Nenhum professor com "${busca}".`} />
        )}
      </div>

      {selected && (
        <Modal
          size="lg"
          title={selected.name}
          subtitle={`${plural(selected.totalAulas, 'aula semanal', 'aulas semanais')} atribuídas`}
          icon={<Avatar name={selected.name} size="lg" />}
          headerActions={
            <>
              <IconButton icon={Pencil} label="Renomear" onClick={handleRename} />
              <IconButton icon={Trash2} label="Excluir professor" tone="danger" onClick={handleDelete} />
            </>
          }
          footer={<Button variant="secondary" onClick={() => setSelectedId(null)}>Concluído</Button>}
          onClose={() => setSelectedId(null)}
        >
          <div className="px-6 pt-5">
            <Tabs
              value={aba}
              onChange={setAba}
              tabs={[
                { value: 'materias', label: 'Disciplinas', icon: BookOpen, count: selected.subjects.length },
                { value: 'restricoes', label: 'Horários', icon: Clock, count: restList.length + prefList.length },
              ]}
            />
          </div>

          <div className="min-h-[320px] p-6">
            {aba === 'materias' && (
              <div className="animate-fade-in space-y-4">
                <form className="flex gap-2" onSubmit={e => { e.preventDefault(); linkSubject(); }}>
                  <Select value={subjectToAdd} onChange={e => setSubjectToAdd(e.target.value)} aria-label="Disciplina para vincular">
                    <option value="">Selecione uma disciplina para vincular...</option>
                    {subjects.filter(s => !selected.subjects.some(ts => ts.id === s.id)).map(s => (
                      <option key={s.id} value={s.id}>{s.name} ({s.sigla})</option>
                    ))}
                  </Select>
                  <Button type="submit" icon={Plus} disabled={!subjectToAdd}>Vincular</Button>
                </form>

                <ul className="space-y-2">
                  {selected.subjects.map(s => (
                    <li key={s.id} className="flex items-center justify-between rounded-xl bg-surface p-3 pl-4 ring-1 ring-slate-200">
                      <div className="flex items-center gap-3">
                        <Badge tone="brand">{s.sigla}</Badge>
                        <span className="font-medium text-slate-700">{s.name}</span>
                      </div>
                      <IconButton icon={Trash2} label="Desvincular disciplina" tone="danger" onClick={() => unlinkSubject(s.id)} />
                    </li>
                  ))}
                </ul>
                {selected.subjects.length === 0 && (
                  <EmptyState
                    icon={BookOpen}
                    title="Nenhuma disciplina vinculada"
                    description={subjects.length === 0 ? 'Cadastre disciplinas primeiro na tela Disciplinas.' : 'Vincule acima, ou atribua aulas na tela de Turmas (o vínculo é criado automaticamente).'}
                  />
                )}
              </div>
            )}

            {aba === 'restricoes' && (
              <div className="animate-fade-in space-y-5">
                <div>
                  <Tabs
                    value={pincel}
                    onChange={setPincel}
                    tabs={[
                      { value: 'bloquear', label: 'Bloqueios', icon: X, count: restList.length },
                      { value: 'preferir', label: 'Preferências', icon: Star, count: prefList.length },
                    ]}
                  />
                </div>
                <Alert tone={pincel === 'bloquear' ? 'warning' : 'info'}>
                  {pincel === 'bloquear'
                    ? <>Clique nos horários em que <strong>{selected.name}</strong> <strong>não pode</strong> dar aula. O gerador nunca coloca aula nesses horários.</>
                    : <>Clique nos horários em que <strong>{selected.name}</strong> <strong>prefere</strong> dar aula. O gerador tenta encaixar as aulas nesses horários, sem garantia.</>}
                  {' '}Clique no dia ou no horário para marcar a linha/coluna inteira.
                  Os horários são configurados em <Link to="../generate" className="font-semibold underline">Gerar nova grade</Link>.
                </Alert>

                <div className="overflow-x-auto rounded-2xl border border-slate-200/80">
                  <table className="w-full table-fixed border-collapse text-sm">
                    <thead>
                      <tr className="bg-slate-50">
                        <th className="w-16 p-2 text-left text-[10px] font-semibold text-slate-400 uppercase sm:w-32 sm:p-3 sm:text-xs">Horário</th>
                        {DIAS.map(d => (
                          <th key={d} className="border-l border-slate-200 p-1 sm:p-1.5">
                            <button onClick={() => toggleDia(d)} className="w-full rounded-md px-0.5 py-1.5 text-[10px] font-bold text-slate-500 uppercase hover:bg-slate-100 hover:text-slate-900 sm:px-2 sm:text-xs" title={`Marcar/desmarcar ${d} inteira`}>
                              <span className="sm:hidden">{d.slice(0, 3)}</span><span className="hidden sm:inline">{d}</span>
                            </button>
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {horarios.map(h => (
                        <tr key={h} className="border-t border-slate-200">
                          <td className="p-1 sm:p-1.5">
                            <button onClick={() => toggleHora(h)} className="w-full rounded-md px-1 py-1.5 text-left text-[10px] leading-tight font-semibold text-slate-600 hover:bg-slate-100 hover:text-slate-900 sm:px-2 sm:text-sm sm:whitespace-nowrap" title={`Marcar/desmarcar ${h} em todos os dias`}>
                              {h}
                            </button>
                          </td>
                          {DIAS.map(d => {
                            const b = isBlocked(d, h);
                            const pr = !b && isPreferred(d, h);
                            return (
                              <td key={d} className="border-l border-slate-200 p-1 sm:p-1.5">
                                <button
                                  onClick={() => toggle(d, h)}
                                  aria-pressed={b || pr}
                                  aria-label={`${d} ${h}: ${b ? 'bloqueado' : pr ? 'preferido' : 'livre'}`}
                                  className={`flex h-10 w-full items-center justify-center gap-1 rounded-lg text-xs font-medium transition-all active:scale-95 ${
                                    b ? 'bg-linear-to-b from-amber-400 to-amber-500 text-white shadow-[inset_0_1px_0_rgb(255_255_255/0.3)] hover:to-amber-600'
                                      : pr ? 'bg-linear-to-b from-brand-500 to-brand-600 text-white shadow-[inset_0_1px_0_rgb(255_255_255/0.3)] hover:to-brand-500'
                                      : 'bg-emerald-50 text-emerald-700 ring-1 ring-inset ring-emerald-200/60 hover:bg-emerald-100'}`}
                                >
                                  {b ? <><X size={14} /><span className="hidden sm:inline">Bloqueado</span></>
                                    : pr ? <><Star size={13} /><span className="hidden sm:inline">Preferido</span></>
                                    : <span className="hidden sm:inline">Livre</span>}
                                </button>
                              </td>
                            );
                          })}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                {outras.length > 0 && (
                  <div>
                    <h4 className="mb-2 flex items-center gap-1.5 text-sm font-semibold text-slate-700">
                      <Info size={16} className="text-slate-400" /> Restrições em horários que não existem mais (ignoradas pelo gerador)
                    </h4>
                    <div className="flex flex-wrap gap-2">
                      {outras.map(r => (
                        <span key={`${r.dia}|${r.hora}`} className="inline-flex items-center gap-1 rounded-lg bg-slate-100 py-1 pr-1 pl-3 text-xs font-semibold text-slate-600">
                          {r.dia} · {r.hora}
                          <button onClick={() => saveRestrictions(restList.filter(o => o !== r))} className="rounded p-1 hover:bg-slate-200 hover:text-red-600" aria-label="Remover restrição"><X size={14} /></button>
                        </span>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        </Modal>
      )}
    </>
  );
}
