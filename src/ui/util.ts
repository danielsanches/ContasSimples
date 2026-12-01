import { Alert } from 'react-native';

export function formatarMoeda(centavos: number): string {
  const negativo = centavos < 0;
  const abs = Math.abs(centavos);
  const reais = Math.floor(abs / 100);
  const cents = String(abs % 100).padStart(2, '0');
  const reaisStr = reais.toString().replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  return `${negativo ? '-' : ''}R$ ${reaisStr},${cents}`;
}

export function textoMoedaDe(centavos: number): string {
  const abs = Math.abs(centavos);
  const reais = Math.floor(abs / 100);
  const cents = String(abs % 100).padStart(2, '0');
  const reaisStr = reais.toString().replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  return `${reaisStr},${cents}`;
}

export function centavosDe(texto: string): number {
  const digitos = texto.replace(/\D/g, '');
  return digitos.length === 0 ? 0 : Number.parseInt(digitos, 10);
}

export function aplicarMascaraMoeda(texto: string): string {
  return textoMoedaDe(centavosDe(texto));
}

export function formatarData(d: Date): string {
  const dia = String(d.getDate()).padStart(2, '0');
  const mes = String(d.getMonth() + 1).padStart(2, '0');
  return `${dia}/${mes}/${d.getFullYear()}`;
}

export function formatarDiaMes(d: Date): string {
  const dia = String(d.getDate()).padStart(2, '0');
  const mes = String(d.getMonth() + 1).padStart(2, '0');
  return `${dia}/${mes}`;
}

export const CORES_DISPONIVEIS = [
  '#ec4899',
  '#f43f5e',
  '#ef4444',
  '#f97316',
  '#eab308',
  '#84cc16',
  '#22c55e',
  '#14b8a6',
  '#06b6d4',
  '#3b82f6',
  '#1e40af',
  '#6366f1',
  '#7c3aed',
  '#8b5cf6',
  '#a855f7',
  '#64748b',
] as const;

const MAPA_ICONES: Record<string, string> = {
  'bi-tag': 'local-offer',
  'bi-tags': 'sell',
  'bi-wallet2': 'account-balance-wallet',
  'bi-cart3': 'shopping-cart',
  'bi-bag': 'shopping-bag',
  'bi-basket': 'shopping-basket',
  'bi-shop': 'storefront',
  'bi-receipt': 'receipt-long',
  'bi-credit-card': 'credit-card',
  'bi-cash-coin': 'paid',
  'bi-currency-dollar': 'attach-money',
  'bi-cash': 'payments',
  'bi-piggy-bank': 'savings',
  'bi-graph-up-arrow': 'trending-up',
  'bi-bank': 'account-balance',
  'bi-egg-fried': 'restaurant',
  'bi-cup-straw': 'local-bar',
  'bi-cup-hot': 'local-cafe',
  'bi-cake2': 'cake',
  'bi-house': 'home',
  'bi-building': 'apartment',
  'bi-lightbulb': 'lightbulb-outline',
  'bi-tools': 'build',
  'bi-car-front': 'directions-car',
  'bi-bus-front': 'directions-bus',
  'bi-train-front': 'train',
  'bi-airplane': 'flight',
  'bi-fuel-pump': 'local-gas-station',
  'bi-briefcase': 'work-outline',
  'bi-mortarboard': 'school',
  'bi-book': 'menu-book',
  'bi-heart': 'favorite-border',
  'bi-heart-pulse': 'monitor-heart',
  'bi-hospital': 'local-hospital',
  'bi-capsule': 'medication',
  'bi-phone': 'smartphone',
  'bi-wifi': 'wifi',
  'bi-chat-dots': 'chat-bubble-outline',
  'bi-person': 'person-outline',
  'bi-people': 'people-outline',
  'bi-paw': 'pets',
  'bi-gift': 'card-giftcard',
  'bi-star': 'star-border',
  'bi-controller': 'sports-esports',
  'bi-music-note-beamed': 'music-note',
  'bi-film': 'movie',
  'bi-shield-check': 'verified-user',
  'bi-arrow-left-right': 'swap-horiz',
};

export const NOMES_ICONES = Object.keys(MAPA_ICONES).filter(
  (k) => k !== 'bi-arrow-left-right',
);

export function iconeMaterialDe(nome: string): string {
  return MAPA_ICONES[nome] ?? 'local-offer';
}

export function confirmarAlerta(
  titulo: string,
  mensagem: string,
  acao = 'Confirmar',
): Promise<boolean> {
  return new Promise((resolve) => {
    Alert.alert(titulo, mensagem, [
      { text: 'Cancelar', style: 'cancel', onPress: () => resolve(false) },
      { text: acao, style: 'destructive', onPress: () => resolve(true) },
    ]);
  });
}

/**
 * Pergunta o alcance de uma ação em lançamento repetido.
 * true = este e os próximos; false = apenas este; null = cancelar.
 */
export function perguntarEscopoAlerta(acao: string): Promise<boolean | null> {
  return new Promise((resolve) => {
    Alert.alert(
      'Lançamento repetido',
      'Este lançamento se repete em outras datas. O que deseja fazer?',
      [
        { text: 'Cancelar', style: 'cancel', onPress: () => resolve(null) },
        { text: `${acao} apenas este`, onPress: () => resolve(false) },
        { text: 'Este e os próximos', onPress: () => resolve(true) },
      ],
    );
  });
}
