import type { ParseKeys } from "i18next";

// The accessories of the profile picture. The account keeps their ids: a published id never changes.
export const ACCESSORY_GROUPS = [
  {
    id: "headwear",
    nameKey: "profile.accessoryGroups.headwear",
    noneNameKey: "profile.noAccessory.headwear",
    accessories: [
      { id: "paper-hat", nameKey: "profile.accessories.paperHat" },
      { id: "crown", nameKey: "profile.accessories.crown" },
      { id: "belgian-flag", nameKey: "profile.accessories.belgianFlag" },
      { id: "ketchup-splash", nameKey: "profile.accessories.ketchupSplash" },
    ],
  },
  {
    id: "eyewear",
    nameKey: "profile.accessoryGroups.eyewear",
    noneNameKey: "profile.noAccessory.eyewear",
    accessories: [
      { id: "onion-ring-glasses", nameKey: "profile.accessories.onionRingGlasses" },
      { id: "sunglasses", nameKey: "profile.accessories.sunglasses" },
      { id: "heart-glasses", nameKey: "profile.accessories.heartGlasses" },
      { id: "diving-mask", nameKey: "profile.accessories.divingMask" },
    ],
  },
  {
    id: "face",
    nameKey: "profile.accessoryGroups.face",
    noneNameKey: "profile.noAccessory.face",
    accessories: [
      { id: "moustache", nameKey: "profile.accessories.moustache" },
      { id: "beard", nameKey: "profile.accessories.beard" },
      { id: "fry-in-mouth", nameKey: "profile.accessories.fryInMouth" },
      { id: "bubble-gum", nameKey: "profile.accessories.bubbleGum" },
    ],
  },
  {
    id: "background",
    nameKey: "profile.accessoryGroups.background",
    noneNameKey: "profile.noAccessory.background",
    accessories: [
      { id: "yellow-background", nameKey: "profile.accessories.yellowBackground" },
      { id: "red-background", nameKey: "profile.accessories.redBackground" },
      { id: "green-background", nameKey: "profile.accessories.greenBackground" },
      { id: "awning-background", nameKey: "profile.accessories.awningBackground" },
    ],
  },
] as const satisfies readonly { id: string; nameKey: ParseKeys; noneNameKey: ParseKeys; accessories: readonly { id: string; nameKey: ParseKeys }[] }[];

export type AccessoryGroupId = (typeof ACCESSORY_GROUPS)[number]["id"];
export type AccessoryId = (typeof ACCESSORY_GROUPS)[number]["accessories"][number]["id"];
