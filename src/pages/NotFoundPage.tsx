import React from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router-dom';
import { LostMascot, MessageScreen } from '../components/design';

export const NotFoundPage: React.FC = () => {
  const navigate = useNavigate();
  const { t } = useTranslation();

  return (
    <MessageScreen
      mascot={<LostMascot className="mx-auto h-40" />}
      title={t("errors.notFound.title")}
      text={t("errors.notFound.text")}
      onGoToStartPage={() => navigate("/")}
    />
  );
};
