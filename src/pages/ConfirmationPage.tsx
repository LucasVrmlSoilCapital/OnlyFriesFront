import React, { useState } from "react";
import { Link } from "react-router-dom";
import { SessionDetailsPage } from "./SessionDetailsPage";
import { OrderReceipt, PaymentRequest } from "../components/payment";
import { ConfirmedOrderRain } from "../components/session/ConfirmedOrderRain";
import { GameLauncher } from "../components/game";
import { FriesLoader, LoadingSpinner } from "../components/design";
import { BLOCK_CLASSES } from "../components/design/blockClasses";
import { BLOCK_LINK_CLASSES } from "../components/design/blockLinkClasses";
import { useConfirmationPageLogic } from "../hooks";
import { useAuth } from "../contexts/AuthContext";
import { isSessionFromBeforePayFirst } from "../config/oldSessionPayment";
import { formatPrice } from "../utils/formatPrice";

// La colonne du haut de la page, et la section plus large de la session sous elle, sur la page du propriétaire.
const TOP_COLUMN_CLASSES = "mx-auto w-full max-w-xl px-edge";
const SESSION_SECTION_CLASSES = "mx-auto w-full max-w-6xl px-edge";

// La marge négative fait passer le fond jaune derrière le bord festonné de la barre du haut.
const YELLOW_AREA_CLASSES = "-mt-6 bg-page pt-6 font-body text-body text-ink";

