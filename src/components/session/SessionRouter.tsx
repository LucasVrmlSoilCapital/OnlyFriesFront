import React, { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { getSession, joinSession } from '../../api/sessions';
import { parseSession } from '../../api/parseSession';
import { FriesLoader, LostMascot, MessageScreen } from '../design';
import { YELLOW_SCREEN_CLASSES } from '../design/yellowScreenClasses';
import { OrderPage } from '../../pages/OrderPage';

interface SessionRouterProps {
  user: any;
}

export const SessionRouter: React.FC<SessionRouterProps> = ({ user }) => {
  const { sessionCode } = useParams();
  const navigate = useNavigate();
  const [isLoading, setIsLoading] = useState(true);
  const [shouldShowOrderPage, setShouldShowOrderPage] = useState(false);
  const [hasSessionLoadFailed, setHasSessionLoadFailed] = useState(false);

  useEffect(() => {
    const checkSessionStatus = async () => {
      if (!sessionCode || !user?.id) return;

      try {
        setIsLoading(true);
        setHasSessionLoadFailed(false);
        const session = parseSession(await getSession(sessionCode));

        // Une commande payée est verrouillée : pas de retour au menu
        if (session.user_command?.has_refund) {
          navigate(`/session/${sessionCode}/confirmation`, { replace: true });
          return;
        }

        // Tant que les commandes sont ouvertes, afficher la page de commande
        const isOrderingOver = session.is_closed || session.is_ordered;
        if (!isOrderingOver) {
          // Une personne arrivée par le lien de la session n'a pas encore de commande
          if (!session.user_command) {
            await joinSession(sessionCode);
          }

          setShouldShowOrderPage(true);
          return;
        }

        // Une fois les commandes clôturées ou passées, vérifier si l'utilisateur a des items
        const userHasItems = session.user_command?.items && session.user_command.items.length > 0;

        if (userHasItems) {
          navigate(`/session/${sessionCode}/confirmation`, { replace: true });
        } else {
          navigate(`/session/${sessionCode}/too-late`, { replace: true });
        }

      } catch (error) {
        console.error("❌ Erreur lors de la vérification du statut:", error);
        setHasSessionLoadFailed(true);
      } finally {
        setIsLoading(false);
      }
    };

    checkSessionStatus();
  }, [sessionCode, user?.id, navigate]);

  if (isLoading) {
    return <LoadingScreen />;
  }

  if (hasSessionLoadFailed) {
    return <SessionErrorScreen sessionCode={sessionCode} onGoToStartPage={() => navigate("/")} />;
  }

  if (shouldShowOrderPage) {
    return <OrderPage user={user} />;
  }

  // Ce cas ne devrait pas arriver car on redirige, mais on retourne un loader au cas où
  return <LoadingScreen />;
};

const LoadingScreen: React.FC = () => (
  <div data-testid="session-loading-screen" className={YELLOW_SCREEN_CLASSES}>
    <FriesLoader />
  </div>
);

const SessionErrorScreen: React.FC<{ sessionCode: string | undefined; onGoToStartPage: () => void }> = ({
  sessionCode,
  onGoToStartPage,
}) => (
  <MessageScreen
    mascot={<LostMascot className="mx-auto h-40" />}
    title={`Impossible d'ouvrir la session ${sessionCode}`}
    text="Vérifiez le code ou réessayez plus tard."
    onGoToStartPage={onGoToStartPage}
  />
);
