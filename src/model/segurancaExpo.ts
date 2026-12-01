import * as LocalAuthentication from 'expo-local-authentication';
import { Platform } from 'react-native';

import { Repositorio } from './repositorio';
import { SegurancaServico } from './seguranca';

export function criarSegurancaExpo(repo: Repositorio): SegurancaServico {
  const suportado = async () => {
    const hardware = await LocalAuthentication.hasHardwareAsync();
    const cadastrado = await LocalAuthentication.isEnrolledAsync();
    return hardware && cadastrado;
  };

  const autenticar = async (motivo: string) => {
    const r = await LocalAuthentication.authenticateAsync({
      promptMessage: motivo,
      cancelLabel: 'Cancelar',
      disableDeviceFallback: false,
    });
    return r.success;
  };

  return new SegurancaServico(
    repo,
    autenticar,
    suportado,
    Platform.OS !== 'web',
  );
}
