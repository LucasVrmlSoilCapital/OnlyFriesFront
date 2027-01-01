// The reference language: fr.ts is typed against this file. Each area has its own section.
export const en = {
  // common
  common: {
    errorTag: "ERROR",
    infoTag: "INFO",
    closedTag: "CLOSED",
    cancel: "Cancel",
    close: "Close",
    loading: "Loading",
    backToStartPage: "Back to the start page",
    topBar: {
      copySessionLink: "Copy the link of session {{code}}",
      session: "Session",
      copied: "Copied",
      copiedSticker: "Copied!",
    },
    account: {
      title: "My account",
      profile: "My profile",
      signOut: "Sign out",
    },
    categories: {
      label: "Categories",
      all: "All",
    },
    tile: {
      add: "Add {{name}}",
    },
    receipt: {
      empty: "Your cart is empty.",
      remove: "Remove {{name}}",
      serviceFee: "Fritzy service fee",
      total: "Total",
    },
    paid: "Paid",
    mascot: {
      asleep: "Bintje is sleeping",
      lost: "Bintje is lost",
      waving: "Bintje is waving",
    },
  },

  // signIn
  signIn: {
    signInForm: {
      title: "Sign in",
      intro: "Sign in to order.",
      submit: "Sign in",
      switchToSignUp: "No account? Sign up",
    },
    signUpForm: {
      title: "Create an account",
      intro: "Create your account to order.",
      submit: "Sign up",
      switchToSignIn: "Already have an account? Sign in",
    },
    submitting: "Loading...",
    email: {
      label: "Email address",
      placeholder: "your@email.com",
      alreadyUsed: "An account with this email already exists.",
    },
    password: {
      label: "Password",
      placeholder: "Your password",
      tooShort_one: "The password must have at least {{count}} character.",
      tooShort_other: "The password must have at least {{count}} characters.",
    },
    failure: {
      signInFailed: "Wrong email or password.",
      signUpFailed: "The account could not be created. Try again.",
      emailToConfirm: "Account created. Confirm your address from the email you received, then sign in.",
    },
  },

  // start
  start: {
    header: {
      title: "Welcome to OnlyFries!",
      subtitle: "Create or join a session to order together",
    },
    createSession: {
      title: "Create a session",
      intro: "Start a new order session",
      submit: "Create the session",
      submitting: "Creating...",
      failed: "The session could not be created. Try again.",
    },
    joinSession: {
      title: "Join a session",
      intro: "Enter the code to take part",
      codeLabel: "Session code",
      codePlaceholder: "Enter the shared code",
      submit: "Join the session",
      submitting: "Joining...",
      failed: "This session cannot be joined. Check the code, then try again.",
    },
    iban: {
      label: "IBAN",
      placeholder: "Your Belgian (BE) or French (FR) IBAN",
      required: "The IBAN is required",
      unsupportedCountry: "Only Belgian (BE) and French (FR) IBANs are accepted",
      belgianLength: "A Belgian IBAN must have 16 characters",
      frenchLength: "A French IBAN must have 27 characters",
      invalidCharacters: "The IBAN contains invalid characters",
      wrongChecksum: "The IBAN is invalid (wrong checksum)",
    },
    beneficiaryName: {
      label: "Beneficiary name",
      placeholder: "The name of the account holder",
    },
    paidByCompany: "The company pays",
    friterie: {
      name: "Friterie: {{name}}",
      chooseAnother: "Choose another friterie",
    },
    picker: {
      title: "Choose a friterie",
      failed: "Fritzy does not give the list of friteries. Try again later.",
      positionUnavailable:
        "Your position is not available. Here are the friteries around {{name}}, with their distance from it.",
      openToday: "Open today",
      closedToday: "Closed today",
      chosen: "Chosen",
    },
    fritzyHelp: {
      link: "How do I place the order on Fritzy?",
      title: "First order on Fritzy",
      intro: "To make the Fritzy cart fill itself with the order, do these steps once, on a computer.",
      installTampermonkeyStep:
        "Install Tampermonkey: open the link for your browser, click “Add to Chrome” or “Add to Firefox”, then confirm in the window that appears.",
      chromeLink: "Tampermonkey for Chrome",
      firefoxLink: "Tampermonkey for Firefox",
      firefoxUrl: "https://addons.mozilla.org/en-US/firefox/addon/tampermonkey/",
      allowScriptsStep:
        "On Chrome only (with Firefox, go to step 3): click the puzzle piece at the top right, right-click Tampermonkey, choose “Manage extension”, then turn on “Allow User Scripts”.",
      installScriptStep: "Open the link below, then click “Install” in the tab that opens.",
      installScriptLink: "Install the Fritzy script",
    },
    closed: {
      forNow: "The friterie is closed for now.",
      reopening: "The friterie is closed. It reopens on {{day}} at {{hours}}:{{minutes}}.",
    },
    closedConfirmation: {
      title: "The friterie is closed",
      question: "Create the session anyway?",
      questionWithReopening: "It reopens on {{day}} at {{hours}}:{{minutes}}. Create the session anyway?",
    },
  },

  // session
  session: {
    title: "The session",
    summary: {
      title: "Summary",
      orderCount_one: "{{count}} order",
      orderCount_other: "{{count}} orders",
      collectedServiceFees: "+ {{amount}} in Fritzy service fees collected",
      orderOnFritzy: "Order on Fritzy",
      fritzySetupHelp: "First order on Fritzy?",
      orderConfirmed: "Order confirmed! The participants see the confirmation on their page.",
      closeOrders: "Close orders",
      reopenOrders: "Reopen orders",
      confirmOrder: "Confirm the order is placed",
      confirmingOrder: "Confirming...",
    },
    failedStep: {
      closing: "The orders could not be closed. Try again.",
      reopening: "The orders could not be reopened. Try again.",
      confirmation: "The order could not be confirmed. Try again.",
    },
    missingFritzyLink: {
      unreachable: "Fritzy is not responding: the order link is missing. Reload the page in a few minutes.",
      unreadable: "Fritzy changed its menu: the order link cannot be created. Tell Max.",
    },
    participants: {
      title: "Participant status",
      unpaid: "Not paid",
      ordered: "Ordered",
      nothingToPay: "Nothing to pay",
      noOrder: "No order",
    },
    orders: {
      empty: "No orders yet",
      ownerReceiptTitle: "Your order",
      participantReceiptTitle: "Order",
    },
    loadFailure: "The session could not be loaded. Reload the page.",
    openFailure: {
      title: "Cannot open session {{code}}",
      text: "Check the code or try again later.",
    },
  },

  // order
  order: {
    manageSession: "Manage the session",
    menu: {
      loading: "Loading the menu...",
      unreachable: {
        title: "Menu unavailable",
        text: "Fritzy is not answering. Reload the page in a few minutes.",
      },
      unreadable: {
        title: "Menu unreadable",
        text: "Fritzy changed its menu and OnlyFries can no longer read it. Tell Max.",
      },
      unnamedItem: "Item",
      unnamedCategory: "Category",
    },
    options: {
      unnamedOption: "Option",
      unnamedChoice: "Choice",
      maximum_one: "Up to {{count}} choice",
      maximum_other: "Up to {{count}} choices",
      quantity: "Quantity",
      decreaseQuantity: "Decrease the quantity",
      increaseQuantity: "Increase the quantity",
      total: "Total",
      add: "Add",
    },
    cart: {
      title: "My cart",
      open: "View cart",
      close: "Close the cart",
      loading: "Loading the cart...",
      itemCount_one: "{{count}} item",
      itemCount_other: "{{count}} items",
      submit: "Confirm my order",
      submitting: "Confirming...",
      replacedUntilPaid: "Until you have paid, a new order replaces the previous one.",
      paidOrderLocked: "Your order is already paid and can no longer be changed. To change it, contact the session admin.",
    },
    lastOrder: {
      take: "Same as last time",
      notAddedTitle: "Not added to your cart, the menu has changed:",
      notAddedChoice: "{{choice}} ({{item}})",
      chooseAgain: "{{item}}: choose {{groups}} again",
      quotedGroup: "“{{group}}”",
    },
  },

  // payment
  payment: {
    unnamedPerson: "User",
    summaryTitle: "Your order summary",
    backToMenu: "Back to the menu",
    mascot: {
      carryingOrder: "Bintje is carrying the order in a bag",
      crying: "Bintje is crying, the fries have gone soggy",
      askingForPayment: "Bintje holds out a hand, with a euro in each eye",
      huggingHeart: "Bintje hugs a heart",
    },
    heading: {
      orderPlaced: {
        title: "Order placed!",
        text: "All that is left is to go and pick it up.",
      },
      ordersClosed: {
        title: "Orders closed",
        text: "Place the order on Fritzy, then confirm it at the bottom of the page.",
      },
      sessionOpen: {
        title: "Your session is open",
        text: "You are the administrator of this session.",
      },
      ownerOrderAdded: {
        title: "Order added!",
        text: "Perfect! You are now the administrator of this session. Your order has been added.",
      },
      leftOut: {
        title: "Order not included",
        text: "Your order was not included in the group order, because it was not paid. If you already sent the money, ask {{ownerName}} to pay you back.",
      },
      tooLate: {
        title: "Too late, orders are closed",
        text: "Your order is not paid, so it will not be included. If you already sent the money, tell {{ownerName}} right away.",
      },
      toPay: {
        title: "One more step: pay for your order",
        text: "Your order is only sent to the friterie once it is paid.",
      },
      confirmed: {
        title: "Order confirmed!",
        text: "Great news! The group order has been confirmed and sent!",
      },
      paidInClosedSession: {
        title: "Order paid!",
        text: "Orders are closed. {{ownerName}} is placing the order.",
      },
      paidTitle: "Order paid!",
      addedTitle: "Order added!",
      registeredText: "Thanks for ordering on OnlyFries! Your order has been added to the session.",
    },
    ownerInstructions: {
      title: "Instructions for the administrator",
      text: "When everyone has ordered and paid, close the orders at the bottom of the page. The Fritzy link then appears.",
    },
    groupOrder: {
      placedTitle: "Order complete",
      awaitedTitle: "Waiting for confirmation",
      awaitedText: "The session administrator has to confirm that the group order has been placed.",
      automaticCheck: "Checking automatically every 5 seconds...",
      placedText: "Your order has been sent! You should get your delicious food soon.",
    },
    done: {
      title: "Perfect!",
      amountPaid: "You confirmed that you paid {{amount}}",
      locked: "Your order can no longer be changed. For a change, contact the session administrator.",
      thanks: "Thanks for using OnlyFries!",
    },
    request: {
      instructions:
        "Scan this QR code with your banking app to pay <bold>{{amount}}</bold> to <bold>{{beneficiaryName}}</bold> into this account: <bold>{{iban}}</bold>",
      markAsPaid: "I have paid",
      confirming: "Confirming...",
      onlyAfterPaying: "Only click after you have made the payment",
      failed: "The payment could not be recorded. Try again.",
    },
    markAsPaidDialog: {
      question: "Have you paid?",
      detail: "After this click, your order can no longer be changed.",
    },
    receipt: {
      unitPrice: "{{price}} each",
      comment: "Note: {{comment}}",
    },
    qrCode: {
      alt: "SEPA QR code",
      generating: "Generating the QR code…",
    },
  },

  // profile
  profile: {
    language: "Language",
    window: {
      title: "My profile",
      picture: "Your picture",
      nickname: "Nickname",
      save: "Save",
      saveFailed: "Your profile could not be saved. Try again.",
    },
    accessoryGroups: {
      headwear: "Headwear",
      eyewear: "Glasses",
      face: "Face",
      background: "Background",
    },
    noAccessory: {
      headwear: "None",
      eyewear: "None",
      face: "Nothing",
      background: "Cream",
    },
    accessories: {
      paperHat: "Fry cook cap",
      crown: "Crown of the fry king",
      belgianFlag: "Little Belgian flag",
      ketchupSplash: "Ketchup squirt",
      onionRingGlasses: "Onion rings",
      sunglasses: "Dark glasses",
      heartGlasses: "Ketchup hearts",
      divingMask: "Frying oil diving mask",
      moustache: "Handlebar moustache",
      beard: "Fry cook beard",
      fryInMouth: "Fry in the mouth",
      bubbleGum: "Chewing gum bubble",
      yellowBackground: "Fry yellow",
      redBackground: "Ketchup red",
      greenBackground: "Pickle green",
      awningBackground: "Stall awning",
    },
  },

  // errors
  errors: {
    document: {
      title: "OnlyFries · Order fries together",
      description: "Order your fries as a group: create a session, share its code, and everyone adds their order.",
    },
    tooLate: {
      title: "Too late, the orders are closed",
      ownerClosed: "{{ownerName}} closed the orders of this session. Join the next one a bit earlier!",
      ownerUnknown: "Join the next session a bit earlier!",
      sadMascot: "Bintje is crying, its fries went soggy",
    },
    notFound: {
      title: "This page does not exist",
      text: "Check the address or go back to the start page.",
    },
  },

  // design
  design: {
  },

  // game
  game: {
    title: "Fries versus vegetables",
    canvasLabel: "The playing field",
    close: "Close the game",
    launcher: {
      title: "While your fries cook",
      intro: "The vegetables are attacking the chip shop. Bintje needs you.",
      play: "Play while you wait",
    },
    startScreen: {
      title: "The vegetables are attacking the chip shop!",
      goal: "Their hits fill up your vitamin bar. When it is full, you are healthy: game over.",
      play: "Play",
    },
    controls: {
      move: "Arrows or WASD: move",
      sprint: "Hold Shift: sprint",
      aim: "Mouse: aim",
      shoot: "Click: shoot ketchup",
      reload: "R: refill the ketchup pot",
      burger: "Right click or space bar: throw a burger",
      autoShoot: "E: auto-fire, to play without a mouse",
      pause: "Esc: pause",
    },
    hud: {
      vitamins: "Vitamins",
      sprint: "Sprint",
      score: "Cholesterol <value>{{score}}</value>",
      wave: "Wave <value>{{wave}}</value>",
      burgers: "Burgers <value>{{burgers}}</value>",
      autoShooting: "Auto-fire (E)",
    },
    pauseScreen: {
      title: "Game paused",
      resume: "Resume",
      quit: "Quit the game",
    },
    sound: {
      mute: "Mute the sound",
      unmute: "Turn the sound back on",
    },
    ketchupPot: {
      label: "Ketchup",
      reloading: "Refilling…",
      reloadingForScreenReader: "Refilling",
    },
    boosts: {
      mayo: "Mayonnaise: veggies slowed",
      samurai: "Samurai: rapid fire",
      secondsLeft: "{{seconds}} s",
    },
    commandLine: {
      label: "Command line",
      fieldLabel: "Command",
      unknownCommand: "command not found: {{command}}",
    },
    upgradeChoice: {
      title: "Boss beaten!",
      instruction: "Choose an upgrade",
      atHighestLevel: "Already maxed",
    },
    upgradesHeld: {
      label: "Upgrades",
    },
    upgrades: {
      multiShot: {
        name: { level1: "Double shot", level2: "Triple shot" },
        effect_one: "{{count}} squirt of ketchup per shot, but less often",
        effect_other: "{{count}} squirts of ketchup per shot, but less often",
      },
      blast: {
        name: { level1: "Mega burger", level2: "Mega burger ×2" },
        effect_one: "Bigger blast, and {{count}} free burger",
        effect_other: "Bigger blast, and {{count}} free burgers",
      },
      sprint: {
        name: { level1: "Long sprint", level2: "Long sprint ×2" },
        effect_one: "A full sprint gauge lasts {{count}} second",
        effect_other: "A full sprint gauge lasts {{count}} seconds",
      },
    },
    endScreen: {
      title: "Vitamin overdose!",
      score: "Cholesterol",
      newRecord: "New record!",
      replay: "Replay",
    },
    // From the lowest score to the highest.
    diagnoses: {
      tier1: "Spotless arteries",
      tier2: "Bit of fat, under watch",
      tier3: "Slightly mayonnaise blood",
      tier4: "Well-buttered arteries",
      tier5: "Call a cardiologist",
    },
    scoreboard: {
      sending: "Sending the score…",
      refused: "The server refused this score: it does not go on the scoreboard.",
      unavailable: "The scoreboard is not available at the moment.",
      bestScore: "Best score: {{score}}",
      sessionTitle: "This session",
      allTimeTitle: "All time",
      podiumTitle: "Session podium",
      namelessPlayer: "Anonymous",
      ownLineMark: " (you)",
      cheaterTag: "Cheater",
    },
    fullScoreboard: {
      title: "Full scoreboard",
      unavailable: "The scoreboard is not available at the moment. Try again later.",
    },
    bosses: {
      sprout: {
        name: "King Sprout",
        arrival: "King Sprout is here!",
        fall: "THE KING IS DOWN!",
      },
      endive: {
        name: "Baron Chicory",
        arrival: "Baron Chicory is here!",
        fall: "THE BARON IS DOWN!",
      },
      duoArrival: "King and Baron are here!",
    },
    waveBanner: "Wave {{wave}}",
    newcomers: {
      carrot: "New: the carrot!",
      broccoli: "New: the broccoli!",
      corn: "New: the corn!",
      tomato: "New: the tomato!",
      peapod: "New: the peas!",
      chili: "New: the chili!",
      onion: "New: the onion!",
      mushroom: "New: the mushroom!",
      garlic: "New: the garlic!",
    },
    shouts: {
      bossSlam: "BOOM!",
      burgerBlast: "SPLAT!",
      mayoPickup: "MAYO!",
      samuraiPickup: "SAMURAI!",
      shedding: "HE'S SHEDDING!",
    },
    // A new line in a board's entry is a new line on the board.
    signs: {
      stand: "ONLYFRIES CHIPPY",
      station: "STATION",
      sack: "SPUDS",
      ketchupBarrel: "KETCHUP",
      mayoBarrel: "MAYO",
      menuBoard: "FRIES 3.00\nSAUCE 0.90\nSALAD 0.00",
      vegetableOfTheDayBoard: "VEG OF THE DAY:\nTHE\nPOTATO",
      noVitaminsBoard: "GUARANTEED\nVITAMIN-FREE\nSINCE 1987",
      fiveADayBoard: "5 FRUIT AND VEG\nA DAY?\nNOT HERE.",
      livingSoilBoard: "LIVING SOIL,\nHAPPY FRIES",
      saladBoard: "SALAD:\nSOLD OUT SINCE\nOPENING DAY",
    },
  },
};
