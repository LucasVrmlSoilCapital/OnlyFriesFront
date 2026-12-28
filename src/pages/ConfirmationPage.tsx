import { useState } from "react";
import { Link } from "react-router-dom";
import { SessionDetailsPage } from "./SessionDetailsPage";
import { UserOrderCard } from "../components/session/UserOrderCard";
import { SepaQr } from "../components/payment";
import { motion } from "framer-motion";
import { LoadingSpinner, Card } from "../components/ui";
import { ConfirmationModal } from "../components/design";
import { useConfirmationPageLogic } from "../hooks";
import { useAuth } from "../contexts/AuthContext";
import { isSessionFromBeforePayFirst } from "../config/oldSessionPayment";

export const ConfirmationPage = (userId: any) => {
  const {
    isMainUser,
    iban,
    email,
    amount,
    serviceFee,
    isLoading,
    sessionCode,
    isOrdered,
    initialLoadDone,
    userItems,
    userTotal,
    hasPaid,
    isMarkingAsPaid,
    markAsPaid,
    sessionData,
  } = useConfirmationPageLogic(userId);

  const { user } = useAuth();
  const [isConfirmationOpen, setIsConfirmationOpen] = useState(false);

  if (isLoading) {
    return (
      <div className="bg-cream-300 flex-1 flex items-center justify-center">
        <div className="flex flex-col items-center gap-4">
          <LoadingSpinner size="xl" />
          <p className="text-brand-600 font-medium">Chargement des détails de la session...</p>
        </div>
      </div>
    );
  }

  // Indicateur de polling pour les non-main-users en attente
  const isPolling = initialLoadDone && !isMainUser && !isOrdered;

  // Récupérer le nom de l'utilisateur depuis sessionData ou fallback sur email
  const getUserName = () => {
    return sessionData?.user_command?.user_name || user?.email || "Utilisateur";
  };

  const getUserEmail = () => {
    return sessionData?.user_command?.user_email || user?.email || "Utilisateur";
  };

  // Une session créée avant l'ajout du champ « Nom du bénéficiaire » n'a pas ce nom : l'email du propriétaire le remplace
  const beneficiaryName = sessionData?.beneficiary_name || email;

  const isPayingParticipant = !isMainUser && !sessionData?.is_paid_by_company;
  // Le lien Fritzy omet les commandes non payées, sauf celle du propriétaire et celles d'une session payée par la société
  const isOrderLeftOut =
    isPayingParticipant &&
    isOrdered &&
    userItems.length > 0 &&
    !hasPaid &&
    !isSessionFromBeforePayFirst(sessionData?.created_at);

  const mustPayToBeIncluded = isPayingParticipant && !isOrdered && userTotal > 0 && !hasPaid;
  const isPaidOrderAwaitingGroupOrder = isPayingParticipant && !isOrdered && hasPaid;

  const getHeroMascot = () => {
    if (isOrderLeftOut) {
      return { src: "/mascot/sad.svg", alt: "La mascotte pleure, ses frites sont ramollies" };
    }

    if (mustPayToBeIncluded) {
      return { src: "/mascot/to-pay.svg", alt: "La mascotte tend la main, un euro dans chaque œil" };
    }

    return { src: "/mascot/hug.svg", alt: "La mascotte serre un cœur dans ses bras" };
  };

  const heroMascot = getHeroMascot();

  const getRegisteredOrderTitle = () => {
    if (isOrdered) return "Commande confirmée !";
    if (isPaidOrderAwaitingGroupOrder) return "Commande payée !";
    return "Commande ajoutée !";
  };

  const paymentReference = `OnlyFries ${sessionCode} ${getUserName()}`;

  // Récapitulatif de commande pour les non-main users
  const orderSummary = !isMainUser && userItems.length > 0 && (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4, delay: 0.3 }}
    >
      <h2 className="text-2xl font-bold text-brand-800 mb-4 text-center">
        Récapitulatif de votre commande
      </h2>
      <UserOrderCard
        userEmail={getUserEmail()}
        userName={getUserName()}
        userId={userId.userId}
        items={userItems}
        serviceFee={serviceFee}
      />
    </motion.div>
  );

  return (
    <div className="bg-cream-300 flex-1 relative">
      {/* Bouton retour - caché si la commande groupée est passée ou si la commande de la personne est payée */}
      {!isOrdered && !hasPaid && (
        <Link
          to={`/session/${sessionCode}`}
          className="absolute top-[2vh] left-8 z-10 inline-flex items-center gap-2 px-4 py-2 text-brand-700 hover:text-brand-800 hover:bg-cream-400/60 rounded-xl transition-all duration-200 backdrop-blur-sm"
        >
          <svg
            xmlns="http://www.w3.org/2000/svg"
            className="h-5 w-5"
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M15 19l-7-7 7-7"
            />
          </svg>
          Retour au menu
        </Link>
      )}

      {/* Contenu principal */}
      <div className="px-4 sm:px-6 lg:px-8 pt-2 pb-8">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4 }}
          className="max-w-4xl mx-auto space-y-6"
        >
          {/* Hero Section avec image et message principal */}
          <div className="text-center space-y-6">
            <motion.img
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              transition={{ duration: 0.4, delay: 0.1 }}
              src={heroMascot.src}
              className="w-48 mx-auto"
              alt={heroMascot.alt}
            />
            
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: 0.2 }}
              className="space-y-4"
            >
              {isMainUser ? (
                <>
                  <div className="flex items-center justify-center gap-3">
                  <div className="shrink-0 w-12 h-12 bg-success-500 rounded-full flex items-center justify-center">
                      <svg className="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M5 13l4 4L19 7"/>
                      </svg>
                    </div>
                    <h1 className="text-3xl font-bold text-brand-800">
                      Commande ajoutée !
                    </h1>
                  </div>
                  <p className="text-lg text-brand-700 max-w-2xl mx-auto">
                    Parfait ! Vous êtes maintenant l'administrateur de cette session. Votre commande a été ajoutée avec succès.
                  </p>
                </>
              ) : isOrderLeftOut ? (
                <>
                  <h1 className="text-3xl font-bold text-warning-700">Commande non incluse</h1>
                  <p className="text-lg text-brand-700 max-w-2xl mx-auto">
                    Votre commande n'a pas été incluse dans la commande groupée, car elle n'a pas été payée.
                  </p>
                </>
              ) : mustPayToBeIncluded ? (
                <>
                  <h1 className="text-3xl font-bold text-warning-700">Plus qu'une étape : payez votre commande</h1>
                  <p className="text-lg text-brand-700 max-w-2xl mx-auto">
                    Votre commande ne sera envoyée à la friterie qu'une fois payée.
                  </p>
                </>
              ) : (
                <>
                  <div className="flex items-center justify-center gap-3">
                    <div className="shrink-0 w-12 h-12 bg-success-500 rounded-full flex items-center justify-center">
                      <svg className="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M5 13l4 4L19 7"/>
                      </svg>
                    </div>
                    <h1 className="text-3xl font-bold text-brand-800">
                      {getRegisteredOrderTitle()}
                    </h1>
                  </div>
                  <p className="text-lg text-brand-700 max-w-2xl mx-auto">
                    {isOrdered 
                      ? "Excellente nouvelle ! La commande groupée a été confirmée et envoyée ! 🎉"
                      : "Merci d'avoir commandé sur OnlyFries ! 🍟 Votre commande a été ajoutée à la session."
                    }
                  </p>
                </>
              )}
            </motion.div>
          </div>

          {!mustPayToBeIncluded && orderSummary}

          {/* Section d'information pour les main users */}
          {isMainUser ? (
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.4, delay: 0.4 }}
            >
              <Card 
                variant="elevated" 
                padding="lg" 
                className="bg-cream-200 backdrop-blur-sm border-none"
              >
                <div className="space-y-4">
                  <div className="flex items-center gap-3 mb-4">
                    <div className="w-8 h-8 bg-cream-200 rounded-lg flex items-center justify-center">
                      <svg className="w-5 h-5 text-brand-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"/>
                      </svg>
                    </div>
                    <h3 className="text-lg font-semibold text-brand-800">Instructions pour l'administrateur</h3>
                  </div>
                  <div className="bg-cream-200 rounded-lg p-4">
                    <p className="text-brand-700">
                      Attendez que tous les participants aient passé leur commande avant de finaliser la commande groupée. 
                      Vous pourrez voir le récapitulatif complet en bas de page.
                    </p>
                  </div>
                </div>
              </Card>
            </motion.div>
          ) : !isOrderLeftOut && (
            /* Bloc unifié pour les non-main users : statut + paiement */
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.4, delay: 0.4 }}
            >
              <Card 
                variant="elevated" 
                padding="lg" 
                className="bg-cream-200 backdrop-blur-sm border-none"
              >
                <div className="space-y-6">
                  {/* Section statut */}
                  {!mustPayToBeIncluded && (
                    <div>
                      <div className="flex items-center gap-3 mb-4">
                        <div className="w-8 h-8 bg-cream-200 rounded-lg flex items-center justify-center">
                          {isPolling ? (
                            <LoadingSpinner size="sm" />
                          ) : (
                            <svg className="w-5 h-5 text-success-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M5 13l4 4L19 7"/>
                            </svg>
                          )}
                        </div>
                        <h3 className="text-lg font-semibold text-brand-800">
                          {isOrdered ? "Commande finalisée" : "En attente de confirmation"}
                        </h3>
                      </div>
                      <div className="bg-cream-200 rounded-lg p-4 mb-4">
                        {isPolling ? (
                          <div className="text-center space-y-3">
                            <p className="text-warning-700">
                              L'administrateur de la session doit confirmer que la commande groupée a été passée.
                            </p>
                            <div className="flex items-center justify-center gap-2 text-sm text-neutral-600">
                              <span>Vérification automatique toutes les 5 secondes...</span>
                            </div>
                          </div>
                        ) : (
                          <p className="text-success-700">
                            Votre commande a été envoyée avec succès ! Vous devriez recevoir votre délicieuse commande bientôt. 🍟
                          </p>
                        )}
                      </div>
                    </div>
                  )}

                  {/* Section paiement */}
                  {userTotal > 0 && !sessionData?.is_paid_by_company && (
                    <div className=" border-cream-300">
                      {/* <div className="flex items-center gap-3 mb-4">
                        <div className="w-8 h-8 rounded-lg flex items-center justify-center">
                          {hasPaid ? (
                            <svg className="w-5 h-5 text-success-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M5 13l4 4L19 7"/>
                            </svg>
                          ) : (
                            <svg className="w-5 h-5 text-warning-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1"/>
                            </svg>
                          )}
                        </div>
                        <h3 className="text-lg font-semibold text-brand-800">
                          {hasPaid ? "Remboursement effectué !" : (isOrdered ? "Paiement requis" : "Paiement en attente")}
                        </h3>
                      </div> */}
                      
                      <div className="bg-cream-100 rounded-lg p-6">
                        {hasPaid ? (
                          <div className="text-center space-y-4">
                            <div className="flex items-center justify-center gap-3">
                              <div>
                                <h4 className="text-lg font-semibold text-success-700">Parfait !</h4>
                                <p className="text-success-700">Vous avez confirmé avoir payé {amount.toFixed(2)}€</p>
                              </div>
                            </div>
                            <p className="text-brand-700 text-sm">
                              Votre commande n'est plus modifiable. Pour un changement, contactez l'administrateur de la session.
                            </p>
                            <p className="text-brand-700 text-sm">
                              Merci d'avoir utilisé OnlyFries ! 🍟
                            </p>
                          </div>
                        ) : (
                          <div className="text-center space-y-4">
                            <p className="text-brand-700 text-base break-words">
                              Scannez ce QR Code avec votre application bancaire pour payer{' '}
                              <span className="font-bold text-brand-800 text-lg">{amount.toFixed(2)}€</span> à{' '}
                              <span className="font-semibold text-brand-800">{beneficiaryName}</span> sur le compte suivant :{' '}
                              <span className="font-semibold text-brand-800">{iban}</span>
                            </p>
                            <div className="flex justify-center">
                              <SepaQr
                                iban={iban}
                                name={beneficiaryName}
                                amount={amount}
                                remittance={paymentReference}
                                className="mx-auto"
                              />
                            </div>
                            <div className="pt-2 border-t border-cream-200">
                              <button
                                onClick={() => setIsConfirmationOpen(true)}
                                disabled={isMarkingAsPaid}
                                className="inline-flex items-center gap-2 px-6 py-3 bg-success-600 hover:bg-success-700 disabled:bg-success-300 text-white font-medium rounded-lg transition-colors duration-200"
                              >
                                {isMarkingAsPaid ? (
                                  <>
                                    <LoadingSpinner size="sm" />
                                    Confirmation en cours...
                                  </>
                                ) : (
                                  <>
                                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M5 13l4 4L19 7"/>
                                    </svg>
                                    J'ai payé
                                  </>
                                )}
                              </button>
                              <p className="text-xs text-neutral-500 mt-2">
                                Cliquez uniquement après avoir effectué le paiement
                              </p>
                            </div>
                          </div>
                        )}
                      </div>
                    </div>
                  )}
                </div>
              </Card>
            </motion.div>
          )}

          {isConfirmationOpen && (
            <ConfirmationModal
              question="Vous avez bien payé ?"
              detail="Après ce clic, votre commande n'est plus modifiable."
              confirmLabel="J'ai payé"
              cancelLabel="Annuler"
              onConfirm={() => {
                setIsConfirmationOpen(false);
                markAsPaid();
              }}
              onCancel={() => setIsConfirmationOpen(false)}
            />
          )}

          {/* Tant que le paiement est attendu, il vient juste sous le titre, avant le récapitulatif */}
          {mustPayToBeIncluded && orderSummary}

          {isMainUser && (
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.4, delay: 0.4 }}
            >
              <SessionDetailsPage userId={userId.userId} />
            </motion.div>
          )}
        </motion.div>
      </div>
    </div>
  );
}; 