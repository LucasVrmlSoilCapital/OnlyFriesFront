import { supabase } from './supabase';
import type { AccessoryId } from '../config/accessories';
import { NICKNAME_MAX_LENGTH } from '../config/nickname';

export const getUser = async () => {
  return await supabase.auth.getUser();
};

/** Writes the accessories and the nickname to the account. The nickname is saved without surrounding spaces and cut at 24 characters. An empty nickname removes the current one from the account. */
export const saveProfile = async (nickname: string, accessoryIds: AccessoryId[]) => {
  // The field limits the input, but not a longer nickname already in the account.
  // Array.from splits by code point, not by UTF-16 unit: an emoji of a single code point is not cut in two, a flag can be.
  const keptNicknameCharacters = Array.from(nickname.trim()).slice(0, NICKNAME_MAX_LENGTH);
  const cutNickname = keptNicknameCharacters.join("").trim();
  // Supabase removes from the account a value set to null.
  const { error } = await supabase.auth.updateUser({
    data: { full_name: cutNickname || null, picture_accessories: accessoryIds },
  });

  if (error) {
    throw new Error(`Error saving the profile: ${error.message}`);
  }
};
