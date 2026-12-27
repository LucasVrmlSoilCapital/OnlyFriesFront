import { supabase } from './supabase';
import { PaidOrderLockedError } from './paidOrderLockedError';

/**
 * Définit les articles d'un utilisateur dans une session
 */
export const setItems = async (
  code: string,
  items: any,
  onSuccess?: (data: any) => void
) => {
  const { data, error } = await supabase.functions.invoke("set_items", {
    body: { code: code, items: items },
  });

  // set_items ne répond 409 que pour une commande déjà payée
  if (error?.context?.status === 409) {
    throw new PaidOrderLockedError();
  }

  if (error) {
    throw new Error(`Error setting items: ${error.message}`);
  }

  if (onSuccess) {
    onSuccess(data);
  }

  return data;
};

/**
 * Récupère toutes les commandes d'une session
 * @deprecated Utiliser getSession depuis api/sessions à la place
 */
export const getAllCommands = async (sessionCode: string) => {
  const { data, error } = await supabase.functions.invoke("get_all_commands", {
    body: { code: sessionCode, name: "Functions" },
  });

  if (error) {
    throw new Error(`Error fetching commands: ${error.message}`);
  }
  
  return data;
};

/**
 * Marque qu'un utilisateur a été remboursé
 */
export const setRefund = async (sessionCode: string) => {
  const { data, error } = await supabase.functions.invoke("set_has_refund", {
    body: { code: sessionCode },
  });

  if (error) {
    throw new Error(`Error setting refund: ${error.message}`);
  }

  return data;
}; 
