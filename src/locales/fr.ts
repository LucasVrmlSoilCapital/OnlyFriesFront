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
      placeholder: "IBAN belge (BE) ou français (FR)",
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
      linkOnSessionPage: "Première commande sur Fritzy ?",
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
    unnamedPerson: "Utilisateur",
    summaryTitle: "Récapitulatif de votre commande",
    backToMenu: "Retour au menu",
    mascot: {
      carryingOrder: "Bintje porte la commande dans un sac",
      crying: "Bintje pleure, ses frites sont ramollies",
      askingForPayment: "Bintje tend la main, un euro dans chaque œil",
      huggingHeart: "Bintje serre un cœur dans ses bras",
    },
    heading: {
      orderPlaced: {
        title: "Commande passée !",
        text: "Il ne reste plus qu'à aller la chercher.",
      },
      ordersClosed: {
        title: "Commandes clôturées",
        text: "Passez la commande sur Fritzy, puis confirmez-la en bas de page.",
      },
      sessionOpen: {
        title: "Votre session est ouverte",
        text: "Vous êtes l'administrateur de cette session.",
      },
      ownerOrderAdded: {
        title: "Commande ajoutée !",
        text: "Parfait ! Vous êtes maintenant l'administrateur de cette session. Votre commande a été ajoutée avec succès.",
      },
      leftOut: {
        title: "Commande non incluse",
        text: "Votre commande n'a pas été incluse dans la commande groupée, car elle n'a pas été payée. Si vous avez déjà envoyé l'argent, demandez à {{ownerName}} de vous rembourser.",
      },
      tooLate: {
        title: "Trop tard, les commandes sont clôturées",
        text: "Votre commande n'est pas payée, elle ne sera pas incluse. Si vous avez déjà envoyé l'argent, prévenez {{ownerName}} tout de suite.",
      },
      toPay: {
        title: "Plus qu'une étape : payez votre commande",
        text: "Votre commande ne sera envoyée à la friterie qu'une fois payée.",
      },
      confirmed: {
        title: "Commande confirmée !",
        text: "Excellente nouvelle ! La commande groupée a été confirmée et envoyée !",
      },
      paidInClosedSession: {
        title: "Commande payée !",
        text: "Les commandes sont clôturées. {{ownerName}} passe la commande.",
      },
      paidTitle: "Commande payée !",
      addedTitle: "Commande ajoutée !",
      registeredText: "Merci d'avoir commandé sur OnlyFries ! Votre commande a été ajoutée à la session.",
    },
    ownerInstructions: {
      title: "Instructions pour l'administrateur",
      text: "Quand tout le monde a commandé et payé, clôturez les commandes en bas de page. Le lien Fritzy apparaît ensuite.",
    },
    groupOrder: {
      placedTitle: "Commande finalisée",
      awaitedTitle: "En attente de confirmation",
      awaitedText: "L'administrateur de la session doit confirmer que la commande groupée a été passée.",
      automaticCheck: "Vérification automatique toutes les 5 secondes...",
      placedText: "Votre commande a été envoyée avec succès ! Vous devriez recevoir votre délicieuse commande bientôt.",
    },
    done: {
      title: "Parfait !",
      amountPaid: "Vous avez confirmé avoir payé {{amount}}",
      locked: "Votre commande n'est plus modifiable. Pour un changement, contactez l'administrateur de la session.",
      thanks: "Merci d'avoir utilisé OnlyFries !",
    },
    request: {
      instructions:
        "Scannez ce QR Code avec votre application bancaire pour payer <bold>{{amount}}</bold> à <bold>{{beneficiaryName}}</bold> sur le compte suivant : <bold>{{iban}}</bold>",
      markAsPaid: "J'ai payé",
      confirming: "Confirmation en cours...",
      onlyAfterPaying: "Cliquez uniquement après avoir effectué le paiement",
      failed: "Le paiement n'a pas pu être enregistré. Réessayez.",
    },
    markAsPaidDialog: {
      question: "Vous avez bien payé ?",
      detail: "Après ce clic, votre commande n'est plus modifiable.",
    },
    receipt: {
      ownerTitle: "Votre commande",
      participantTitle: "Commande",
      unitPrice: "{{price}} pièce",
      comment: "Note : {{comment}}",
    },
    qrCode: {
      alt: "QR Code SEPA",
      generating: "Génération du QR…",
    },
  },

  // profile
  profile: {
    language: "Langue",
    window: {
      title: "Mon profil",
      picture: "Votre image",
      nickname: "Pseudo",
      save: "Enregistrer",
      saveFailed: "Le profil n'a pas pu être enregistré. Réessayez.",
    },
    accessoryGroups: {
      headwear: "Couvre-chef",
      eyewear: "Lunettes",
      face: "Visage",
      background: "Fond",
    },
    noAccessory: {
      headwear: "Aucun",
      eyewear: "Aucunes",
      face: "Rien",
      background: "Crème",
    },
    accessories: {
      paperHat: "Calot de friteur",
      crown: "Couronne du roi de la frite",
      belgianFlag: "Petit drapeau belge",
      ketchupSplash: "Giclée de ketchup",
      onionRingGlasses: "Rondelles d'oignon",
      sunglasses: "Lunettes noires",
      heartGlasses: "Cœurs au ketchup",
      divingMask: "Masque de plongée dans l'huile",
      moustache: "Moustache en guidon",
      beard: "Barbe de friteur",
      fryInMouth: "Frite au bec",
      bubbleGum: "Bulle de chewing-gum",
      yellowBackground: "Jaune frite",
      redBackground: "Rouge ketchup",
      greenBackground: "Vert cornichon",
      awningBackground: "Auvent de la baraque",
    },
  },

  // errors
  errors: {
    document: {
      title: "OnlyFries · Commander des frites ensemble",
      description: "Commandez vos frites à plusieurs : créez une session, partagez son code, et chacun ajoute sa commande.",
    },
    tooLate: {
      title: "Trop tard, les commandes sont clôturées",
      ownerClosed: "{{ownerName}} a clôturé les commandes de cette session. Rejoignez la prochaine un peu plus tôt !",
      ownerUnknown: "Rejoignez la prochaine session un peu plus tôt !",
      sadMascot: "Bintje pleure, ses frites sont ramollies",
    },
    notFound: {
      title: "Cette page n'existe pas",
      text: "Vérifiez l'adresse ou repartez de l'accueil.",
    },
  },

  // design
  design: {
    title: "Les styles d'OnlyFries",
    colors: {
      title: "Couleurs",
      role: {
        page: "Le fond de page, jaune frite",
        ink: "Le texte, les contours et les ombres",
        block: "Le fond d'un bloc : tuile, plaque, champ, fenêtre",
        paper: "Le ticket, le bandeau, le fond d'une image",
        action: "La seule action principale d'un écran",
        alert: "Pas payé, fermé, erreur",
        ok: "Payé, ouvert, réussi",
        disabled: "Le fond d'un contrôle désactivé",
        disabledInk: "Le texte d'un contrôle désactivé",
        fry: "Les frites, comme celles de Bintje",
      },
    },
    colorRules: {
      title: "Règles de couleur",
      whiteText: "Texte blanc sur action, alert et ok.",
      neverAsText: "Jamais action ni alert comme couleur de texte sur page.",
    },
    fonts: {
      title: "Polices",
      line: "<bold>{{name}}</bold> : {{familyAndWeights}}. {{role}}.",
      role: {
        display: "Les titres, les prix, les boutons",
        body: "Tout le reste",
        till: "Le ticket seulement",
      },
      sample: {
        display: "Une grande mitraillette 22,40 €",
        orderRule: "Votre commande part à la friterie quand elle est payée.",
        orderOptions: "Andalouse, sans sel, deuxième viande",
        receiptLine: "2× Brochette .... 9,00 €",
        receiptTotal: "TOTAL 22,40 €",
      },
    },
    shapes: {
      title: "Contour, ombres et arrondis",
      role: {
        outline: "Le contour de chaque bloc",
        blockShadow: "L'ombre d'un bloc",
        controlShadow: "L'ombre d'un petit contrôle",
        blockRadius: "L'arrondi d'un bloc",
        stickerRadius: "L'arrondi d'une étiquette de prix",
      },
    },
    spacingAndTextSizes: {
      title: "Espacements et tailles de texte",
    },
    spacing: {
      line: "<bold>{{name}}</bold> : {{value}}. {{role}}.",
      valueWithPhoneSize: "{{size}} ({{phoneSize}} sous 640px de large)",
      role: {
        tight: "Entre deux lignes ou deux petits contrôles d'un bloc",
        inside: "La marge intérieure d'un bloc",
        between: "Entre deux blocs, et entre un titre et son contenu",
        edge: "Entre le contenu et le bord de la page",
        section: "Au-dessus d'un titre de section, et entre la barre du haut et le titre de la page",
      },
    },
    textSizes: {
      line: "<bold>text-{{name}}</bold> : {{size}}, interligne {{lineHeight}}. {{role}}.",
      sample: "Une grande mitraillette",
      role: {
        figure: "Un nombre seul, en grand, en display",
        title: "Le titre de la page, en display",
        heading: "Un titre de section, en display",
        body: "Le texte par défaut",
        note: "Un détail sous une ligne : options, rôle, indication",
      },
    },
    mascot: {
      title: "Mascotte",
      neverOnInk: "Jamais sur ink : son contour y disparaît.",
      imageAlt: "Bintje, version {{name}}",
      situation: {
        rest: "Le logo de la barre du haut",
        welcome: "La page de départ",
        hungry: "La connexion et le panier vide",
        toPay: "La commande envoyée, à payer",
        hug: "La commande payée",
        sad: "Trop tard, ou commande non incluse",
        asleep: "La friterie fermée",
        lost: "La page introuvable",
        carrying: "La session fermée, pour son propriétaire",
      },
    },
    profilePicture: {
      title: "Image de profil",
      noAccessory: "Sans accessoire",
      headAlone: "La tête seule",
      together: "Ensemble",
      label: "Bintje, {{state}}",
      combination: {
        fryCook: "Le friteur",
        fryKing: "Le roi de la frite",
        diver: "Le plongeur",
        star: "La star",
      },
    },
    components: {
      title: "Composants",
    },
    demo: {
      replayAnimation: "Rejouer l'animation",
    },
    button: {
      title: "Bouton",
      mainNormal: "Principal, normal",
      mainDisabled: "Principal, désactivé",
      mainBusy: "Principal, occupé",
      secondaryNormal: "Secondaire, normal",
      secondaryDisabled: "Secondaire, désactivé",
      secondaryBusy: "Secondaire, occupé",
      joinSample: "Rejoindre",
      round: "Rond : ajouter un article",
      link: "Principal, un lien vers un autre site",
    },
    link: {
      title: "Lien",
      state: "Une action secondaire, dans le texte",
    },
    field: {
      title: "Champ",
      normal: "Normal",
      hinted: "Avec une indication",
      invalid: "En erreur",
      disabled: "Désactivé",
      hintSample: "Le code reçu de la personne qui a créé la session.",
      errorSample: "Aucune session avec ce code.",
    },
    checkbox: {
      title: "Case à cocher",
      unchecked: "Non cochée",
      checked: "Cochée",
    },
    animatedMascots: {
      title: "Mascottes animées",
      asleep: "Friterie fermée : les « z z z » montent en boucle",
      lost: "Perdu : le point d'interrogation penche en boucle",
      welcome: "Accueil : le bras salue deux fois",
    },
    badge: {
      title: "Badge",
      ok: "ok : payé, ouvert",
      alert: "alert : pas payé, fermé",
      neutral: "neutral : le reste",
      empty: "empty : rien pour l'instant",
      paidSample: "A payé",
      unpaidSample: "N'a pas payé",
      waitingSample: "En attente",
      emptySample: "Rien encore",
    },
    banner: {
      title: "Bandeau",
      alert: "alert : annoncé par un lecteur d'écran",
      neutral: "neutral : une information",
      reopeningDaySample: "mercredi",
      ordersLeaveSample: "Les commandes partent à la friterie à 11h30.",
    },
    topBar: {
      title: "Barre du haut",
      withSession: "Avec un code de session",
      noSession: "Sans code de session, pour une personne sans nom",
      copied: "Après un clic sur le code de la session",
      accountOpen: "Le bloc « Mon compte » ouvert",
    },
    categories: {
      title: "Catégories",
      state: "Une catégorie choisie, les autres non",
    },
    tile: {
      title: "Tuile",
      picture: "Avec une image",
      noPicture: "Sans image",
      options: "Avec des options",
      optionsSample: "Viande et sauce au choix",
    },
    receipt: {
      title: "Ticket",
      filled: "Rempli",
      empty: "Vide",
      emptyWithAction: "Vide, avec une action",
      bounce: "Après un ajout : la ligne ajoutée rebondit",
      replayBounce: "Rejouer le rebond",
    },
    paidReceipt: {
      title: "Ticket payé",
      state: "Payé : sans bouton pour retirer une ligne",
      sampleTitle: "Ma commande",
    },
    modal: {
      title: "Modale",
      confirmation: "Confirmation : avant « J'ai payé »",
      message: "Message : une action pour fermer",
      options: "Les options d'un article",
      openConfirmation: "Ouvrir la confirmation",
      openMessage: "Ouvrir le message",
      openOptions: "Ouvrir les options",
      answer: "Réponse : {{answer}}",
      missingCodeTitleSample: "Code de session manquant",
      missingCodeTextSample: "Veuillez entrer un code de session.",
    },
    fryRain: {
      title: "Pluie de frites",
      state: "Commande confirmée : une fois, pendant 3 secondes",
      start: "Faire pleuvoir les frites",
    },
    shake: {
      title: "Secousse",
      state: "Connexion refusée : le bloc tremble",
      blockSample: "Le bloc de connexion",
    },
    messageScreen: {
      title: "Écran de message",
      state: "Un message et le retour à l'accueil",
    },
    loading: {
      title: "Indicateur de chargement",
      spinner: "Seul",
      page: "Une page entière qui charge",
    },
    sampleMenu: {
      largeCone: "Grand cornet",
      noSalt: "Sans sel",
      chickenBurger: "Chicken burger",
      chickenBurgerOptions: "Algérienne, deuxième viande, fromage",
      skewer: "Brochette pilons de poulet",
      fricadelle: "Fricandelle",
      mitraillette: "Mitraillette",
      mitrailletteDescription: "Une demi-baguette, des frites, une viande et une sauce.",
      sauce: "Sauce",
      andalouse: "Andalouse",
      algerienne: "Algérienne",
      extras: "Suppléments",
      cheese: "Fromage",
      bacon: "Bacon",
      secondMeat: "Deuxième viande",
      fries: "Frites",
      snacks: "Snacks",
      sauces: "Sauces",
    },
  },

  // game
  game: {
    title: "Frites contre légumes",
    canvasLabel: "Le terrain de jeu",
    close: "Fermer le jeu",
    launcher: {
      title: "En attendant vos frites",
      intro: "Les légumes attaquent la friterie. Bintje a besoin de vous.",
      play: "Jouer en attendant",
    },
    startScreen: {
      title: "Les légumes attaquent la friterie !",
      goal: "Leurs coups remplissent votre barre de vitamines. Quand elle est pleine, vous êtes en bonne santé : c'est perdu.",
      play: "Jouer",
    },
    controls: {
      move: "Flèches ou ZQSD : se déplacer",
      sprint: "Maj (Shift) tenue : sprinter",
      aim: "Souris : viser",
      shoot: "Clic : tirer du ketchup",
      reload: "R : recharger le pot de ketchup",
      burger: "Clic droit ou barre d'espace : lancer un burger",
      autoShoot: "E : tir automatique, pour jouer sans souris",
      pause: "Échap : mettre en pause",
    },
    hud: {
      vitamins: "Vitamines",
      sprint: "Sprint",
      score: "Cholestérol <value>{{score}}</value>",
      wave: "Vague <value>{{wave}}</value>",
      burgers: "Burgers <value>{{burgers}}</value>",
      autoShooting: "Tir auto (E)",
    },
    pauseScreen: {
      title: "Jeu en pause",
      resume: "Reprendre",
      quit: "Quitter le jeu",
    },
    sound: {
      mute: "Couper le son",
      unmute: "Remettre le son",
    },
    ketchupPot: {
      label: "Ketchup",
      reloading: "Recharge…",
      reloadingForScreenReader: "Recharge en cours",
    },
    boosts: {
      mayo: "Mayonnaise : légumes ralentis",
      samurai: "Samouraï : tir en rafale",
      secondsLeft: "{{seconds}} s",
    },
    commandLine: {
      label: "Ligne de commande",
      fieldLabel: "Commande",
      unknownCommand: "commande introuvable : {{command}}",
    },
    upgradeChoice: {
      title: "Boss battu !",
      instruction: "Choisissez une amélioration",
      atHighestLevel: "Déjà au maximum",
      agria: "Agria, la patronne de la friterie, les bras croisés",
    },
    upgradesHeld: {
      label: "Améliorations",
    },
    upgrades: {
      multiShot: {
        name: { level1: "Double tir", level2: "Triple tir" },
        effect_one: "{{count}} giclée de ketchup à chaque tir, mais moins souvent",
        effect_other: "{{count}} giclées de ketchup à chaque tir, mais moins souvent",
      },
      blast: {
        name: { level1: "Méga burger", level2: "Méga burger ×2" },
        effect_one: "Explosion plus large, et {{count}} burger offert",
        effect_other: "Explosion plus large, et {{count}} burgers offerts",
      },
      sprint: {
        name: { level1: "Long sprint", level2: "Long sprint ×2" },
        effect_one: "La jauge tient {{count}} seconde de course",
        effect_other: "La jauge tient {{count}} secondes de course",
      },
    },
    endScreen: {
      title: "Overdose de vitamines !",
      score: "Cholestérol",
      newRecord: "Nouveau record !",
      replay: "Rejouer",
    },
    // From the lowest score to the highest.
    diagnoses: {
      tier1: "Artères impeccables",
      tier2: "Petit gras sous surveillance",
      tier3: "Sang légèrement mayonnaise",
      tier4: "Artères bien tartinées",
      tier5: "Appelez un cardiologue",
    },
    scoreboard: {
      sending: "Envoi du score…",
      refused: "Le serveur a refusé ce score : il n'entre pas au classement.",
      unavailable: "Le classement n'est pas disponible pour le moment.",
      bestScore: "Meilleur score : {{score}}",
      sessionTitle: "Cette session",
      allTimeTitle: "Depuis toujours",
      podiumTitle: "Podium de la session",
      namelessPlayer: "Anonyme",
      ownLineMark: " (vous)",
      cheaterTag: "Tricheur",
    },
    fullScoreboard: {
      title: "Tout le classement",
      unavailable: "Le classement n'est pas disponible pour le moment. Réessayez plus tard.",
    },
    bosses: {
      sprout: {
        name: "Le Roi Chou",
        arrival: "Le Roi Chou arrive !",
        fall: "LE ROI EST TOMBÉ !",
      },
      endive: {
        name: "Le Baron Chicon",
        arrival: "Le Baron Chicon arrive !",
        fall: "LE BARON EST TOMBÉ !",
      },
      duoArrival: "Le Roi et le Baron arrivent !",
    },
    waveBanner: "Vague {{wave}}",
    newcomers: {
      carrot: "Nouveau : la carotte !",
      broccoli: "Nouveau : le brocoli !",
      corn: "Nouveau : le maïs !",
      tomato: "Nouveau : la tomate !",
      peapod: "Nouveau : les petits pois !",
      chili: "Nouveau : le piment !",
      onion: "Nouveau : l'oignon !",
      mushroom: "Nouveau : le champignon !",
      garlic: "Nouveau : l'ail !",
    },
    shouts: {
      bossSlam: "BOUM !",
      burgerBlast: "SPLOTCH !",
      mayoPickup: "MAYO !",
      samuraiPickup: "SAMOURAÏ !",
      shedding: "IL SE DÉPOUILLE !",
    },
    // A new line in a board's entry is a new line on the board.
    signs: {
      stand: "FRITERIE ONLYFRIES",
      station: "GARE",
      sack: "PATATES",
      ketchupBarrel: "KETCHUP",
      mayoBarrel: "MAYO",
      menuBoard: "FRITES 3,00\nSAUCE 0,90\nSALADE 0,00",
      vegetableOfTheDayBoard: "LÉGUME DU JOUR :\nLA POMME\nDE TERRE",
      noVitaminsBoard: "GARANTI\nSANS VITAMINES\nDEPUIS 1987",
      fiveADayBoard: "5 FRUITS ET LÉGUMES\nPAR JOUR ?\nPAS ICI.",
      livingSoilBoard: "SOL VIVANT,\nFRITES HEUREUSES",
      saladBoard: "SALADE :\nEN RUPTURE DEPUIS\nL'OUVERTURE",
    },
  },
};
