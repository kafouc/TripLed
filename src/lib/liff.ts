import liff from '@line/liff';
import { CONFIG } from './config';

export interface LiffProfile {
  userId: string;
  displayName: string;
  pictureUrl?: string;
  statusMessage?: string;
}

export interface LiffContext {
  type: 'utou' | 'room' | 'group' | 'none' | 'square_chat' | 'external';
  viewType: 'compact' | 'tall' | 'full';
  userId?: string;
  utouId?: string;
  roomId?: string;
  groupId?: string;
  squareChatId?: string;
}

export interface LiffData {
  profile: LiffProfile;
  context: LiffContext | null;
  isInClient: boolean;
  os: string;
  language: string;
}

/**
 * Initialise le SDK LIFF
 * @returns Les données utilisateur et contexte, ou null en cas d'erreur
 */
export const initializeLiff = async (): Promise<LiffData | null> => {
  try {
    await liff.init({ liffId: CONFIG.LIFF_ID });

    if (!liff.isLoggedIn()) {
      liff.login();
      return null;
    }

    const profile = await liff.getProfile();
    const context = (liff.getContext() as LiffContext | null) ?? null;
    const isInClient = liff.isInClient();
    const os = liff.getOS() ?? 'web';
    const language = liff.getLanguage() ?? 'fr';

    return {
      profile,
      context,
      isInClient,
      os,
      language,
    };
  } catch (error) {
    console.error('LIFF Initialization failed', error);
    return null;
  }
};

/**
 * Envoie un message Flex dans le chat actuel
 * Fonctionne uniquement si l'app est ouverte depuis un chat LINE
 * @param expenseDetails Détails de la dépense
 */
export const sendExpenseNotification = async (expenseDetails: {
  description: string;
  amount: number;
  currency: string;
  payerName: string;
  splitAmount: number;
}) => {
  if (!liff.isInClient()) {
    console.warn('sendMessages() fonctionne uniquement dans l\'app LINE');
    return false;
  }

  const flexMessage = {
    type: 'flex',
    altText: `${expenseDetails.payerName} a payé ${expenseDetails.amount} ${expenseDetails.currency}`,
    contents: {
      type: 'bubble',
      styles: {
        header: {
          backgroundColor: '#00B900',
        },
      },
      header: {
        type: 'box',
        layout: 'vertical',
        contents: [
          {
            type: 'text',
            text: '💸 Nouvelle Dépense',
            color: '#ffffff',
            weight: 'bold',
            size: 'md',
          },
        ],
      },
      body: {
        type: 'box',
        layout: 'vertical',
        contents: [
          {
            type: 'text',
            text: expenseDetails.description,
            size: 'xl',
            weight: 'bold',
            wrap: true,
          },
          {
            type: 'box',
            layout: 'baseline',
            margin: 'md',
            contents: [
              {
                type: 'text',
                text: `${expenseDetails.payerName} a payé`,
                size: 'sm',
                color: '#999999',
                flex: 0,
              },
            ],
          },
          {
            type: 'text',
            text: `${expenseDetails.amount} ${expenseDetails.currency}`,
            size: 'xxl',
            weight: 'bold',
            color: '#00B900',
            margin: 'md',
          },
          {
            type: 'separator',
            margin: 'md',
          },
          {
            type: 'text',
            text: `Ta part : ${expenseDetails.splitAmount.toFixed(2)} ${expenseDetails.currency}`,
            margin: 'md',
            size: 'sm',
            color: '#555555',
          },
        ],
      },
      footer: {
        type: 'box',
        layout: 'vertical',
        spacing: 'sm',
        contents: [
          {
            type: 'button',
            action: {
              type: 'uri',
              label: '📊 Voir les comptes',
              uri: `https://liff.line.me/${CONFIG.LIFF_ID}`,
            },
            style: 'primary',
            color: '#00B900',
          },
        ],
      },
    },
  };

  try {
    await liff.sendMessages([flexMessage as any]);
    console.log('Message Flex envoyé avec succès');
    return true;
  } catch (error) {
    console.error('Erreur lors de l\'envoi du message:', error);
    return false;
  }
};

/**
 * Ferme la fenêtre LIFF
 */
export const closeLiff = () => {
  liff.closeWindow();
};

/**
 * Ouvre un scanner QR code (si disponible)
 */
export const scanQRCode = async () => {
  if (!liff.isApiAvailable('scanCodeV2')) {
    throw new Error('scanCodeV2 n\'est pas disponible');
  }
  const result = await liff.scanCodeV2();
  return result.value;
};