export const ConfirmationPage = (userId: any) => {
  const {
    isMainUser,
    iban,
    email,
    amount,
    serviceFee,
    isLoading,
    sessionCode,
    isClosed,
    isOrdered,
    initialLoadDone,
    isTooLateWithoutCart,
    userItems,
    userTotal,
    hasPaid,
    hasJustPaid,
    isMarkingAsPaid,
    markAsPaid,
    hasMarkingAsPaidFailed,
    sessionData,
    applySessionState,
  } = useConfirmationPageLogic(userId);

  const { user } = useAuth();
  // Faux quand la page s'ouvre sur une commande déjà passée : la mascotte ne rebondit pas.
  const [hasJustConfirmedOrder, setHasJustConfirmedOrder] = useState(false);

  if (isLoading || isTooLateWithoutCart) {
    return (
      <div
        data-testid="confirmation-loading-screen"
        className={`flex flex-1 items-center justify-center px-edge pb-section ${YELLOW_AREA_CLASSES}`}
      >
        <FriesLoader />
      </div>
    );
  }

  // Indicateur de polling pour les non-main-users en attente
  const isPolling = initialLoadDone && !isMainUser && !isOrdered;

  // Récupérer le nom de l'utilisateur depuis sessionData ou fallback sur email
  const getUserName = () => {
    return sessionData?.user_command?.user_name || user?.email || "Utilisateur";
  };

  // Une session créée avant l'ajout du champ « Nom du bénéficiaire » n'a pas ce nom : l'email du propriétaire le remplace
  const beneficiaryName = sessionData?.beneficiary_name || email;

  const isPayingParticipant = !isMainUser && !sessionData?.is_paid_by_company;
  const ownerName = sessionData?.owner_name || email;
  // Une session commandée n'est plus « clôturée » pour la page : la commande est passée
  const isParticipantInClosedSession = !isMainUser && isClosed && !isOrdered;
  // Le lien Fritzy omet les commandes non payées, sauf celle du propriétaire et celles d'une session payée par la société
  const isOrderLeftOut =
    isPayingParticipant &&
    isOrdered &&
    userItems.length > 0 &&
    !hasPaid &&
    !isSessionFromBeforePayFirst(sessionData?.created_at);
  const isUnpaidParticipantInClosedSession = isParticipantInClosedSession && isPayingParticipant && !hasPaid;

  const mustPayToBeIncluded = isPayingParticipant && !isClosed && !isOrdered && userTotal > 0 && !hasPaid;
  const isPaidOrderAwaitingGroupOrder = isPayingParticipant && !isOrdered && hasPaid;

  const isOwnerOfPlacedGroupOrder = isMainUser && (isOrdered || hasJustConfirmedOrder);

  const isOwnerOfClosedSession = isMainUser && isClosed && !isOwnerOfPlacedGroupOrder;

  const isGroupOrderPlaced = isOrdered || isOwnerOfPlacedGroupOrder;

  // Le jeu fait patienter : il faut une commande, et rien à payer pour qu'elle parte.
  const isStillToPay = isPayingParticipant && userTotal > 0 && !hasPaid;
  const isWaitingForSentOrder = userItems.length > 0 && !isStillToPay;

  const gameBlock = isWaitingForSentOrder && sessionCode && <GameLauncher sessionCode={sessionCode} />;

  const getHeroMascot = () => {
    if (isOwnerOfPlacedGroupOrder) {
      return { src: "/mascot/carrying.svg", alt: "Bintje porte la commande dans un sac" };
    }

    if (isOrderLeftOut || isUnpaidParticipantInClosedSession) {
      return { src: "/mascot/sad.svg", alt: "Bintje pleure, ses frites sont ramollies" };
    }

    if (mustPayToBeIncluded) {
      return { src: "/mascot/to-pay.svg", alt: "Bintje tend la main, un euro dans chaque œil" };
    }

    return { src: "/mascot/hug.svg", alt: "Bintje serre un cœur dans ses bras" };
  };

  const heroMascot = getHeroMascot();

  const getPageTitle = () => {
    if (isOwnerOfPlacedGroupOrder) {
      return { title: "Commande passée !", text: "Il ne reste plus qu'à aller la chercher." };
    }

    if (isOwnerOfClosedSession) {
      return { title: "Commandes clôturées", text: "Passez la commande sur Fritzy, puis confirmez-la en bas de page." };
    }

    if (isMainUser && userItems.length === 0) {
      return { title: "Votre session est ouverte", text: "Vous êtes l'administrateur de cette session." };
    }

    if (isMainUser) {
      return {
        title: "Commande ajoutée !",
        text: "Parfait ! Vous êtes maintenant l'administrateur de cette session. Votre commande a été ajoutée avec succès.",
      };
    }

    if (isOrderLeftOut) {
      return {
        title: "Commande non incluse",
        text: `Votre commande n'a pas été incluse dans la commande groupée, car elle n'a pas été payée. Si vous avez déjà envoyé l'argent, demandez à ${ownerName} de vous rembourser.`,
      };
    }

    if (isUnpaidParticipantInClosedSession) {
      return {
        title: "Trop tard, les commandes sont clôturées",
        text: `Votre commande n'est pas payée, elle ne sera pas incluse. Si vous avez déjà envoyé l'argent, prévenez ${ownerName} tout de suite.`,
      };
    }

    if (mustPayToBeIncluded) {
      return {
        title: "Plus qu'une étape : payez votre commande",
        text: "Votre commande ne sera envoyée à la friterie qu'une fois payée.",
      };
    }

    return getRegisteredOrderPageTitle();
  };

  const getRegisteredOrderPageTitle = () => {
    const thanks = "Merci d'avoir commandé sur OnlyFries ! Votre commande a été ajoutée à la session.";

    if (isOrdered) {
      return {
        title: "Commande confirmée !",
        text: "Excellente nouvelle ! La commande groupée a été confirmée et envoyée !",
      };
    }

    if (isParticipantInClosedSession) {
      return { title: "Commande payée !", text: `Les commandes sont clôturées. ${ownerName} passe la commande.` };
    }

    if (isPaidOrderAwaitingGroupOrder) {
      return { title: "Commande payée !", text: thanks };
    }

    return { title: "Commande ajoutée !", text: thanks };
  };

  const paymentReference = `OnlyFries ${sessionCode} ${getUserName()}`;

  // Récapitulatif de commande pour les non-main users
  const orderSummary = !isMainUser && userItems.length > 0 && (
    <OrderReceipt
      title="Récapitulatif de votre commande"
      personName={getUserName()}
      items={userItems}
      serviceFee={serviceFee}
      total={userTotal + serviceFee}
      hasPaid={hasPaid}
      hasJustPaid={hasJustPaid}
    />
  );

  return (
    <div data-testid="confirmation-page" className={`flex-1 ${YELLOW_AREA_CLASSES}`}>
      {isGroupOrderPlaced && !isOrderLeftOut && sessionCode && (
        <ConfirmedOrderRain sessionCode={sessionCode} userId={userId.userId} />
      )}

      <div className="space-y-between pb-section pt-inside">
        {/* Bouton retour - caché si la session est clôturée, si la commande groupée est passée, ou si la commande de la personne est payée */}
        {!isClosed && !isOrdered && !isOwnerOfPlacedGroupOrder && !hasPaid && (
          // Le lien s'aligne à gauche sur la section de la session pour le propriétaire, et sur la colonne du haut pour un participant.
          <div data-testid="back-to-menu" className={`text-left ${isMainUser ? SESSION_SECTION_CLASSES : TOP_COLUMN_CLASSES}`}>
            <BackToMenuLink sessionCode={sessionCode} />
          </div>
        )}

        <div className={`space-y-between text-center ${TOP_COLUMN_CLASSES}`}>
          <img
            src={heroMascot.src}
            alt={heroMascot.alt}
            className={`mx-auto h-48 w-48 ${hasJustPaid || hasJustConfirmedOrder ? "motion-safe:animate-mascot-bounce" : ""}`}
          />

          <PageTitle {...getPageTitle()} />

          {!mustPayToBeIncluded && orderSummary}

          {isMainUser && !isClosed && !isOwnerOfPlacedGroupOrder && (
            <div className={`space-y-tight p-inside ${BLOCK_CLASSES}`}>
              <h2 className="font-display text-heading">Instructions pour l'administrateur</h2>
              <p>
                Quand tout le monde a commandé et payé, clôturez les commandes en bas de page. Le lien Fritzy apparaît
                ensuite.
              </p>
            </div>
          )}

          {!isMainUser && !isOrderLeftOut && !isUnpaidParticipantInClosedSession && (
            /* Bloc unifié pour les non-main users : statut + paiement */
            <div className={`space-y-section p-inside ${BLOCK_CLASSES}`}>
              {!mustPayToBeIncluded && <GroupOrderStatus isOrdered={isOrdered} isPolling={isPolling} />}

              {userTotal > 0 && !sessionData?.is_paid_by_company && (
                hasPaid ? (
                  <PaymentDone amount={amount} />
                ) : (
                  <PaymentRequest
                    iban={iban}
                    beneficiaryName={beneficiaryName}
                    amount={amount}
                    paymentReference={paymentReference}
                    isMarkingAsPaid={isMarkingAsPaid}
                    hasMarkingAsPaidFailed={hasMarkingAsPaidFailed}
                    onPaymentConfirmed={markAsPaid}
                  />
                )
              )}
            </div>
          )}

          {!isMainUser && gameBlock}

          {/* Tant que le paiement est attendu, il vient juste sous le titre, avant le récapitulatif */}
          {mustPayToBeIncluded && orderSummary}
        </div>
      </div>

      {isMainUser && (
        <div data-testid="session-section" className={`pb-section ${SESSION_SECTION_CLASSES}`}>
          <SessionDetailsPage
            userId={userId.userId}
            onOrderConfirmed={() => setHasJustConfirmedOrder(true)}
            onSessionStateChange={applySessionState}
          />
        </div>
      )}

      {/* Sur la page du propriétaire, le jeu et son podium ne doivent pas repousser les commandes */}
      {isMainUser && gameBlock && (
        // Sur un téléphone, le jeu n'affiche rien : sa colonne ne doit pas laisser un vide.
        <div className={`pb-section text-center empty:hidden ${TOP_COLUMN_CLASSES}`}>{gameBlock}</div>
      )}
    </div>
  );
};

