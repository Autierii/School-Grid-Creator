import { useEffect, useState } from 'react';

export type Tema = 'claro' | 'escuro' | 'sistema';

const media = () => window.matchMedia('(prefers-color-scheme: dark)');

function aplicar(tema: Tema) {
  const escuro = tema === 'escuro' || (tema === 'sistema' && media().matches);
  document.documentElement.classList.toggle('dark', escuro);
}

function lerTema(): Tema {
  try {
    const t = localStorage.getItem('tema');
    return t === 'claro' || t === 'escuro' ? t : 'sistema';
  } catch {
    return 'sistema';
  }
}

/** Tema escolhido (claro/escuro/sistema), salvo no navegador. */
export function useTema() {
  const [tema, setTema] = useState<Tema>(lerTema);

  useEffect(() => {
    aplicar(tema);
    try {
      if (tema === 'sistema') localStorage.removeItem('tema');
      else localStorage.setItem('tema', tema);
    } catch { /* modo privado: só não lembra */ }
    if (tema !== 'sistema') return;
    const mq = media();
    const onChange = () => aplicar('sistema');
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, [tema]);

  return [tema, setTema] as const;
}
