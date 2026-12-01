import { useCallback, useEffect, useState } from 'react';

import { ServicosApp } from '../model/servicos';
import { Usuario } from '../model/types';
import { useServicos } from './appContext';

export function usePerfilViewModel(servicosInjetados?: ServicosApp) {
  const servicos = servicosInjetados ?? useServicos();
  const [usuario, setUsuario] = useState<Usuario | null>(null);
  const [pronto, setPronto] = useState(false);

  const carregar = useCallback(async () => {
    const u = await servicos.repo.obterUsuario();
    setUsuario(u);
    setPronto(true);
  }, [servicos]);

  useEffect(() => {
    void carregar();
  }, [carregar]);

  const salvar = useCallback(
    async (dados: Usuario) => {
      await servicos.repo.salvarUsuario(dados);
      setUsuario(dados);
      servicos.mudancas.notificar();
    },
    [servicos],
  );

  return {
    usuario,
    pronto,
    carregar,
    salvar,
  };
}
