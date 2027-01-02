import { useLayoutEffect } from "react";
import { act, fireEvent, render, screen } from "@testing-library/react";
import { gameAwaitingOffer, gameWithPlayerAt, gameWithUpgrades, gameWithWeapon } from "../../game/testGames";
import * as drawing from "./draw/drawScene";
import { installFakeCanvas } from "./draw/fakeCanvas";
import { GameStage } from "./GameStage";
import { Magazine } from "./Magazine";
import * as scene from "./scene";

const callbacks = { onStats: () => {}, onGameOver: () => {}, onEvents: () => {}, onPauseChange: () => {}, onQuit: () => {} };
const startedStage = <GameStage isStarted isEndScreenShown={false} {...callbacks} />;

describe("GameStage", () => {
  // jsdom ne dessine pas : sans contexte, la scène n'écoute que le joueur.
  beforeEach(() => {
    HTMLCanvasElement.prototype.getContext = () => null;
  });

  test("a game pauses when the window loses the focus, and Reprendre resumes it", () => {
    render(startedStage);

    fireEvent.blur(window);
    expect(screen.getByText("Jeu en pause")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Reprendre" }));

    expect(screen.queryByText("Jeu en pause")).not.toBeInTheDocument();
  });

  test("Escape pauses a game, and Escape again resumes it", () => {
    render(startedStage);

    fireEvent.keyDown(window, { key: "Escape" });
    expect(screen.getByText("Jeu en pause")).toBeInTheDocument();
    fireEvent.keyDown(window, { key: "Escape" });

    expect(screen.queryByText("Jeu en pause")).not.toBeInTheDocument();
  });

  test("holding Escape down does not pause and resume in turn", () => {
    render(startedStage);

    fireEvent.keyDown(window, { key: "Escape" });
    fireEvent.keyDown(window, { key: "Escape", repeat: true });

    expect(screen.getByText("Jeu en pause")).toBeInTheDocument();
  });

  test("what is laid on the drawing stays under the pause screen", () => {
    render(
      <GameStage isStarted isEndScreenShown={false} {...callbacks}>
        <p>bloc posé</p>
      </GameStage>,
    );

    fireEvent.blur(window);

    // Ce qui suit dans la page est peint par-dessus.
    const block = screen.getByText("bloc posé");
    expect(block.compareDocumentPosition(screen.getByText("Jeu en pause"))).toBe(Node.DOCUMENT_POSITION_FOLLOWING);
  });

  test("the pause screen has a button to quit the game", () => {
    const onQuit = vi.fn();
    render(<GameStage isStarted isEndScreenShown={false} {...callbacks} onQuit={onQuit} />);

    fireEvent.blur(window);
    fireEvent.click(screen.getByRole("button", { name: "Quitter le jeu" }));

    expect(onQuit).toHaveBeenCalled();
  });

  test("the drawing takes all the room it has, with no width limit", () => {
    render(startedStage);

    const canvas = screen.getByLabelText("Le terrain de jeu");

    expect(canvas).toHaveClass("h-full", "w-full", "object-contain");
    expect(canvas.style.maxWidth).toBe("");
  });

  test("the game window is told when the game pauses and when it resumes", () => {
    const onPauseChange = vi.fn();
    render(<GameStage isStarted isEndScreenShown={false} {...callbacks} onPauseChange={onPauseChange} />);

    fireEvent.blur(window);
    fireEvent.click(screen.getByRole("button", { name: "Reprendre" }));

    expect(onPauseChange.mock.calls).toEqual([[false], [true], [false]]);
  });

  test("a game pauses when the tab is hidden", () => {
    vi.spyOn(document, "hidden", "get").mockReturnValue(true);
    render(startedStage);

    fireEvent(document, new Event("visibilitychange"));

    expect(screen.getByText("Jeu en pause")).toBeInTheDocument();
  });

  test("losing the focus on the end screen does not pause the game", () => {
    render(<GameStage isStarted isEndScreenShown {...callbacks} />);

    fireEvent.blur(window);

    expect(screen.queryByText("Jeu en pause")).not.toBeInTheDocument();
  });

  test("a game that has not started does not pause", () => {
    render(<GameStage isStarted={false} isEndScreenShown={false} {...callbacks} />);

    fireEvent.blur(window);

    expect(screen.queryByText("Jeu en pause")).not.toBeInTheDocument();
  });
});

// Prépare la boucle du jeu dans jsdom et renvoie de quoi lui donner son image suivante.
const installFrameDriver = () => {
  const frameCallbacks: FrameRequestCallback[] = [];
  let now = 0;
  installFakeCanvas();
  // jsdom n'a pas les polices que le décor attend.
  Object.defineProperty(document, "fonts", { configurable: true, value: { check: () => false, load: () => Promise.resolve([]) } });
  vi.spyOn(window, "requestAnimationFrame").mockImplementation((callback) => frameCallbacks.push(callback));

  return () => act(() => frameCallbacks[frameCallbacks.length - 1]((now += 50)));
};

// jsdom ne met rien en page : le test dit la place que le canvas prend à l'écran.
const giveCanvasScreenSize = (canvas: HTMLCanvasElement, { width, height }: { width: number; height: number }) => {
  vi.spyOn(canvas, "getBoundingClientRect").mockReturnValue({ left: 0, top: 0, width, height } as DOMRect);
};

describe("a running GameStage", () => {
  let nextFrame: () => void;

  beforeEach(() => {
    nextFrame = installFrameDriver();
  });

  test("the letter e turns automatic shooting on, wherever its key is, and the game window is told", () => {
    const onStats = vi.fn();
    render(<GameStage isStarted isEndScreenShown={false} {...callbacks} onStats={onStats} />);

    fireEvent.keyDown(window, { key: "e", code: "KeyK" });
    nextFrame();

    expect(onStats).toHaveBeenLastCalledWith(expect.objectContaining({ isAutoShootingOn: true }));
  });

  test("the drawing has one canvas pixel for each screen pixel it covers", () => {
    render(<GameStage isStarted isEndScreenShown={false} {...callbacks} />);
    const canvas = screen.getByLabelText<HTMLCanvasElement>("Le terrain de jeu");
    giveCanvasScreenSize(canvas, { width: 1680, height: 1100 });

    nextFrame();

    expect([canvas.width, canvas.height]).toEqual([1680, 978]);
  });

  test("a key pressed during the pause does not count once the game resumes", () => {
    const onStats = vi.fn();
    render(<GameStage isStarted isEndScreenShown={false} {...callbacks} onStats={onStats} />);

    fireEvent.keyDown(window, { key: "Escape" });
    fireEvent.keyDown(window, { key: "e", code: "KeyE" });
    fireEvent.keyDown(window, { key: "Escape" });
    nextFrame();

    expect(onStats).toHaveBeenLastCalledWith(expect.objectContaining({ isAutoShootingOn: false }));
  });

  test("the ketchup pot stays shown while no upgrade choice is open", () => {
    render(
      <GameStage isStarted isEndScreenShown={false} {...callbacks}>
        <Magazine shotsLeft={24} reloadPercent={null} magazineSize={24} weapon={null} />
      </GameStage>,
    );

    nextFrame();

    expect(screen.getByTestId("magazine").parentElement).not.toHaveAttribute("data-choice");
  });
});

describe("a GameStage that appears", () => {
  let canvases: ReturnType<typeof installFakeCanvas>;

  beforeEach(() => {
    installFrameDriver();
    canvases = installFakeCanvas();
  });

  // Ses effets de mise en page s'exécutent juste avant la première image que le navigateur montre.
  const LookBeforeFirstImage: React.FC<{ look: () => void; children: React.ReactNode }> = ({ look, children }) => {
    useLayoutEffect(look, [look]);

    return <>{children}</>;
  };

  test("the map is already drawn in the first image the browser shows", () => {
    const [firstMapMark] = canvases.contextOf(drawing.createBackdrop(1)).picture();
    let firstPicture: string[] = [];
    const lookAtDrawing = () => {
      firstPicture = [...canvases.contextOf(screen.getByLabelText<HTMLCanvasElement>("Le terrain de jeu")).picture()];
    };

    render(
      <LookBeforeFirstImage look={lookAtDrawing}>
        <GameStage isStarted={false} isEndScreenShown={false} {...callbacks} />
      </LookBeforeFirstImage>,
    );

    expect(firstPicture).toContain(firstMapMark);
  });

  test("the map is drawn once when its font is already there", async () => {
    vi.spyOn(document.fonts, "check").mockReturnValue(true);
    const createBackdrop = vi.spyOn(drawing, "createBackdrop");

    render(<GameStage isStarted={false} isEndScreenShown={false} {...callbacks} />);
    await act(async () => {});

    expect(createBackdrop).toHaveBeenCalledTimes(1);
  });
});

describe("a GameStage that keeps what it drew for the next game", () => {
  let nextFrame: () => void;
  const artRef = { current: null };
  const stage = <GameStage isStarted={false} isEndScreenShown={false} {...callbacks} artRef={artRef} />;

  beforeEach(() => {
    nextFrame = installFrameDriver();
    artRef.current = null;
    vi.spyOn(document.fonts, "check").mockReturnValue(true);
  });

  // La taille est connue avant la première image, comme dans un navigateur.
  const showStage = (size: { width: number; height: number }) => {
    const measure = vi.spyOn(HTMLCanvasElement.prototype, "getBoundingClientRect").mockReturnValue({ left: 0, top: 0, ...size } as DOMRect);
    const { unmount } = render(stage);
    measure.mockRestore();
    const canvas = screen.getByLabelText<HTMLCanvasElement>("Le terrain de jeu");
    giveCanvasScreenSize(canvas, size);
    nextFrame();

    return { canvas, unmount };
  };

  test("a new game does not draw the map again", () => {
    const createBackdrop = vi.spyOn(drawing, "createBackdrop");

    showStage({ width: 1600, height: 978 }).unmount();
    showStage({ width: 1600, height: 978 });

    expect(createBackdrop).toHaveBeenCalledTimes(1);
  });

  // Ce qui s'affiche en haut de la fenêtre pendant la partie rapetisse un peu le dessin.
  test("a canvas that gets a little smaller keeps its pixels, so nothing is drawn again", () => {
    const { canvas } = showStage({ width: 1600, height: 978 });

    giveCanvasScreenSize(canvas, { width: 1600, height: 900 });
    nextFrame();

    expect([canvas.width, canvas.height]).toEqual([1600, 931]);
  });

  test("a canvas that gets much smaller has fewer pixels", () => {
    const { canvas } = showStage({ width: 1600, height: 978 });

    giveCanvasScreenSize(canvas, { width: 800, height: 489 });
    nextFrame();

    expect([canvas.width, canvas.height]).toEqual([800, 466]);
  });
});

describe("Bintje and her pickle on a running GameStage", () => {
  let nextFrame: () => void;
  let canvases: ReturnType<typeof installFakeCanvas>;
  const { createScene } = scene;
  const game = gameWithPlayerAt({ x: 500, y: 500 });

  beforeEach(() => {
    nextFrame = installFrameDriver();
    canvases = installFakeCanvas();
  });

  const pictureOfStage = (shownGame: typeof game) => {
    vi.spyOn(scene, "createScene").mockReturnValue({ ...createScene(1), game: shownGame });
    const { unmount } = render(<GameStage isStarted isEndScreenShown={false} {...callbacks} />);
    nextFrame();
    const picture = canvases.contextOf(screen.getByLabelText<HTMLCanvasElement>("Le terrain de jeu")).picture();
    unmount();

    return picture;
  };

  test("she is drawn with her pickle while she has it", () => {
    const pictureWithPickle = pictureOfStage(gameWithUpgrades(game, { pickle: 1 }));

    expect(pictureWithPickle).not.toEqual(pictureOfStage(game));
  });

  test("she is drawn without her pickle while it is away", () => {
    const gameWithUsedPickle = { ...gameWithUpgrades(game, { pickle: 1 }), player: { ...game.player, pickleReturnTicks: 600 } };

    const pictureWhileAway = pictureOfStage(gameWithUsedPickle);

    expect(pictureWhileAway).toEqual(pictureOfStage(game));
  });
});

describe("a running GameStage that waits for an upgrade", () => {
  let nextFrame: () => void;
  const { createScene } = scene;

  beforeEach(() => {
    vi.useFakeTimers();
    nextFrame = installFrameDriver();
    const waitingScene = {
      ...createScene(1),
      game: gameAwaitingOffer(gameWithPlayerAt({ x: 500, y: 500 }), ["sprint", "bigPot"]),
    };
    vi.spyOn(scene, "createScene").mockReturnValue(waitingScene);
  });

  afterEach(() => vi.useRealTimers());

  test("the salt card says what it gives and what it costs", () => {
    const game = gameAwaitingOffer(gameWithPlayerAt({ x: 500, y: 500 }), ["salt"]);
    vi.mocked(scene.createScene).mockReturnValue({ ...createScene(1), game });
    render(<GameStage isStarted isEndScreenShown={false} {...callbacks} />);

    nextFrame();

    expect(screen.getByRole("button").textContent).toBe("SelChaque giclée fait 2 dégâts au lieu de 1, mais le pot tient 16 tirs au lieu de 241");
  });

  test("the salt card counts the shots of the big pot already held", () => {
    const gameWithBigPot = gameWithUpgrades(gameWithPlayerAt({ x: 500, y: 500 }), { bigPot: 1 });
    vi.mocked(scene.createScene).mockReturnValue({ ...createScene(1), game: gameAwaitingOffer(gameWithBigPot, ["salt"]) });
    render(<GameStage isStarted isEndScreenShown={false} {...callbacks} />);

    nextFrame();

    expect(screen.getByRole("button")).toHaveTextContent("le pot tient 24 tirs au lieu de 36");
  });

  test("the big pot card gives the pot sizes with the salt already held", () => {
    const gameWithSalt = gameWithUpgrades(gameWithPlayerAt({ x: 500, y: 500 }), { salt: 1 });
    vi.mocked(scene.createScene).mockReturnValue({ ...createScene(1), game: gameAwaitingOffer(gameWithSalt, ["bigPot"]) });
    render(<GameStage isStarted isEndScreenShown={false} {...callbacks} />);

    nextFrame();

    expect(screen.getByRole("button")).toHaveTextContent("24 tirs par pot au lieu de 16");
  });

  test("the double sauce card says what it gives", () => {
    const game = gameAwaitingOffer(gameWithPlayerAt({ x: 500, y: 500 }), ["doubleSauce"]);
    vi.mocked(scene.createScene).mockReturnValue({ ...createScene(1), game });
    render(<GameStage isStarted isEndScreenShown={false} {...callbacks} />);

    nextFrame();

    expect(screen.getByRole("button").textContent).toBe("Double sauceLa mayo et la samouraï durent 12 s au lieu de 8 s1");
  });

  test("the pickle card says what it gives and what it costs", () => {
    const game = gameAwaitingOffer(gameWithPlayerAt({ x: 500, y: 500 }), ["pickle"]);
    vi.mocked(scene.createScene).mockReturnValue({ ...createScene(1), game });
    render(<GameStage isStarted isEndScreenShown={false} {...callbacks} />);

    nextFrame();

    expect(screen.getByRole("button").textContent).toBe("CornichonIl encaisse un coup à votre place, mais il met 20 s à revenir1");
  });

  test("the tartare card says what it gives", () => {
    const game = gameAwaitingOffer(gameWithPlayerAt({ x: 500, y: 500 }), ["tartare"]);
    vi.mocked(scene.createScene).mockReturnValue({ ...createScene(1), game });
    render(<GameStage isStarted isEndScreenShown={false} {...callbacks} />);

    nextFrame();

    expect(screen.getByRole("button").textContent).toBe("TartareChaque légume battu laisse pendant 3 s une flaque qui ralentit les légumes, mais pas les boss1");
  });

  test("the pili-pili card says what it gives and what it costs", () => {
    const game = gameAwaitingOffer(gameWithPlayerAt({ x: 500, y: 500 }), ["piliPili"]);
    vi.mocked(scene.createScene).mockReturnValue({ ...createScene(1), game });
    render(<GameStage isStarted isEndScreenShown={false} {...callbacks} />);

    nextFrame();

    expect(screen.getByRole("button").textContent).toBe("Pili-piliLe sprint laisse un feu qui brûle les légumes, pas vous, mais la jauge se remplit en 9 s au lieu de 6 s1");
  });

  test("the card of the Pic à frites is marked as a weapon, and says what it gives and what it costs", () => {
    const game = gameAwaitingOffer(gameWithPlayerAt({ x: 500, y: 500 }), ["picAFrites"]);
    vi.mocked(scene.createScene).mockReturnValue({ ...createScene(1), game });
    render(<GameStage isStarted isEndScreenShown={false} {...callbacks} />);

    nextFrame();

    expect(screen.getByRole("button").textContent).toBe("ArmePic à fritesRemplace le ketchup : le tir traverse tous les légumes de sa ligne, mais part 2 fois moins souvent1");
  });

  test("the card of the Fricadelle is marked as a weapon, and says what it gives and what it costs", () => {
    const game = gameAwaitingOffer(gameWithPlayerAt({ x: 500, y: 500 }), ["fricadelle"]);
    vi.mocked(scene.createScene).mockReturnValue({ ...createScene(1), game });
    render(<GameStage isStarted isEndScreenShown={false} {...callbacks} />);

    nextFrame();

    expect(screen.getByRole("button").textContent).toBe("ArmeFricadelleRemplace le ketchup : la fricadelle fait 4 dégâts à l'aller et 4 au retour, mais vous la relancez seulement quand elle est revenue1");
  });

  test("the card of the Fricadelle spéciale says what it gives and what it costs", () => {
    const gameWithFricadelle = gameWithWeapon(gameWithPlayerAt({ x: 500, y: 500 }), "fricadelle");
    vi.mocked(scene.createScene).mockReturnValue({ ...createScene(1), game: gameAwaitingOffer(gameWithFricadelle, ["fricadelleSpeciale"]) });
    render(<GameStage isStarted isEndScreenShown={false} {...callbacks} />);

    nextFrame();

    expect(screen.getByRole("button").textContent).toBe("Fricadelle spécialeAu bout de son vol, la fricadelle éclate et fait 2 dégâts tout autour, mais elle revient plus lentement1");
  });

  test("the card of the Coup de fourchette says what it gives and what it costs", () => {
    const gameWithPicAFrites = gameWithWeapon(gameWithPlayerAt({ x: 500, y: 500 }), "picAFrites");
    vi.mocked(scene.createScene).mockReturnValue({ ...createScene(1), game: gameAwaitingOffer(gameWithPicAFrites, ["forkPush"]) });
    render(<GameStage isStarted isEndScreenShown={false} {...callbacks} />);

    nextFrame();

    expect(screen.getByRole("button").textContent).toBe("Coup de fourchetteChaque légume traversé recule, sauf les boss, mais les fourchettes partent moins souvent1");
  });

  test("the double shot card counts forks with the Pic à frites", () => {
    const gameWithPicAFrites = gameWithWeapon(gameWithPlayerAt({ x: 500, y: 500 }), "picAFrites");
    vi.mocked(scene.createScene).mockReturnValue({ ...createScene(1), game: gameAwaitingOffer(gameWithPicAFrites, ["multiShot"]) });
    render(<GameStage isStarted isEndScreenShown={false} {...callbacks} />);

    nextFrame();

    expect(screen.getByRole("button").textContent).toBe("Double tir2 fourchettes à chaque tir, mais moins souvent1");
  });

  test("the salt card speaks of forks and of their pack with the Pic à frites", () => {
    const gameWithPicAFrites = gameWithWeapon(gameWithPlayerAt({ x: 500, y: 500 }), "picAFrites");
    vi.mocked(scene.createScene).mockReturnValue({ ...createScene(1), game: gameAwaitingOffer(gameWithPicAFrites, ["salt"]) });
    render(<GameStage isStarted isEndScreenShown={false} {...callbacks} />);

    nextFrame();

    expect(screen.getByRole("button").textContent).toBe("SelChaque fourchette fait 2 dégâts au lieu de 1, mais le paquet tient 16 tirs au lieu de 241");
  });

  test("the big pot is a big pack with the Pic à frites", () => {
    const gameWithPicAFrites = gameWithWeapon(gameWithPlayerAt({ x: 500, y: 500 }), "picAFrites");
    vi.mocked(scene.createScene).mockReturnValue({ ...createScene(1), game: gameAwaitingOffer(gameWithPicAFrites, ["bigPot"]) });
    render(<GameStage isStarted isEndScreenShown={false} {...callbacks} />);

    nextFrame();

    expect(screen.getByRole("button").textContent).toBe("Grand paquet36 tirs par paquet au lieu de 24, mais la recharge prend 1,5 s au lieu de 1 s1");
  });

  test("the card of an upgrade is not marked as a weapon", () => {
    render(<GameStage isStarted isEndScreenShown={false} {...callbacks} />);

    nextFrame();

    expect(screen.queryByText("Arme")).not.toBeInTheDocument();
  });

  test("what is laid on the drawing stays under the upgrade choice", () => {
    render(
      <GameStage isStarted isEndScreenShown={false} {...callbacks}>
        <p>bloc posé</p>
      </GameStage>,
    );

    nextFrame();

    // Ce qui suit dans la page est peint par-dessus.
    const block = screen.getByText("bloc posé");
    expect(block.compareDocumentPosition(screen.getByText("Boss battu !"))).toBe(Node.DOCUMENT_POSITION_FOLLOWING);
  });

  test("on a phone, the ketchup pot is hidden during the upgrade choice", () => {
    render(
      <GameStage isStarted isEndScreenShown={false} {...callbacks}>
        <Magazine shotsLeft={24} reloadPercent={null} magazineSize={24} weapon={null} />
      </GameStage>,
    );

    nextFrame();

    const pot = screen.getByTestId("magazine");
    expect(pot.parentElement).toHaveClass("group");
    expect(pot.parentElement).toHaveAttribute("data-choice");
    expect(pot).toHaveClass("max-sm:group-data-[choice]:invisible");
  });

  test("the title of the choice says that the friterie serves", () => {
    render(<GameStage isStarted isEndScreenShown={false} {...callbacks} />);

    nextFrame();

    expect(screen.getByText("La friterie vous sert. Un seul choix !")).toBeInTheDocument();
  });

  test("Agria is shown on the upgrade choice", () => {
    render(<GameStage isStarted isEndScreenShown={false} {...callbacks} />);

    nextFrame();

    expect(screen.getByRole("img", { name: /^Agria/ })).toBeInTheDocument();
  });

  test("the card picked gives its upgrade, and the choice closes", () => {
    const onStats = vi.fn();
    render(<GameStage isStarted isEndScreenShown={false} {...callbacks} onStats={onStats} />);
    nextFrame();
    act(() => vi.advanceTimersByTime(1000));

    fireEvent.click(screen.getByRole("button", { name: /Long sprint/ }));
    nextFrame();
    nextFrame();

    expect(onStats).toHaveBeenLastCalledWith(expect.objectContaining({ upgrades: { multiShot: 0, blast: 0, sprint: 1, bigPot: 0, salt: 0, doubleSauce: 0, pickle: 0, tartare: 0, piliPili: 0, picAFrites: 0, fricadelle: 0, fricadelleSpeciale: 0, forkPush: 0 } }));
    expect(screen.queryByRole("button", { name: /Long sprint/ })).not.toBeInTheDocument();
  });

  test("the choice shows the cards of the offer only, in the order drawn", () => {
    render(<GameStage isStarted isEndScreenShown={false} {...callbacks} />);

    nextFrame();

    const cards = screen.getAllByRole("button");
    expect(cards.map((card) => card.textContent)).toEqual([
      "Long sprintLa jauge tient 3 secondes de course1",
      "Grand pot36 tirs par pot au lieu de 24, mais la recharge prend 1,5 s au lieu de 1 s2",
    ]);
  });

  test("the digit key of a card takes it, in the order shown", () => {
    const onStats = vi.fn();
    render(<GameStage isStarted isEndScreenShown={false} {...callbacks} onStats={onStats} />);
    nextFrame();

    fireEvent.keyDown(window, { key: "é", code: "Digit2" });
    nextFrame();
    nextFrame();

    expect(onStats).toHaveBeenLastCalledWith(expect.objectContaining({ upgrades: { multiShot: 0, blast: 0, sprint: 0, bigPot: 1, salt: 0, doubleSauce: 0, pickle: 0, tartare: 0, piliPili: 0, picAFrites: 0, fricadelle: 0, fricadelleSpeciale: 0, forkPush: 0 } }));
  });

  test("a click in the first moment picks nothing, so that a player who was shooting does not choose by accident", () => {
    render(<GameStage isStarted isEndScreenShown={false} {...callbacks} />);
    nextFrame();

    fireEvent.click(screen.getByRole("button", { name: /Long sprint/ }));
    nextFrame();
    nextFrame();

    expect(screen.getByRole("button", { name: /Long sprint/ })).toBeInTheDocument();
  });
});
