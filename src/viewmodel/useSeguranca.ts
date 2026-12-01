import { useCallback, useEffect, useState } from 'react';
import { AppState } from 'react-native';

import { EstadoSeguranca, SegurancaServico } from '../model/seguranca';

export function useSeguranca(servico: SegurancaServico | null) {
  const [estado, setEstado] = useState<EstadoSeguranca>(
    servico?.estado ?? { ativo: false, bloqueado: false, plataformaSuportada: false },
  );

  useEffect(() => {
    if (!servico) return;
    setEstado(servico.estado);
    const desassinar = servico.assinar(setEstado);
    const subApp = AppState.addEventListener('change', (next) => {
      if (next === 'background' || next === 'inactive') {
        servico.aoIrParaSegundoPlano();
      } else if (next === 'active') {
        servico.aoVoltar();
      }
    });
    return () => {
      desassinar();
      subApp.remove();
    };
  }, [servico]);

  const ativar = useCallback(async () => {
    if (!servico) return 'Segurança indisponível.';
    return servico.ativar();
  }, [servico]);

  const desativar = useCallback(async () => {
    if (!servico) return 'Segurança indisponível.';
    return servico.desativar();
  }, [servico]);

  const desbloquear = useCallback(async () => {
    if (!servico) return true;
    return servico.desbloquear();
  }, [servico]);

  return {
    ...estado,
    ativar,
    desativar,
    desbloquear,
  };
}
