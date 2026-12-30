import { supabase } from './supabase';
import type { AccessoryId } from '../config/accessories';
import { NICKNAME_MAX_LENGTH } from '../config/nickname';

/**
 * Récupère l'utilisateur actuellement connecté
 */
export const getUser = async () => {
  return await supabase.auth.getUser();
};

/** Écrit dans le compte les accessoires et le pseudo. Le pseudo est écrit sans les espaces autour et coupé à 24 caractères. Un pseudo vide enlève du compte le pseudo actuel. */
export const saveProfile = async (nickname: string, accessoryIds: AccessoryId[]) => {
  // Le champ limite la saisie, mais pas un pseudo plus long déjà dans le compte.
  // Array.from sépare par point de code et non par unité UTF-16 : un emoji d'un seul point de code n'est pas coupé en deux, un drapeau peut l'être.
  const keptNicknameCharacters = Array.from(nickname.trim()).slice(0, NICKNAME_MAX_LENGTH);
  const cutNickname = keptNicknameCharacters.join("").trim();
  // Supabase enlève du compte une valeur à null.
  const { error } = await supabase.auth.updateUser({
    data: { full_name: cutNickname || null, picture_accessories: accessoryIds },
  });

  if (error) {
    throw new Error(`Error saving the profile: ${error.message}`);
  }
};
