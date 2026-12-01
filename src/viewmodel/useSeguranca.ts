import { useCallback, useEffect, useState } from 'react';
import { AppState } from 'react-native';

import { EstadoSeguranca, SegurancaServico } from '../model/seguranca';

export function useSeguranca(
  servico: SegurancaServico | null,
  opcoes: { observarAppState?: boolean } = {},
) {
  const observarAppState = opcoes.observarAppState ?? false;
  const [estado, setEstado] = useState<EstadoSeguranca>(
    servico?.estado ?? { ativo: false, bloqueado: false, plataformaSuportada: false },
  );

  useEffect(() => {
    if (!servico) return;
    setEstado(servico.estado);
    const desassinar = servico.assinar(setEstado);
    if (!observarAppState) return desassinar;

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
  }, [servico, observarAppState]);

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
