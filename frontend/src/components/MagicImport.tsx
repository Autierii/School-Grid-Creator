import { useEffect, useState } from 'react';
import { ChevronDown, ExternalLink, ImagePlus, KeyRound, Wand2, X } from 'lucide-react';
import { useParams } from 'react-router-dom';
import { api, ApiError, mensagemDeErro } from '../lib/api';
import { lerAiConfig, salvarAiConfig } from '../lib/aiConfig';
import { Alert, Button, Input } from './ui';

type Resumo = { disciplinas: number; professores: number; turmas: number; atribuicoes: number };

const EXEMPLO = 'O João dá 5 aulas de Matemática no 1º A e 3 no 2º B, e não pode na segunda às 7h. A Maria dá 4 aulas de História no 1º A...';

export default function MagicImport({ onImportComplete }: { onImportComplete: () => void }) {
  const { schoolId } = useParams();
  const [aberto, setAberto] = useState(false);
  const [text, setText] = useState('');
  const [image, setImage] = useState<File | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [resumo, setResumo] = useState<Resumo | null>(null);
  // Mostra o passo a passo para o usuário usar a própria chave (sem chave do site ou limite atingido).
  const [pedirChave, setPedirChave] = useState(false);
  const [chaveDoSite, setChaveDoSite] = useState<boolean | null>(null);
  const [novaChave, setNovaChave] = useState('');
  const temChavePropria = Boolean(lerAiConfig().token);

  useEffect(() => {
    if (!aberto || chaveDoSite !== null) return;
    api<{ chaveDoSite: boolean }>('/ai-status').then(d => setChaveDoSite(d.chaveDoSite)).catch(() => setChaveDoSite(false));
  }, [aberto, chaveDoSite]);

  const handleProcess = async () => {
    const { provider, token } = lerAiConfig();
    if (!token && chaveDoSite === false) {
      setPedirChave(true);
      return;
    }
    if (!text.trim() && !image) {
      setError('Escreva um texto ou envie uma imagem dos horários.');
      return;
    }

    setLoading(true);
    setError('');
    setResumo(null);
    try {
      const formData = new FormData();
      formData.append('provider', provider);
      if (token) formData.append('token', token);
      if (text.trim()) formData.append('text', text);
      if (image) formData.append('image', image);

      const data = await api<Resumo>(`/schools/${schoolId}/ai-import`, { method: 'POST', body: formData });
      setResumo(data);
      setText('');
      setImage(null);
      onImportComplete();
    } catch (err) {
      if (err instanceof ApiError && ['LIMITE_SITE', 'SEM_CHAVE'].includes(err.data?.codigo)) setPedirChave(true);
      else setError(mensagemDeErro(err));
    }
    setLoading(false);
  };

  const salvarChaveETentar = () => {
    try {
      salvarAiConfig('gemini', novaChave);
    } catch {
      setError('Não foi possível salvar a chave neste navegador (modo privado?).');
      return;
    }
    setNovaChave('');
    setPedirChave(false);
    handleProcess();
  };

  return (
    <div className="relative mb-8 overflow-hidden rounded-2xl border border-violet-200/80 bg-linear-to-br from-violet-50 via-surface to-fuchsia-50 shadow-[0_1px_2px_rgb(0_0_0/0.04)]">
      <div className="pointer-events-none absolute -top-24 right-10 size-56 rounded-full bg-fuchsia-400/15 blur-3xl" />
      <button onClick={() => setAberto(!aberto)} aria-expanded={aberto} className="relative flex w-full items-center gap-4 p-5 text-left">
        <div className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-linear-to-br from-violet-500 via-fuchsia-500 to-pink-500 text-white shadow-[inset_0_1px_0_rgb(255_255_255/0.3),0_6px_20px_-6px_var(--color-fuchsia-500)]">
          <Wand2 size={20} />
        </div>
        <div className="min-w-0 flex-1">
          <h2 className="flex items-center gap-2 font-semibold text-slate-900">Importação Mágica com IA <span className="rounded-full bg-linear-to-r from-violet-500 to-fuchsia-500 px-2 py-0.5 text-[10px] font-semibold tracking-wide text-white uppercase">IA</span></h2>
          <p className="text-sm text-slate-500">Cole um texto ou envie a foto de uma tabela e a IA cadastra professores, disciplinas, turmas e restrições.</p>
        </div>
        <ChevronDown size={20} className={`shrink-0 text-slate-400 transition-transform ${aberto ? 'rotate-180' : ''}`} />
      </button>

      {aberto && (
        <div className="relative animate-fade-in px-5 pb-5">
          <div className="flex flex-col gap-3 md:flex-row">
            <textarea
              placeholder={`Ex.: ${EXEMPLO}`}
              value={text}
              onChange={e => setText(e.target.value)}
              aria-label="Texto com os dados da escola"
              className="h-36 flex-1 resize-y rounded-xl border border-violet-200 bg-surface p-4 text-sm text-slate-900 placeholder:text-slate-400 focus:border-violet-500 focus:ring-4 focus:ring-violet-500/15 focus:outline-none"
            />
            <div className="flex w-full flex-col gap-3 md:w-64">
              <label className="flex h-full min-h-14 min-w-0 cursor-pointer flex-col items-center justify-center gap-1 rounded-xl border-2 border-dashed border-violet-200 bg-surface p-3 text-sm text-slate-500 transition-colors hover:border-violet-400 hover:text-violet-700">
                <ImagePlus size={22} className="shrink-0" />
                <span className="flex max-w-full items-center gap-1">
                  <span className="truncate">{image ? image.name : 'Enviar imagem'}</span>
                  {image && (
                    <button onClick={e => { e.preventDefault(); setImage(null); }} className="shrink-0 rounded p-0.5 hover:text-red-600" aria-label="Remover imagem"><X size={14} /></button>
                  )}
                </span>
                <input type="file" accept="image/*" className="sr-only" onChange={e => { setImage(e.target.files?.[0] || null); e.target.value = ''; }} />
              </label>
              <Button variant="magic" size="lg" icon={Wand2} loading={loading} onClick={handleProcess}>
                {loading ? 'Extraindo...' : 'Processar dados'}
              </Button>
            </div>
          </div>
          <p className="mt-2 text-xs text-slate-500">
            {temChavePropria ? 'Usando a sua chave de API (Configurações de IA).' : chaveDoSite ? 'Usando a IA gratuita do site (Gemini). Não precisa configurar nada.' : null}
          </p>
          {pedirChave && (
            <Alert tone="warning" title={chaveDoSite ? 'A IA gratuita do site atingiu o limite por agora' : 'Falta configurar a IA'} className="mt-4">
              <p>Dá para continuar agora com uma chave gratuita do Google Gemini, sua. Leva um minuto:</p>
              <ol className="mt-2 list-decimal space-y-1 pl-5">
                <li>Abra o <a href="https://aistudio.google.com/apikey" target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 font-medium underline underline-offset-2">Google AI Studio <ExternalLink size={12} /></a> e entre com sua conta Google.</li>
                <li>Clique em <strong>Create API key</strong> (Criar chave de API) e aceite os termos, se pedir.</li>
                <li>Copie a chave (começa com <code>AIza</code>), cole aqui embaixo e clique em <strong>Salvar e processar</strong>.</li>
              </ol>
              <div className="mt-3 flex flex-col gap-2 sm:flex-row">
                <div className="relative flex-1">
                  <KeyRound size={16} className="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 text-slate-400" />
                  <Input type="password" autoComplete="off" value={novaChave} onChange={e => setNovaChave(e.target.value)} placeholder="Cole sua chave do Gemini..." aria-label="Sua chave do Gemini" className="pl-10" />
                </div>
                <Button variant="magic" icon={Wand2} disabled={!novaChave.trim()} loading={loading} onClick={salvarChaveETentar}>Salvar e processar</Button>
              </div>
              <p className="mt-2 text-xs opacity-80">A chave é gratuita, fica salva só neste navegador e dá para trocar depois em "Configurações de IA".</p>
            </Alert>
          )}
          {error && <Alert tone="error" className="mt-4">{error}</Alert>}
          {resumo && (
            <Alert tone="success" title="Importação concluída" className="mt-4">
              {resumo.professores} professor(es), {resumo.disciplinas} disciplina(s) e {resumo.turmas} turma(s) novos; {resumo.atribuicoes} atribuição(ões) de aulas.
              Confira os dados abaixo e nas telas de Professores e Disciplinas.
            </Alert>
          )}
        </div>
      )}
    </div>
  );
}
