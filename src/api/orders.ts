import { supabase } from './supabase';
import { PaidOrderLockedError } from './paidOrderLockedError';
import { SessionClosedError } from './sessionClosedError';
import { PastItem } from '../types/session';

// set_items and set_has_refund answer 423 for a closed or ordered session
const SESSION_CLOSED_STATUS = 423;

export const setItems = async (
  code: string,
  items: any,
  onSuccess?: (data: any) => void
) => {
  const { data, error } = await supabase.functions.invoke("set_items", {
    body: { code: code, items: items },
  });

  // set_items only answers 409 for an order that is already paid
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
 * Returns the items of the last order the person placed at the session's friterie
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
