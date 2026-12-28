import React from 'react';
import { useNavigate } from 'react-router-dom';
import { LostMascot, MessageScreen } from '../components/design';

export const NotFoundPage: React.FC = () => {
  const navigate = useNavigate();

  return (
    <MessageScreen
      mascot={<LostMascot className="mx-auto h-40" />}
      title="Cette page n'existe pas"
      text="Vérifiez l'adresse ou repartez de l'accueil."
      onGoToStartPage={() => navigate("/")}
    />
  );
};
