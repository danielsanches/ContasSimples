import { Directory, File } from 'expo-file-system';
import { Platform } from 'react-native';

import { ArquivoBackup, DestinoBackup } from './backupAutomatico';

export const backupAutomaticoDisponivel = Platform.OS === 'android';

export async function escolherPastaSafExpo(): Promise<{
  uri: string;
  nome: string;
} | null> {
  if (!backupAutomaticoDisponivel) return null;
  try {
    const dir = await Directory.pickDirectoryAsync();
    return { uri: dir.uri, nome: dir.name || 'Pasta selecionada' };
  } catch {
    return null;
  }
}

export class DestinoSafExpo implements DestinoBackup {
  async gravar(pasta: string, nome: string, conteudo: string): Promise<void> {
    const dir = new Directory(pasta);
    const existente = dir
      .list()
      .find((item): item is File => item instanceof File && item.name === nome);
    if (existente) {
      existente.delete();
    }
    const arquivo = dir.createFile(nome, 'application/json');
    arquivo.write(conteudo);
  }

  async listar(pasta: string): Promise<ArquivoBackup[]> {
    const dir = new Directory(pasta);
    const itens = dir.list();
    return itens
      .filter((item): item is File => item instanceof File)
      .map((f) => ({ nome: f.name, uri: f.uri }));
  }

  async apagar(uri: string): Promise<void> {
    const arquivo = new File(uri);
    arquivo.delete();
  }
}
