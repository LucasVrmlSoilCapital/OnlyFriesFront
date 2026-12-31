import { GameEvent } from "../../../game";
import { createFakeAudio } from "./fakeAudio";
import { createGameSound } from "./gameSound";

const position = { x: 500, y: 500 };
const shot: GameEvent = { type: "shotFired", shooter: "player", position };
const hit: GameEvent = { type: "enemyHit", enemyId: 1, position };

const startedGame = () => {
  const audio = createFakeAudio();
  const sound = createGameSound(audio.open);
  sound.startGame();

  return { audio, sound };
};

describe("the sounds of a game", () => {
  beforeEach(() => localStorage.clear());

  test("each moment of the fight asks for its sound", () => {
    const { audio, sound } = startedGame();
    const moments: GameEvent[] = [
      shot,
      hit,
      { type: "playerHit", damage: 10 },
      { type: "explosion", position, radius: 120 },
      { type: "pickup", kind: "fries", position },
      { type: "waveStart", wave: 2 },
      { type: "gameOver", score: 100 },
    ];

    moments.forEach((moment) => sound.playEvents([moment]));

    expect(audio.played).toEqual(["shot", "enemyHit", "playerHit", "explosion", "pickup", "wave", "gameOver"]);
  });

  test("a mascot that starts running whooshes", () => {
    const { audio, sound } = startedGame();

    sound.playEvents([{ type: "sprintStart" }]);

    expect(audio.played).toEqual(["sprint"]);
  });

  test("an onion cloud that leaves its onion hisses", () => {
    const { audio, sound } = startedGame();

    sound.playEvents([{ type: "onionCloudReleased", position }]);

    expect(audio.played).toEqual(["onionCloudRelease"]);
  });

  test("an onion cloud that catches Bintje has another sound", () => {
    const { audio, sound } = startedGame();

    sound.playEvents([{ type: "onionCloudCaughtPlayer", position }]);

    expect(audio.played).toEqual(["onionCloudCatch"]);
  });

  test("a kernel that bursts pops", () => {
    const { audio, sound } = startedGame();

    sound.playEvents([{ type: "shotBurst", position }]);

    expect(audio.played).toEqual(["pop"]);
  });

  test("a broccoli that throws a floret whooshes", () => {
    const { audio, sound } = startedGame();

    sound.playEvents([{ type: "floretThrown", position }]);

    expect(audio.played).toEqual(["floretThrow"]);
  });

  test("a trail of fire that lights crackles", () => {
    const { audio, sound } = startedGame();

    sound.playEvents([{ type: "fireTrailLit", position }]);

    expect(audio.played).toEqual(["fireTrail"]);
  });

  test("a blast of fire that lights roars", () => {
    const { audio, sound } = startedGame();

    sound.playEvents([{ type: "fireBlastLit", position }]);

    expect(audio.played).toEqual(["fireBlast"]);
  });

  test("fire balls that are thrown make their own sound", () => {
    const { audio, sound } = startedGame();

    sound.playEvents([{ type: "fireBallsThrown", position }]);

    expect(audio.played).toEqual(["fireBalls"]);
  });

  test("the boss that lands booms", () => {
    const { audio, sound } = startedGame();

    sound.playEvents([{ type: "bossLanded", position, radius: 160 }]);

    expect(audio.played).toEqual(["explosion"]);
  });

  test("a passing train whistles", () => {
    const { audio, sound } = startedGame();

    sound.playEvents([{ type: "trainWhistle" }]);

    expect(audio.played).toEqual(["train"]);
  });

  test("a sound asked for several times in one tick plays once", () => {
    const { audio, sound } = startedGame();

    sound.playEvents([hit, hit, hit]);

    expect(audio.played).toEqual(["enemyHit"]);
  });

  test("the enemies shoot without a sound", () => {
    const { audio, sound } = startedGame();

    sound.playEvents([{ type: "shotFired", shooter: "enemy", position }]);

    expect(audio.played).toEqual([]);
  });

  test("no audio is opened before a game starts", () => {
    const audio = createFakeAudio();
    const sound = createGameSound(audio.open);

    sound.setMuted(false);
    sound.playEvents([shot]);

    expect(audio.state.isOpen).toBe(false);
    expect(audio.played).toEqual([]);
  });
});

describe("the music", () => {
  beforeEach(() => localStorage.clear());

  test("the music plays during a game and stops at its end", () => {
    const { audio, sound } = startedGame();
    const isPlayingDuringGame = audio.state.isMusicPlaying;

    sound.playEvents([{ type: "gameOver", score: 100 }]);

    expect(isPlayingDuringGame).toBe(true);
    expect(audio.state.isMusicPlaying).toBe(false);
  });

  test("a paused game is silent, and the music comes back with it", () => {
    const { audio, sound } = startedGame();

    sound.setPaused(true);
    const isPlayingWhilePaused = audio.state.isMusicPlaying;
    sound.setPaused(false);

    expect(isPlayingWhilePaused).toBe(false);
    expect(audio.state.isMusicPlaying).toBe(true);
  });

  test("closing the game closes the audio", () => {
    const { audio, sound } = startedGame();

    sound.close();

    expect(audio.state.isMusicPlaying).toBe(false);
    expect(audio.state.isOpen).toBe(false);
  });
});

describe("muting", () => {
  beforeEach(() => localStorage.clear());

  test("a muted game plays neither sounds nor music", () => {
    const { audio, sound } = startedGame();

    sound.setMuted(true);
    sound.playEvents([shot]);

    expect(audio.played).toEqual([]);
    expect(audio.state.isMusicPlaying).toBe(false);
  });

  test("unmuting during a game brings the music back", () => {
    const { audio, sound } = startedGame();
    sound.setMuted(true);

    sound.setMuted(false);

    expect(audio.state.isMusicPlaying).toBe(true);
  });

  test("the choice to mute is kept in this browser", () => {
    startedGame().sound.setMuted(true);

    const later = startedGame();

    expect(later.sound.isMuted()).toBe(true);
    expect(later.audio.state.isMusicPlaying).toBe(false);
  });
});
