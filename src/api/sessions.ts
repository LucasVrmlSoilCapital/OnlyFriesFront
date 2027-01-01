import { supabase } from './supabase';
import { SessionResponse } from '../types/session';

export const getSession = async (sessionCode: string): Promise<SessionResponse> => {
  const { data, error } = await supabase.functions.invoke("get_session", {
    body: { code: sessionCode },
  });

  if (error) {
    throw new Error(`Error fetching session: ${error.message}`);
  }

  return data;
};

interface NewSession {
  iban: string;
  beneficiaryName: string;
  isPaidByCompany: boolean;
  friterieId: string;
}

export const createSession = async ({ iban, beneficiaryName, isPaidByCompany, friterieId }: NewSession) => {
  const { data, error } = await supabase.functions.invoke("create_session", {
    body: {
      iban: iban,
      beneficiary_name: beneficiaryName,
      is_paid_by_company: isPaidByCompany,
      friterie_id: friterieId,
    },
  });

  if (error) {
    throw new Error(`Error creating session: ${error.message}`);
  }

  return data;
};

export const joinSession = async (sessionCode: string) => {
  const { data, error } = await supabase.functions.invoke("join_session", {
    body: { code: sessionCode },
  });

  if (error) {
    throw new Error(`Error joining session: ${error.message}`);
  }

  return data;
};

export const setSessionIsOrdered = async (sessionCode: string) => {
  const { data, error } = await supabase.functions.invoke("set_session_is_ordered", {
    body: { code: sessionCode },
  });

  if (error) {
    throw new Error(`Error setting session as ordered: ${error.message}`);
  }

  return data;
};

/**
 * Closes the orders of a session (for its creator)
 */
export const closeSession = async (sessionCode: string) => {
  const { data, error } = await supabase.functions.invoke("set_session_is_closed", {
    body: { code: sessionCode, is_closed: true },
  });

  if (error) {
    throw new Error(`Error closing session: ${error.message}`);
  }

  return data;
};

/**
 * Reopens the orders of a closed session (for its creator)
 */
export const reopenSession = async (sessionCode: string) => {
  const { data, error } = await supabase.functions.invoke("set_session_is_closed", {
    body: { code: sessionCode, is_closed: false },
  });

  if (error) {
    throw new Error(`Error reopening session: ${error.message}`);
  }

  return data;
};
