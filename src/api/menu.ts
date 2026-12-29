import { MenuItemT } from '../types/menu';
import { parseMenu } from './parseMenu';
import { UnreadableMenuError } from './unreadableMenuError';

const FRITZY_MENU_URL = "https://api.fritzy.be/menu";

/**
 * Récupère le menu complet d'une friterie depuis l'API Fritzy
 */
export const getMenu = async (friterieId: string): Promise<MenuItemT[]> => {
  try {
    const response = await fetch(`${FRITZY_MENU_URL}/${friterieId}`);
    if (!response.ok) {
      throw new Error(`Erreur HTTP: ${response.status}`);
    }

    return parseMenu(await response.json());
  } catch (error) {
    console.error('Erreur lors de la récupération du menu:', error);

    // response.json() lève une SyntaxError quand Fritzy répond autre chose que du JSON.
    if (error instanceof SyntaxError) throw new UnreadableMenuError();
    if (error instanceof UnreadableMenuError) throw error;

    throw new Error('Impossible de charger le menu');
  }
};
