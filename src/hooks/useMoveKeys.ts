import { useEffect, useState } from "react";

type KeyboardLayoutMap = ReadonlyMap<string, string>;
type NavigatorWithLayout = Navigator & { keyboard?: { getLayoutMap?: () => Promise<KeyboardLayoutMap> } };

// The places of the four move keys, named after the letters a QWERTY keyboard has there.
const MOVE_KEY_CODES = ["KeyW", "KeyA", "KeyS", "KeyD"];
// The game moves on these letters, whatever the layout: other letters at these places are not move keys.
const MOVE_KEY_NAMES = ["ZQSD", "WASD"];

/** The move keys of the player's keyboard layout, or `null` when the browser does not tell the layout. */
export const useMoveKeys = (): string | null => {
  const [moveKeys, setMoveKeys] = useState<string | null>(null);

  useEffect(() => {
    const { keyboard } = navigator as NavigatorWithLayout;

    keyboard?.getLayoutMap?.().then(
      (layout) => setMoveKeys(moveKeysIn(layout)),
      // A browser may refuse to tell the layout: the help then names both.
      () => {},
    );
  }, []);

  return moveKeys;
};

const moveKeysIn = (layout: KeyboardLayoutMap): string | null => {
  const letters = MOVE_KEY_CODES.map((code) => layout.get(code)?.toUpperCase()).join("");

  return MOVE_KEY_NAMES.includes(letters) ? letters : null;
};
