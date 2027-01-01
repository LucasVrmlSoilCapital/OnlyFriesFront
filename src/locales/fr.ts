import type { en } from "./en";

export const fr: typeof en = {
  // common
  common: {
    errorTag: "ERREUR",
    infoTag: "INFO",
    closedTag: "FERMÉ",
    cancel: "Annuler",
    close: "Fermer",
    loading: "Chargement",
    backToStartPage: "Retour à l'accueil",
    topBar: {
      copySessionLink: "Copier le lien de la session {{code}}",
      session: "Session",
      copied: "Copié",
      copiedSticker: "Copié !",
    },
    account: {
      title: "Mon compte",
      profile: "Mon profil",
      signOut: "Se déconnecter",
    },
    categories: {
      label: "Catégories",
      all: "Tout",
    },
    tile: {
      add: "Ajouter {{name}}",
    },
    receipt: {
      empty: "Votre panier est vide.",
      remove: "Retirer {{name}}",
      serviceFee: "Frais de service Fritzy",
      total: "Total",
    },
    paid: "Payé",
    mascot: {
      asleep: "Bintje dort",
      lost: "Bintje a perdu son chemin",
      waving: "Bintje salue de la main",
    },
  },

  // signIn
  signIn: {
    signInForm: {
      title: "Connexion",
      intro: "Connectez-vous pour commander.",
      submit: "Se connecter",
      switchToSignUp: "Pas de compte ? S'inscrire",
    },
    signUpForm: {
      title: "Créer un compte",
      intro: "Créez votre compte pour commander.",
      submit: "S'inscrire",
      switchToSignIn: "Déjà un compte ? Se connecter",
    },
    submitting: "Chargement...",
    email: {
      label: "Adresse email",
      placeholder: "votre@email.com",
      alreadyUsed: "Un compte existe déjà avec cet email.",
    },
    password: {
      label: "Mot de passe",
      placeholder: "Votre mot de passe",
      tooShort_one: "Le mot de passe doit compter au moins {{count}} caractère.",
      tooShort_other: "Le mot de passe doit compter au moins {{count}} caractères.",
    },
    failure: {
      signInFailed: "Email ou mot de passe incorrect.",
      signUpFailed: "Le compte n'a pas pu être créé. Réessayez.",
      emailToConfirm: "Compte créé. Confirmez votre adresse depuis l'email reçu, puis connectez-vous.",
    },
  },

  // start
  start: {
    closed: {
      forNow: "La friterie est fermée pour le moment.",
      reopening: "La friterie est fermée. Elle rouvre {{day}} à {{hours}}h{{minutes}}.",
    },
    closedConfirmation: {
      question: "Créer la session quand même ?",
      questionWithReopening: "Elle rouvre {{day}} à {{hours}}h{{minutes}}. Créer la session quand même ?",
    },
  },

  // session
  session: {
  },

  // order
  order: {
  },

  // payment
  payment: {
  },

  // profile
  profile: {
    language: "Langue",
  },

  // errors
  errors: {
  },

  // design
  design: {
  },

  // game
  game: {
  },
};
