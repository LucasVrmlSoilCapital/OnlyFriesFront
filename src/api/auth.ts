import { supabase } from './supabase';

/**
 * Récupère l'utilisateur actuellement connecté
 */
export const getUser = async () => {
  return await supabase.auth.getUser();
};

/** Écrit le pseudo dans le compte, sans les espaces autour. Un pseudo vide enlève du compte le pseudo actuel. */
export const saveNickname = async (nickname: string) => {
  // Supabase enlève du compte une valeur à null.
  const { error } = await supabase.auth.updateUser({ data: { full_name: nickname.trim() || null } });

  if (error) {
    throw new Error(`Error saving the nickname: ${error.message}`);
  }
};
