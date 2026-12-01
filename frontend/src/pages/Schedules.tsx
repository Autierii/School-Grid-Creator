import { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { CalendarClock, Eye, LayoutGrid, Pencil, Save, Trash2, Wand2 } from 'lucide-react';
import { GradeModal, GradeView } from '../components/GradeView';
import { Alert, Badge, Button, EmptyState, IconBadge, IconButton, PageHeader } from '../components/ui';
import { api, mensagemDeErro } from '../lib/api';
import { useDialogs } from '../lib/dialogs';
import { useAction, useBloqueios, useSchool } from '../lib/hooks';
import type { Grade, Schedule } from '../lib/types';

const dataHora = (iso: string) =>
  new Date(iso).toLocaleString('pt-BR', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' });

export default function Schedules() {
  const { school } = useSchool();
  const { confirm, prompt, toast } = useDialogs();
  const navigate = useNavigate();
  const schoolId = school?.id;

  const [schedules, setSchedules] = useState<Schedule[] | null>(null);
  const [selected, setSelected] = useState<{ id: string; name: string; grade: Grade; alterada?: boolean } | null>(null);
  const [salvando, setSalvando] = useState(false);
  const [error, setError] = useState('');
  const bloqueios = useBloqueios(schoolId);

  const fetchSchedules = useCallback(() => {
    if (!schoolId) return;
    api<Schedule[]>(`/schools/${schoolId}/schedules`).then(setSchedules).catch(e => setError(mensagemDeErro(e)));
  }, [schoolId]);

  useEffect(fetchSchedules, [fetchSchedules]);

  const run = useAction(fetchSchedules);

  const handleDelete = async (s: Schedule) => {
    const ok = await confirm({ title: `Excluir "${s.name}"?`, message: 'A grade será removida do histórico.', confirmLabel: 'Excluir', danger: true });
    if (ok) run(() => api(`/schedules/${s.id}`, { method: 'DELETE' }), 'Grade excluída.');
  };

  const handleRename = async (s: Schedule) => {
    const r = await prompt({ title: 'Renomear grade', fields: [{ name: 'nome', label: 'Nome', value: s.name }] });
    if (r && r.nome !== s.name) run(() => api(`/schedules/${s.id}`, { method: 'PUT', json: { name: r.nome } }), 'Grade renomeada.');
  };

  const handleView = (s: Schedule) => {
    try {
      setSelected({ id: s.id, name: s.name, grade: JSON.parse(s.data) });
    } catch {
      toast('Os dados desta grade estão corrompidos.', 'error');
    }
  };

  const handleSalvarAjustes = async () => {
    if (!selected) return;
    setSalvando(true);
    try {
      await api(`/schedules/${selected.id}`, { method: 'PUT', json: { data: JSON.stringify(selected.grade) } });
      setSelected({ ...selected, alterada: false });
      fetchSchedules();
      toast('Ajustes salvos.');
    } catch (e) {
      toast(mensagemDeErro(e), 'error');
    }
    setSalvando(false);
  };

  const fecharGrade = async () => {
    if (selected?.alterada) {
      const ok = await confirm({ title: 'Descartar ajustes?', message: 'Você trocou aulas de lugar e não salvou.', confirmLabel: 'Descartar', danger: true });
      if (!ok) return;
    }
    setSelected(null);
  };

  const turmasDa = (s: Schedule) => {
    try {
      return Object.keys(JSON.parse(s.data)).length;
    } catch {
      return 0;
    }
  };

  return (
    <>
      <PageHeader title="Histórico de grades" description="Grades salvas: visualize, exporte para o Excel ou imprima quando quiser." />
      {error && <Alert tone="error" className="mb-6">{error}</Alert>}

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
        {schedules?.map(s => (
          <div key={s.id} className="group flex flex-col rounded-2xl border border-slate-200/80 bg-surface p-5 shadow-[0_1px_2px_rgb(0_0_0/0.04)] transition-all duration-200 hover:-translate-y-0.5 hover:border-brand-300 hover:shadow-[0_12px_32px_-12px_rgb(0_0_0/0.15)]">
            <div className="flex items-start justify-between gap-2">
              <IconBadge icon={CalendarClock} />
              <div className="flex">
                <IconButton icon={Pencil} label="Renomear" onClick={() => handleRename(s)} />
                <IconButton icon={Trash2} label="Excluir do histórico" tone="danger" onClick={() => handleDelete(s)} />
              </div>
            </div>
            <h2 className="mt-4 line-clamp-2 font-semibold text-slate-900">{s.name}</h2>
            <div className="mt-2 flex flex-wrap items-center gap-2 text-xs text-slate-500">
              <span className="font-mono">{dataHora(s.createdAt)}</span>
              <Badge>{turmasDa(s)} turmas</Badge>
            </div>
            <Button variant="secondary" icon={Eye} className="mt-5 w-full" onClick={() => handleView(s)}>Abrir grade</Button>
          </div>
        ))}
        {schedules?.length === 0 && (
          <EmptyState
            icon={CalendarClock}
            title="Nenhuma grade salva"
            description='Gere uma grade e clique em "Salvar grade" para guardá-la aqui.'
            action={<Button icon={Wand2} onClick={() => navigate('../generate')}>Gerar nova grade</Button>}
          />
        )}
      </div>

      {selected && (
        <GradeModal
          titulo={selected.name}
          subtitulo={selected.alterada ? 'Ajustes ainda não salvos' : 'Grade salva no histórico'}
          icone={<IconBadge icon={LayoutGrid} />}
          acoes={selected.alterada && <Button variant="success" icon={Save} loading={salvando} onClick={handleSalvarAjustes}>Salvar ajustes</Button>}
          onClose={fecharGrade}
        >
          <GradeView
            grade={selected.grade}
            nome={selected.name}
            school={school}
            bloqueios={bloqueios}
            onChange={grade => setSelected(s => s && { ...s, grade, alterada: true })}
          />
        </GradeModal>
      )}
    </>
  );
}
