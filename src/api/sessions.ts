import { supabase } from './supabase';
import { SessionResponse } from '../types/session';

/**
 * Endpoint unifié pour récupérer toutes les informations d'une session
 */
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

/**
 * Crée une nouvelle session
 */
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

/**
 * Rejoint une session existante
 */
export const joinSession = async (sessionCode: string) => {
  const { data, error } = await supabase.functions.invoke("join_session", {
    body: { code: sessionCode },
  });

  if (error) {
    throw new Error(`Error joining session: ${error.message}`);
  }

  return data;
};

/**
 * Marque une session comme commandée (pour les admins)
 */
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
 * Clôture les commandes d'une session (pour son créateur)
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
 * Rouvre les commandes d'une session clôturée (pour son créateur)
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
