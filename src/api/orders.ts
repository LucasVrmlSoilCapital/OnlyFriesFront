import { supabase } from './supabase';
import { PaidOrderLockedError } from './paidOrderLockedError';
import { SessionClosedError } from './sessionClosedError';
import { PastItem } from '../types/session';

// set_items et set_has_refund répondent 423 pour une session clôturée ou commandée
const SESSION_CLOSED_STATUS = 423;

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

  if (error?.context?.status === SESSION_CLOSED_STATUS) {
    throw new SessionClosedError();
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
 * Marque qu'un utilisateur a payé
 */
export const setOrderIsPaid = async (sessionCode: string) => {
  const { data, error } = await supabase.functions.invoke("set_has_refund", {
    body: { code: sessionCode },
  });

  if (error?.context?.status === SESSION_CLOSED_STATUS) {
    throw new SessionClosedError();
  }

  if (error) {
    throw new Error(`Error marking the order as paid: ${error.message}`);
  }

  return data;
};

/**
 * Rend les articles de la dernière commande passée par la personne à la friterie de la session
 */
export const getLastOrder = async (sessionCode: string): Promise<PastItem[]> => {
  const { data, error } = await supabase.functions.invoke("get_last_order", {
    body: { code: sessionCode },
  });

  if (error) {
    throw new Error(`Error reading the last order: ${error.message}`);
  }

  return data.items;
};
