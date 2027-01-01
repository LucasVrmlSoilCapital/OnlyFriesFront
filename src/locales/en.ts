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
  },

  // profile
  profile: {
    language: "Language",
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
