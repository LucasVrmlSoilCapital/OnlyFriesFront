// Les accessoires de l'image de profil. Le compte garde leurs identifiants : un identifiant publié ne change plus.
export const ACCESSORY_GROUPS = [
  {
    id: "headwear",
    name: "Couvre-chef",
    noneName: "Aucun",
    accessories: [
      { id: "paper-hat", name: "Calot de friteur" },
      { id: "crown", name: "Couronne du roi de la frite" },
      { id: "belgian-flag", name: "Petit drapeau belge" },
      { id: "ketchup-splash", name: "Giclée de ketchup" },
    ],
  },
  {
    id: "eyewear",
    name: "Lunettes",
    noneName: "Aucunes",
    accessories: [
      { id: "onion-ring-glasses", name: "Rondelles d'oignon" },
      { id: "sunglasses", name: "Lunettes noires" },
      { id: "heart-glasses", name: "Cœurs au ketchup" },
      { id: "diving-mask", name: "Masque de plongée dans l'huile" },
    ],
  },
  {
    id: "face",
    name: "Visage",
    noneName: "Rien",
    accessories: [
      { id: "moustache", name: "Moustache en guidon" },
      { id: "beard", name: "Barbe de friteur" },
      { id: "fry-in-mouth", name: "Frite au bec" },
      { id: "bubble-gum", name: "Bulle de chewing-gum" },
    ],
  },
  {
    id: "background",
    name: "Fond",
    noneName: "Crème",
    accessories: [
      { id: "yellow-background", name: "Jaune frite" },
      { id: "red-background", name: "Rouge ketchup" },
      { id: "green-background", name: "Vert cornichon" },
      { id: "awning-background", name: "Auvent de la baraque" },
    ],
  },
] as const;

export type AccessoryGroupId = (typeof ACCESSORY_GROUPS)[number]["id"];
export type AccessoryId = (typeof ACCESSORY_GROUPS)[number]["accessories"][number]["id"];
