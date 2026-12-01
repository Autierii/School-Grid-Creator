// Identificação deste navegador: só quem tem a chave vê as escolas que criou na lista.
// Não é senha de conta; é um segredo aleatório guardado no navegador.

const CHAVE = 'dono';

function gerar() {
  const bytes = crypto.getRandomValues(new Uint8Array(18));
  return Array.from(bytes, b => b.toString(36).padStart(2, '0')).join('');
}

let emMemoria = '';

/** Chave do dono. Um link com `?dono=...` (de outro aparelho) passa a valer neste navegador. */
export function chaveDoDono() {
  if (emMemoria) return emMemoria;
  const daUrl = new URLSearchParams(location.search).get('dono')?.trim();
  try {
    if (daUrl && daUrl.length >= 16) {
      localStorage.setItem(CHAVE, daUrl);
      history.replaceState(null, '', location.pathname);
    }
    emMemoria = localStorage.getItem(CHAVE) || '';
    if (!emMemoria) {
      emMemoria = gerar();
      localStorage.setItem(CHAVE, emMemoria);
    }
  } catch {
    // Sem armazenamento (modo privado): vale só enquanto a aba estiver aberta.
    emMemoria ||= daUrl && daUrl.length >= 16 ? daUrl : gerar();
  }
  return emMemoria;
}

/** Link que leva as escolas deste navegador para outro aparelho. */
export const linkOutroAparelho = () => `${location.origin}/?dono=${encodeURIComponent(chaveDoDono())}`;
