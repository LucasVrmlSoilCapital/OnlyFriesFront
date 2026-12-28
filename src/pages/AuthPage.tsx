import React from "react";
import { Banner, Button, Field, TextLink } from "../components/design";
import { BLOCK_CLASSES } from "../components/design/blockClasses";
import { SHAKE_CLASSES } from "../components/design/shakeClasses";
import { useAuthPageLogic } from "../hooks";
import type { AuthFailure } from "../hooks/useAuthPageLogic";

// La longueur minimale réglée dans Supabase, lue sur le projet en ligne le 2026-12-28 : la changer ici si le réglage change.
const MIN_PASSWORD_LENGTH = 6;

// Les échecs sans champ précis ; les autres s'affichent sous leur champ.
const BANNERS_BY_FAILURE: Partial<Record<AuthFailure, { variant: "alert" | "neutral"; tag: string; text: string }>> = {
  signInFailed: { variant: "alert", tag: "ERREUR", text: "Email ou mot de passe incorrect." },
  signUpFailed: { variant: "alert", tag: "ERREUR", text: "Le compte n'a pas pu être créé. Réessayez." },
  emailToConfirm: {
    variant: "neutral",
    tag: "INFO",
    text: "Compte créé. Confirmez votre adresse depuis l'email reçu, puis connectez-vous.",
  },
};

const AuthPage: React.FC = () => {
  const {
    isSignUp,
    email,
    setEmail,
    password,
    setPassword,
    loading,
    failure,
    handleSubmit,
    toggleMode,
  } = useAuthPageLogic();
  const title = isSignUp ? "Créer un compte" : "Connexion";
  // La classe part à l'essai suivant avec le bandeau : le bloc tremble à nouveau à chaque échec.
  const shakeClasses = failure === "signInFailed" ? SHAKE_CLASSES : "";

  // La marge négative fait passer le fond jaune derrière le bord festonné de la barre du haut.
  return (
    <div data-testid="auth-page" className="-mt-6 flex flex-1 items-center justify-center bg-page px-edge pb-section pt-6 text-left font-body text-body text-ink">
      <div className="w-full max-w-md pt-between">
        <section aria-label={title} className={`flex flex-col gap-between p-between ${BLOCK_CLASSES} ${shakeClasses}`}>
          <div className="space-y-tight text-center">
            <img src="/mascot/hungry.svg" alt="" data-testid="auth-mascot" className="mx-auto h-40" />
            <h1 className="font-display text-title">{title}</h1>
            <p>{isSignUp ? "Créez votre compte pour commander." : "Connectez-vous pour commander."}</p>
          </div>

          <form onSubmit={handleSubmit} className="flex flex-col gap-between">
            <Field
              label="Adresse email"
              type="email"
              autoComplete="email"
              required
              placeholder="votre@email.com"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              error={failure === "emailAlreadyUsed" ? "Un compte existe déjà avec cet email." : undefined}
            />
            <Field
              label="Mot de passe"
              type="password"
              autoComplete="current-password"
              required
              placeholder="Votre mot de passe"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              error={
                failure === "passwordTooShort"
                  ? `Le mot de passe doit compter au moins ${MIN_PASSWORD_LENGTH} caractères.`
                  : undefined
              }
            />
            <FailureBanner failure={failure} />
            <Button type="submit" busy={loading}>
              {loading ? "Chargement..." : isSignUp ? "S'inscrire" : "Se connecter"}
            </Button>
          </form>

          <div className="text-center">
            <TextLink onClick={toggleMode}>
              {isSignUp ? "Déjà un compte ? Se connecter" : "Pas de compte ? S'inscrire"}
            </TextLink>
          </div>
        </section>
      </div>
    </div>
  );
};

const FailureBanner: React.FC<{ failure: AuthFailure | null }> = ({ failure }) => {
  const banner = failure && BANNERS_BY_FAILURE[failure];
  if (!banner) {
    return null;
  }

  return (
    <Banner variant={banner.variant} tag={banner.tag}>
      {banner.text}
    </Banner>
  );
};

export { AuthPage };