const BackToMenuLink: React.FC<{ sessionCode: string | undefined }> = ({ sessionCode }) => (
  <div>
    <Link to={`/session/${sessionCode}`} className={BLOCK_LINK_CLASSES}>
      <svg aria-hidden="true" viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2.5">
        <path strokeLinecap="round" strokeLinejoin="round" d="M15 19l-7-7 7-7" />
      </svg>
      Retour au menu
    </Link>
  </div>
);

const PageTitle: React.FC<{ title: string; text: string }> = ({ title, text }) => (
  <div className="space-y-tight">
    <h1 className="font-display text-title uppercase">{title}</h1>
    <p>{text}</p>
  </div>
);

const GroupOrderStatus: React.FC<{ isOrdered: boolean; isPolling: boolean }> = ({ isOrdered, isPolling }) => (
  <div className="space-y-tight">
    <h2 className="flex items-center justify-center gap-tight font-display text-heading">
      {isPolling && <LoadingSpinner />}
      {isOrdered ? "Commande finalisée" : "En attente de confirmation"}
    </h2>
    {isPolling ? (
      <>
        <p>L'administrateur de la session doit confirmer que la commande groupée a été passée.</p>
        <p className="text-note">Vérification automatique toutes les 5 secondes...</p>
      </>
    ) : (
      <p>Votre commande a été envoyée avec succès ! Vous devriez recevoir votre délicieuse commande bientôt.</p>
    )}
  </div>
);

const PaymentDone: React.FC<{ amount: number }> = ({ amount }) => (
  <div className="space-y-tight">
    <h2 className="font-display text-heading">Parfait !</h2>
    <p>Vous avez confirmé avoir payé {formatPrice(amount)}</p>
    <p className="text-note">
      Votre commande n'est plus modifiable. Pour un changement, contactez l'administrateur de la session.
    </p>
    <p className="text-note">Merci d'avoir utilisé OnlyFries !</p>
  </div>
);
