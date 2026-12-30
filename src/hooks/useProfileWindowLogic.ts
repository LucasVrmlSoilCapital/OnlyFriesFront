import React, { useState } from "react";
import { saveNickname } from "../api/auth";

interface ProfileWindowLogicProps {
  currentNickname: string;
  onSaved: () => void;
}

export const useProfileWindowLogic = ({ currentNickname, onSaved }: ProfileWindowLogicProps) => {
  const [nickname, setNickname] = useState(currentNickname);
  const [isSaving, setIsSaving] = useState(false);
  const [hasSaveFailed, setHasSaveFailed] = useState(false);

  const handleSave = async (event: React.FormEvent) => {
    event.preventDefault();
    setHasSaveFailed(false);
    setIsSaving(true);
    try {
      await saveNickname(nickname);
      onSaved();
    } catch (error) {
      setHasSaveFailed(true);
    } finally {
      setIsSaving(false);
    }
  };

  return { nickname, setNickname, isSaving, hasSaveFailed, handleSave };
};
