import { MenuItemT } from '../types/menu';
import { parseMenu } from './parseMenu';
import { UnreadableMenuError } from './unreadableMenuError';

const FRITZY_MENU_URL = "https://api.fritzy.be/menu";

export const getMenu = async (friterieId: string): Promise<MenuItemT[]> => {
  try {
    const response = await fetch(`${FRITZY_MENU_URL}/${friterieId}`);
    if (!response.ok) {
      throw new Error(`HTTP error: ${response.status}`);
    }

    return parseMenu(await response.json());
  } catch (error) {
    console.error('Error while fetching the menu:', error);

    // response.json() throws a SyntaxError when Fritzy answers with something other than JSON.
    if (error instanceof SyntaxError) throw new UnreadableMenuError();
    if (error instanceof UnreadableMenuError) throw error;

    throw new Error('Could not load the menu');
  }
};
