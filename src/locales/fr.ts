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
    header: {
      title: "Bienvenue sur OnlyFries !",
      subtitle: "Créez ou rejoignez une session pour commander ensemble",
    },
    createSession: {
      title: "Créer une session",
      intro: "Démarrez une nouvelle session de commande",
      submit: "Créer la session",
      submitting: "Création en cours...",
      failed: "La session n'a pas pu être créée. Réessayez.",
    },
    joinSession: {
      title: "Rejoindre une session",
      intro: "Entrez le code pour participer",
      codeLabel: "Code de session",
      codePlaceholder: "Entrez le code partagé",
      submit: "Rejoindre la session",
      submitting: "Connexion en cours...",
      failed: "Impossible de rejoindre cette session. Vérifiez le code, puis réessayez.",
    },
    iban: {
      label: "IBAN",
      placeholder: "Votre IBAN belge (BE) ou français (FR)",
      required: "L'IBAN est requis",
      unsupportedCountry: "Seuls les IBAN belges (BE) et français (FR) sont acceptés",
      belgianLength: "Un IBAN belge doit contenir 16 caractères",
      frenchLength: "Un IBAN français doit contenir 27 caractères",
      invalidCharacters: "L'IBAN contient des caractères invalides",
      wrongChecksum: "L'IBAN est invalide (somme de contrôle incorrecte)",
    },
    beneficiaryName: {
      label: "Nom du bénéficiaire",
      placeholder: "Le nom du titulaire du compte",
    },
    paidByCompany: "C'est la maison qui offre",
    friterie: {
      name: "Friterie : {{name}}",
      chooseAnother: "Choisir une autre friterie",
    },
    picker: {
      title: "Choisir une friterie",
      failed: "Fritzy ne donne pas la liste des friteries. Réessayez plus tard.",
      positionUnavailable:
        "Votre position n'est pas disponible. Voici les friteries autour de la {{name}}, avec leur distance depuis celle-ci.",
      openToday: "Ouverte aujourd'hui",
      closedToday: "Fermée aujourd'hui",
      chosen: "Choisie",
    },
    fritzyHelp: {
      link: "Comment passer la commande sur Fritzy ?",
      title: "Première commande sur Fritzy",
      intro:
        "Pour que le panier Fritzy se remplisse tout seul avec la commande, faites ces étapes une seule fois, sur un ordinateur.",
      installTampermonkeyStep:
        "Installez Tampermonkey : ouvrez le lien de votre navigateur, cliquez sur «\u00a0Ajouter à Google Chrome\u00a0» ou «\u00a0Ajouter à Firefox\u00a0», puis confirmez dans la fenêtre qui s'affiche.",
      chromeLink: "Tampermonkey pour Chrome",
      firefoxLink: "Tampermonkey pour Firefox",
      firefoxUrl: "https://addons.mozilla.org/fr/firefox/addon/tampermonkey/",
      allowScriptsStep:
        "Sur Chrome seulement (avec Firefox, passez à l'étape 3) : cliquez sur la pièce de puzzle en haut à droite, faites un clic droit sur Tampermonkey, choisissez «\u00a0Gérer l'extension\u00a0», puis activez «\u00a0Autoriser les scripts utilisateur\u00a0».",
      installScriptStep: "Ouvrez le lien ci-dessous, puis cliquez sur «\u00a0Installer\u00a0» dans l'onglet qui s'ouvre.",
      installScriptLink: "Installer le script Fritzy",
    },
    closed: {
      forNow: "La friterie est fermée pour le moment.",
      reopening: "La friterie est fermée. Elle rouvre {{day}} à {{hours}}h{{minutes}}.",
    },
    closedConfirmation: {
      title: "La friterie est fermée",
      question: "Créer la session quand même ?",
      questionWithReopening: "Elle rouvre {{day}} à {{hours}}h{{minutes}}. Créer la session quand même ?",
    },
  },

  // session
  session: {
    title: "La session",
    summary: {
      title: "Résumé total",
      orderCount_one: "{{count}} commande",
      orderCount_other: "{{count}} commandes",
      collectedServiceFees: "+ {{amount}} de frais de service Fritzy collectés",
      orderOnFritzy: "Commander sur Fritzy",
      fritzySetupHelp: "Première commande sur Fritzy ?",
      orderConfirmed: "Commande confirmée ! Les participants le voient sur leur page.",
      closeOrders: "Clôturer les commandes",
      reopenOrders: "Rouvrir les commandes",
      confirmOrder: "Confirmer que la commande est passée",
      confirmingOrder: "Confirmation en cours...",
    },
    failedStep: {
      closing: "La clôture n'a pas pu être enregistrée. Réessayez.",
      reopening: "La réouverture n'a pas pu être enregistrée. Réessayez.",
      confirmation: "La confirmation n'a pas pu être enregistrée. Réessayez.",
    },
    missingFritzyLink: {
      unreachable: "Fritzy ne répond pas : le lien de commande manque. Rechargez la page dans quelques minutes.",
      unreadable: "Fritzy a changé son menu : le lien de commande ne peut pas être créé. Prévenez Max.",
    },
    participants: {
      title: "Statut des participants",
      unpaid: "Pas payé",
      ordered: "A commandé",
      nothingToPay: "Rien à payer",
      noOrder: "Pas de commande",
    },
    orders: {
      empty: "Aucune commande pour le moment",
      ownerReceiptTitle: "Votre commande",
      participantReceiptTitle: "Commande",
    },
    loadFailure: "La session n'a pas pu être chargée. Rechargez la page.",
    openFailure: {
      title: "Impossible d'ouvrir la session {{code}}",
      text: "Vérifiez le code ou réessayez plus tard.",
    },
  },

  // order
  order: {
    manageSession: "Gérer la session",
    menu: {
      loading: "Chargement du menu...",
      unreachable: {
        title: "Menu indisponible",
        text: "Fritzy ne répond pas. Rechargez la page dans quelques minutes.",
      },
      unreadable: {
        title: "Menu illisible",
        text: "Fritzy a changé son menu et OnlyFries ne sait plus le lire. Prévenez Max.",
      },
      unnamedItem: "Item",
      unnamedCategory: "Catégorie",
    },
    options: {
      unnamedOption: "Option",
      unnamedChoice: "Choix",
      maximum_one: "Maximum {{count}} choix",
      maximum_other: "Maximum {{count}} choix",
      quantity: "Quantité",
      decreaseQuantity: "Diminuer la quantité",
      increaseQuantity: "Augmenter la quantité",
      total: "Total",
      add: "Ajouter",
    },
    cart: {
      title: "Mon panier",
      open: "Voir le panier",
      close: "Fermer le panier",
      loading: "Chargement du panier...",
      itemCount_one: "{{count}} article",
      itemCount_other: "{{count}} articles",
      submit: "Valider ma commande",
      submitting: "Validation en cours...",
      replacedUntilPaid: "Tant que vous n'avez pas payé, une nouvelle commande remplace la précédente.",
      paidOrderLocked: "Votre commande est déjà payée, elle n'est plus modifiable. Pour un changement, contactez l'administrateur de la session.",
    },
    lastOrder: {
      take: "Comme la dernière fois",
      notAddedTitle: "Pas ajouté à votre panier, le menu a changé :",
      notAddedChoice: "{{choice}} ({{item}})",
      chooseAgain: "{{item}} : choisissez à nouveau {{groups}}",
      quotedGroup: "« {{group}} »",
    },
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
