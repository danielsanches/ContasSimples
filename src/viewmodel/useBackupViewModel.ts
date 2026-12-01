import { useCallback, useEffect, useState } from 'react';

import { EstadoBackupAuto } from '../model/backupAutomatico';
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
  const [auto, setAuto] = useState<EstadoBackupAuto | null>(null);

  const carregarAuto = useCallback(async () => {
    if (!servicos.automatico) return;
    const estado = await servicos.automatico.estado();
    setAuto(estado);
  }, [servicos]);

  useEffect(() => {
    void carregarAuto();
  }, [carregarAuto]);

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

  const ativarAutomatico = useCallback(
    (uri: string, nome: string) =>
      executar(async () => {
        if (!servicos.automatico) return;
        await servicos.automatico.definirPasta(uri, nome);
        await servicos.automatico.executar();
        await carregarAuto();
      }),
    [executar, servicos, carregarAuto],
  );

  const executarAutomaticoAgora = useCallback(
    () =>
      executar(async () => {
        if (!servicos.automatico) return;
        await servicos.automatico.executar();
        await carregarAuto();
      }),
    [executar, servicos, carregarAuto],
  );

  const desativarAutomatico = useCallback(
    () =>
      executar(async () => {
        if (!servicos.automatico) return;
        await servicos.automatico.desativar();
        await carregarAuto();
      }),
    [executar, servicos, carregarAuto],
  );

  return {
    ocupado,
    auto,
    automaticoDisponivel: servicos.automatico != null,
    gerarNomeArquivo: gerarNomeArquivoBackup,
    executar,
    exportarJson,
    restaurarJson,
    ativarAutomatico,
    executarAutomaticoAgora,
    desativarAutomatico,
  };
}
