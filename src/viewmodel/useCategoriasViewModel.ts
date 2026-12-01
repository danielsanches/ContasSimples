import { useCallback, useState } from 'react';

import { ServicosApp } from '../model/servicos';
import { Categoria, TipoCategoria } from '../model/types';
import { useRecarregarAoMudar, useServicos } from './appContext';

export function useCategoriasViewModel(servicosInjetados?: ServicosApp) {
  const servicos = servicosInjetados ?? useServicos();
  const [tipo, setTipo] = useState<TipoCategoria>(TipoCategoria.Despesa);
  const [pais, setPais] = useState<Categoria[]>([]);
  const [arquivadas, setArquivadas] = useState<Categoria[]>([]);
  const [excluiveis, setExcluiveis] = useState<Set<number>>(new Set());

  const carregar = useCallback(async () => {
    const [listaPais, listaArq, exc] = await Promise.all([
      servicos.repo.listarCategorias(tipo),
      servicos.repo.listarCategoriasArquivadas(tipo),
      servicos.repo.categoriasExcluiveis(),
    ]);
    setPais(listaPais);
    setArquivadas(listaArq);
    setExcluiveis(exc);
  }, [servicos, tipo]);

  useRecarregarAoMudar(servicos, carregar);

  const salvar = useCallback(
    async (categoria: Categoria) => {
      await servicos.repo.salvarCategoria(categoria);
      servicos.mudancas.notificar();
    },
    [servicos],
  );

  const arquivar = useCallback(
    async (id: number) => {
      await servicos.repo.arquivarCategoria(id);
      servicos.mudancas.notificar();
    },
    [servicos],
  );

  const reativar = useCallback(
    async (id: number) => {
      await servicos.repo.reativarCategoria(id);
      servicos.mudancas.notificar();
    },
    [servicos],
  );

  const excluir = useCallback(
    async (id: number) => {
      await servicos.repo.excluirCategoria(id);
      servicos.mudancas.notificar();
    },
    [servicos],
  );

  return {
    tipo,
    pais,
    arquivadas,
    excluiveis,
    carregar,
    definirTipo: setTipo,
    salvar,
    arquivar,
    reativar,
    excluir,
  };
}
