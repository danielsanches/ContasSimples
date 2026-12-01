import { useCallback, useState } from 'react';

import { ServicosApp } from '../model/servicos';
import { useServicos } from './appContext';

export function gerarNomeArquivoBackup(agora: Date = new Date()): string {
  const d = (v: number) => String(v).padStart(2, '0');
  return `backup-contas-${agora.getFullYear()}${d(agora.getMonth() + 1)}${d(
    agora.getDate(),
  )}-${d(agora.getHours())}${d(agora.getMinutes())}${d(agora.getSeconds())}.json`;
}

export function useBackupViewModel(servicosInjetados?: ServicosApp) {
  const servicos = servicosInjetados ?? useServicos();
  const [ocupado, setOcupado] = useState(false);

  const executar = useCallback(async <T,>(acao: () => Promise<T>): Promise<T> => {
    setOcupado(true);
    try {
      return await acao();
    } finally {
      setOcupado(false);
    }
  }, []);

  const exportarJson = useCallback(
    () => executar(() => servicos.backup.exportar()),
    [executar, servicos],
  );

  const restaurarJson = useCallback(
    (json: string) =>
      executar(async () => {
        await servicos.backup.restaurar(json);
        servicos.mudancas.notificar();
      }),
    [executar, servicos],
  );

  return {
    ocupado,
    gerarNomeArquivo: gerarNomeArquivoBackup,
    executar,
    exportarJson,
    restaurarJson,
  };
}
