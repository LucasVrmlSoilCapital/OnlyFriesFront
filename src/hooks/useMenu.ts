import { useState, useEffect } from 'react';
import { MenuFailure, MenuItemT } from '../types/menu';
import { getMenu } from '../api/menu';
import { UnreadableMenuError } from '../api/unreadableMenuError';

/** Le menu reste en chargement tant que la friterie n'est pas connue. */
export const useMenu = (friterieId: string | undefined) => {
  const [menuData, setMenuData] = useState<MenuItemT[] | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [failure, setFailure] = useState<MenuFailure | null>(null);

  useEffect(() => {
    if (!friterieId) return;

    const fetchMenu = async () => {
      try {
        setIsLoading(true);
        setFailure(null);
        const data = await getMenu(friterieId);
        setMenuData(data);
      } catch (err) {
        setFailure(err instanceof UnreadableMenuError ? 'unreadable' : 'unreachable');
        console.error('Erreur lors de la récupération du menu:', err);
      } finally {
        setIsLoading(false);
      }
    };

    fetchMenu();
  }, [friterieId]);

  const getItemById = (id: string): MenuItemT | undefined => {
    return menuData?.find(item => item.id === id);
  };

  const getItemsByCategory = (categoryId: string): MenuItemT[] => {
    return menuData?.filter(item => item.category.id === categoryId) || [];
  };

  const searchItems = (query: string): MenuItemT[] => {
    if (!menuData || !query.trim()) return [];
    
    const lowerQuery = query.toLowerCase();
    return menuData.filter(item => 
      item.name?.fr?.toLowerCase().includes(lowerQuery) ||
      item.name?.en?.toLowerCase().includes(lowerQuery) ||
      item.description?.fr?.toLowerCase().includes(lowerQuery) ||
      item.description?.en?.toLowerCase().includes(lowerQuery)
    );
  };

  return {
    menuData,
    isLoading,
    failure,
    getItemById,
    getItemsByCategory,
    searchItems,
    refetch: () => {
      setMenuData(null);
      setIsLoading(true);
      setFailure(null);
    }
  };
}; 