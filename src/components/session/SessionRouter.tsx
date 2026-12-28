import React, { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { getSession, joinSession } from '../../api/sessions';
import { parseSession } from '../../api/parseSession';
import { Button, FriesLoader } from '../design';
import { BLOCK_CLASSES } from '../design/blockClasses';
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

        // Si la commande n'est pas encore passée, afficher la page de commande
        if (!session.is_ordered) {
          // Une personne arrivée par le lien de la session n'a pas encore de commande
          if (!session.user_command) {
            await joinSession(sessionCode);
          }

          setShouldShowOrderPage(true);
          return;
        }

        // Si la commande est passée, vérifier si l'utilisateur a des items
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

// La marge négative fait passer le fond jaune derrière le bord festonné de la barre du haut.
const YELLOW_SCREEN_CLASSES = "-mt-6 flex flex-1 items-center justify-center bg-page px-edge pb-section pt-6";

const LoadingScreen: React.FC = () => (
  <div data-testid="session-loading-screen" className={YELLOW_SCREEN_CLASSES}>
    <FriesLoader />
  </div>
);

const SessionErrorScreen: React.FC<{ sessionCode: string | undefined; onGoToStartPage: () => void }> = ({
  sessionCode,
  onGoToStartPage,
}) => (
  <div data-testid="session-error-screen" className={`font-body text-body text-ink ${YELLOW_SCREEN_CLASSES}`}>
    <div className={`w-full max-w-md space-y-between p-between text-center ${BLOCK_CLASSES}`}>
      <img src="/mascot/lost.svg" alt="La mascotte est perdue" className="mx-auto h-40" />
      <div className="space-y-tight">
        <h1 className="break-words font-display text-title">Impossible d'ouvrir la session {sessionCode}</h1>
        <p>Vérifiez le code ou réessayez plus tard.</p>
      </div>
      <Button onClick={onGoToStartPage}>Retour à l'accueil</Button>
    </div>
  </div>
);
