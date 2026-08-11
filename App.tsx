import AsyncStorage from '@react-native-async-storage/async-storage';
import { StatusBar } from 'expo-status-bar';
import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  Linking,
  Modal,
  Pressable,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
  ScrollView,
} from 'react-native';
import Svg, {
  Circle,
  Defs,
  Ellipse,
  G,
  LinearGradient,
  Path,
  Polygon,
  Rect,
  Stop,
} from 'react-native-svg';

import SoccerChallenge from './SoccerChallenge';

import NinjaChallenge, {
  NinjaDefeatOverlay,
} from './NinjaChallenge';
import NeymarChallenge from './NeymarChallenge';

import FreeKickChallenge from './FreeKickChallenge';

import LavaFireballChallenge from './LavaFireballChallenge';
import GranddaughterChallenge from './GranddaughterChallenge';
import MonsterChallenge from './MonsterChallenge';
type GameStatus = 'ready' | 'running' | 'gameOver';

// COIN SHOP FEATURE
type SkinId =
  | 'classic'
  | 'explorer'
  | 'champion'
  | 'ronaldo'
  | 'ninja'
  | 'lavaKing'
  | 'neymar'
  | 'robertoCarlos';

type SkinDefinition = {
  id: SkinId;
  name: string;
  cost: number;
  description: string;
  perk: string;
  jumpMultiplier: number;
  coinReward: number;
};

const SKINS: SkinDefinition[] = [
  {
    id: 'classic',
    name: 'Classic Grandpa',
    cost: 0,
    description: 'The original mountain-running Grandpa.',
    perk: 'Same jump height • 2 coins every 60',
    jumpMultiplier: 1,
    coinReward: 1,
  },
  {
    id: 'explorer',
    name: 'Explorer Grandpa',
    cost: 8,
    description: 'A seasoned trail explorer with a hiking cap.',
    perk: 'Same jump height • 2 coins every 60',
    jumpMultiplier: 1.12,
    coinReward: 1,
  },
  {
    id: 'champion',
    name: 'Champion Grandpa',
    cost: 25,
    description: 'The legendary king of the mountain.',
    perk: 'Same jump height • Double coins',
    jumpMultiplier: 1.2,
    coinReward: 2,
  },
  {
    id: 'ronaldo',
    name: 'Ronaldo No. 7',
    cost: 40,
    description:
      'An athletic football superstar in a red and green No. 7 kit.',
    perk:
      'Jumps above the distance counter • 8 coins every 60 • Exclusive football challenges',
    jumpMultiplier: 1.3,
    coinReward: 2,
  },
  {
    id: 'ninja',
    name: 'Shadow Ninja',
    cost: 60,
    description:
      'A fast masked runner trained to clear mountain hazards.',
    perk: 'Same jump height • 4 coins every 60',
    jumpMultiplier: 1.42,
    coinReward: 2,
  },
  {
    id: 'lavaKing',
    name: 'Lava King',
    cost: 90,
    description:
      'A fiery mountain warrior powered by molten armour.',
    perk: 'Same jump height • 6 coins every 60',
    jumpMultiplier: 1.55,
    coinReward: 3,
  },
  {
    id: 'neymar',
    name: 'Neymar No. 10',
    cost: 50,
    description:
      'An athletic Brazilian-style No. 10 football star.',
    perk:
      'High soccer jump • 4 coins every 60',
    jumpMultiplier: 1.35,
    coinReward: 2,
  },
  {
    id: 'robertoCarlos',
    name: 'Roberto Carlos No. 6',
    cost: 75,
    description:
      'A powerful Brazilian-style fullback with a thunderbolt left foot.',
    perk:
      'Highest counter-clearing jump • 10 coins every 60 • Ultimate power free kick',
    jumpMultiplier: 1.45,
    coinReward: 3,
  },
];

const COINS_STORAGE_KEY = 'mountain_runner_coins';
const OWNED_SKINS_STORAGE_KEY = 'mountain_runner_owned_skins';
const SELECTED_SKIN_STORAGE_KEY = 'mountain_runner_selected_skin';

function getSkin(id: SkinId): SkinDefinition {
  return (
    SKINS.find((skin) => skin.id === id) ??
    SKINS[0]
  );
}

function getSkinEmoji(id: SkinId): string {
  switch (id) {
    case 'classic':
      return '👴';
    case 'explorer':
      return '🥾';
    case 'champion':
      return '👑';
    case 'ronaldo':
      return '⚽';
    case 'ninja':
      return '🥷';
    case 'lavaKing':
      return '🔥';
    case 'neymar':
      return '🇧🇷';
    case 'robertoCarlos':
      return '💥';
    default:
      return '👴';
  }
}

type Obstacle = {
  id: number;
  x: number;
  width: number;
  height: number;
  kind: 'rock' | 'truck' | 'lava';
};

type GameState = {
  status: GameStatus;
  score: number;
  bestScore: number;
  distance: number;
  speed: number;
  runnerY: number;
  runnerVelocity: number;
  obstacles: Obstacle[];
  nextObstacleId: number;
  spawnTimer: number;
  elapsed: number;
  lastCoinMilestone: number;
};

const colours = {
  skyTop: '#72C7F3',
  skyBottom: '#E8F8FF',
  sun: '#FFD166',
  farMountain: '#91AAB2',
  middleMountain: '#557A72',
  nearMountain: '#244E43',
  snow: '#F7FCFF',
  trackTop: '#94715A',
  trackBottom: '#654938',
  white: '#FFFFFF',
  ink: '#14213D',
  rock: '#46515E',
  rockLight: '#73808D',
  truckBody: '#E85D3F',
  truckCab: '#F5A23A',
  truckWindow: '#BFE7F5',
  tyre: '#1E252B',
  hub: '#BFC8CE',
  shirt: '#F0544F',
  shorts: '#23395D',
  skin: '#D79A68',
  hair: '#35251D',
  button: '#FFB703',
};

const RUNNER_X = 84;
const RUNNER_WIDTH = 38;
const RUNNER_HEIGHT = 72;
const GRAVITY = 1850;
const JUMP_VELOCITY = -760;
const START_SPEED = 190;
const MAX_SPEED = 330;


const AIDENS_GAMES_URL = 'https://aiden-games.com.au';

function BackToAidensGamesButton() {
  return (
    <View
      pointerEvents="box-none"
      style={{
        position: 'absolute',
        top: 10,
        left: 0,
        right: 0,
        alignItems: 'center',
        zIndex: 10000,
        elevation: 20,
      }}
    >
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Back to Aiden's Games"
        onPress={() => {
          void Linking.openURL(AIDENS_GAMES_URL);
        }}
        style={{
          backgroundColor: 'rgba(7, 21, 47, 0.94)',
          borderWidth: 2,
          borderColor: '#FFFFFF',
          borderRadius: 8,
          paddingHorizontal: 14,
          paddingVertical: 7,
        }}
      >
        <Text
          style={{
            color: '#FFFFFF',
            fontSize: 13,
            fontWeight: '900',
            letterSpacing: 0.5,
          }}
        >
          ← AIDEN'S GAMES
        </Text>
      </Pressable>
    </View>
  );
}

function makeInitialState(bestScore = 0): GameState {
  return {
    status: 'ready',
    score: 0,
    bestScore,
    distance: 0,
    speed: START_SPEED,
    runnerY: 0,
    runnerVelocity: 0,
    obstacles: [],
    nextObstacleId: 1,
    spawnTimer: 1.5,
    elapsed: 0,
      lastCoinMilestone: 0,
};
}

function randomFromSeed(seed: number) {
  const number = Math.sin(seed * 12.9898) * 43758.5453;
  return number - Math.floor(number);
}

/*
 * Two-level jump controls.
 *
 * Quick tap:
 *   approximately half-height jump.
 *
 * Hold briefly:
 *   full-height jump, capped so the
 *   character remains visible.
 *
 * Every skin uses the same jump physics.
 */
const FULL_JUMP_HOLD_TIME = 0.14;
const UNIFORM_JUMP_GRAVITY = 1850;

/*
 * Fixed jump gravity.
 * Holding the screen no longer changes
 * the jump height.
 */
const FULL_JUMP_GRAVITY = 1325;

const FULL_JUMP_TOP_CLEARANCE = 112;
const LOW_JUMP_HEIGHT_RATIO = 0.52;

/*
 * Returns the fixed jump height for each skin.
 *
 * Roberto Carlos has the highest jump.
 * Ronaldo has the second-highest jump.
 * Holding the screen does not change height.
 */
function getFullJumpHeight(
  groundY: number,
  skin: SkinId,
) {
  switch (skin) {
    case 'robertoCarlos':
      /*
       * Highest jump in the game.
       * Travels completely above the
       * distance counter.
       */
      return Math.max(
        90,
        groundY + 115,
      );

    case 'ronaldo':
      /*
       * Jumps completely above the
       * distance counter, but remains
       * slightly below Roberto Carlos.
       */
      return Math.max(
        90,
        groundY + 88,
      );

    case 'neymar':
      /*
       * Neymar now also receives a much
       * higher soccer-player jump.
       */
      return Math.max(
        90,
        groundY + 8,
      );

    case 'lavaKing':
      return Math.max(
        90,
        groundY - 80,
      );

    default:
      return Math.max(
        90,
        groundY - 86,
      );
  }
}

export default function App() {
  const { width, height } = useWindowDimensions();
  const gameRef = useRef<GameState>(makeInitialState());
  const lastFrameRef = useRef<number | null>(null);
  const animationFrameRef = useRef<number | null>(null);
  const [, forceRender] = useState(0);

  const [coins, setCoins] = useState(0);
  const coinsRef = useRef(0);

  const [ownedSkins, setOwnedSkins] =
    useState<SkinId[]>(['classic']);

  const ownedSkinsRef =
    useRef<SkinId[]>(['classic']);

  const [selectedSkin, setSelectedSkin] =
    useState<SkinId>('classic');

  const selectedSkinRef =
    useRef<SkinId>('classic');

  const [showShop, setShowShop] =
    useState(false);

  const jumpHeldRef =
    useRef(false);

  const jumpHoldTimeRef =
    useRef(0);

  const jumpUpgradedRef =
    useRef(false);


  const lavaFireballActiveRef =
    useRef(false);

  const granddaughterChallengeActiveRef =
    useRef(false);


  const freeKickChallengeActiveRef =
    useRef(false);

  const [freeKickChallengeActive,
    setFreeKickChallengeActive] =
    useState(false);


  const neymarChallengeActiveRef =
    useRef(false);

  const [neymarChallengeActive,
    setNeymarChallengeActive] =
    useState(false);

  const [soccerChallengeActive,
    setSoccerChallengeActive] =
    useState(false);


  const ninjaChallengeActiveRef =
    useRef(false);

  const [ninjaDefeatVisible,
    setNinjaDefeatVisible] =
    useState(false);

  const ninjaDefeatTimerRef =
    useRef<ReturnType<
      typeof setTimeout
    > | null>(null);

  const soccerChallengeActiveRef =
    useRef(false);

  const [ronaldoKickActive,
    setRonaldoKickActive] =
    useState(false);

  const [redCardVisible,
    setRedCardVisible] =
    useState(false);

  useEffect(() => {
    let isActive = true;

    const loadSavedProgress = async () => {
      try {
        const [
          savedCoins,
          savedOwnedSkins,
          savedSelectedSkin,
        ] = await Promise.all([
          AsyncStorage.getItem(COINS_STORAGE_KEY),
          AsyncStorage.getItem(
            OWNED_SKINS_STORAGE_KEY,
          ),
          AsyncStorage.getItem(
            SELECTED_SKIN_STORAGE_KEY,
          ),
        ]);

        if (!isActive) {
          return;
        }

        const parsedCoins = Math.max(
          0,
          Number.parseInt(savedCoins ?? '0', 10) || 0,
        );

        let parsedOwnedSkins: SkinId[] = ['classic'];

        if (savedOwnedSkins) {
          const savedIds = JSON.parse(
            savedOwnedSkins,
          ) as SkinId[];

          parsedOwnedSkins = savedIds.filter((id) =>
            SKINS.some((skin) => skin.id === id),
          );

          if (!parsedOwnedSkins.includes('classic')) {
            parsedOwnedSkins.unshift('classic');
          }
        }

        const savedSelection =
          savedSelectedSkin as SkinId | null;

        const validSelectedSkin =
          savedSelection &&
          parsedOwnedSkins.includes(savedSelection)
            ? savedSelection
            : 'classic';

        coinsRef.current = parsedCoins;
        ownedSkinsRef.current = parsedOwnedSkins;
        selectedSkinRef.current =
          validSelectedSkin;

        setCoins(parsedCoins);
        setOwnedSkins(parsedOwnedSkins);
        setSelectedSkin(validSelectedSkin);
      } catch {
        // The game can still run with default values.
      }
    };

    void loadSavedProgress();

    return () => {
      isActive = false;
    };
  }, []);

  const groundY = Math.max(220, height * 0.78);

  const startGame = useCallback(() => {
    jumpHeldRef.current = false;
    jumpHoldTimeRef.current = 0;
    jumpUpgradedRef.current = false;

    lavaFireballActiveRef.current =
      false;

    granddaughterChallengeActiveRef.current =
      false;

    freeKickChallengeActiveRef.current =
      false;

    setFreeKickChallengeActive(false);

    neymarChallengeActiveRef.current =
      false;

    setNeymarChallengeActive(false);
    setSoccerChallengeActive(false);

    ninjaChallengeActiveRef.current = false;
    setNinjaDefeatVisible(false);

    if (
      ninjaDefeatTimerRef.current !== null
    ) {
      clearTimeout(
        ninjaDefeatTimerRef.current,
      );

      ninjaDefeatTimerRef.current = null;
    }

    soccerChallengeActiveRef.current = false;
    setRonaldoKickActive(false);
    setRedCardVisible(false);

    gameRef.current = makeInitialState(gameRef.current.bestScore);
    gameRef.current.status = 'running';
    lastFrameRef.current = null;
    forceRender((value) => value + 1);
  }, []);

  const handleTap = useCallback(() => {
    const game = gameRef.current;

    if (game.status !== 'running') {
      startGame();
      return;
    }

    const isOnGround = Math.abs(game.runnerY) < 3;

    if (isOnGround) {
      const currentSkin = getSkin(
        selectedSkinRef.current,
      );

      game.runnerVelocity =
        JUMP_VELOCITY *
        currentSkin.jumpMultiplier;
    }
  }, [startGame]);

  const handleSkinPress = useCallback(
    (skin: SkinDefinition) => {
      const alreadyOwned =
        ownedSkinsRef.current.includes(skin.id);

      if (alreadyOwned) {
        selectedSkinRef.current = skin.id;
        setSelectedSkin(skin.id);

        void AsyncStorage.setItem(
          SELECTED_SKIN_STORAGE_KEY,
          skin.id,
        );

        return;
      }

      if (coinsRef.current < skin.cost) {
        return;
      }

      const nextCoinTotal =
        coinsRef.current - skin.cost;

      const nextOwnedSkins = [
        ...ownedSkinsRef.current,
        skin.id,
      ];

      coinsRef.current = nextCoinTotal;
      ownedSkinsRef.current = nextOwnedSkins;
      selectedSkinRef.current = skin.id;

      setCoins(nextCoinTotal);
      setOwnedSkins(nextOwnedSkins);
      setSelectedSkin(skin.id);

      void Promise.all([
        AsyncStorage.setItem(
          COINS_STORAGE_KEY,
          String(nextCoinTotal),
        ),
        AsyncStorage.setItem(
          OWNED_SKINS_STORAGE_KEY,
          JSON.stringify(nextOwnedSkins),
        ),
        AsyncStorage.setItem(
          SELECTED_SKIN_STORAGE_KEY,
          skin.id,
        ),
      ]);
    },
    [],
  );


  const handleSoccerChallengeActiveChange =
    useCallback((active: boolean) => {
      setSoccerChallengeActive(active);
      soccerChallengeActiveRef.current =
        active;

      const game = gameRef.current;

      if (active) {
        // Give Ronaldo a completely clear field.
        game.obstacles = [];
        game.spawnTimer = 999;
      } else if (
        game.status === 'running'
      ) {
        game.spawnTimer = 2.4;
      }

      forceRender(
        (value) => value + 1,
      );
    }, []);

  const handleFreeKickChallengeActiveChange =
    useCallback((active: boolean) => {
      freeKickChallengeActiveRef.current =
        active;

      setFreeKickChallengeActive(active);

      const game = gameRef.current;

      if (active) {
        /*
         * Clear the field during the
         * power free-kick challenge.
         */
        game.obstacles = [];
        game.spawnTimer = 999;
      } else if (
        game.status === 'running'
      ) {
        game.spawnTimer = 2.5;
      }

      forceRender(
        (value) => value + 1,
      );
    }, []);

  const handleNeymarChallengeActiveChange =
    useCallback((active: boolean) => {
      neymarChallengeActiveRef.current =
        active;

      setNeymarChallengeActive(active);

      const game = gameRef.current;

      if (active) {
        game.obstacles = [];
        game.spawnTimer = 999;
      } else if (
        game.status === 'running'
      ) {
        game.spawnTimer = 2.5;
      }

      forceRender(
        (value) => value + 1,
      );
    }, []);


  const handleSoccerKickStateChange =
    useCallback((kicking: boolean) => {
      setRonaldoKickActive(kicking);
    }, []);

  const triggerRedCard =
    useCallback(() => {
      setRedCardVisible(true);

      setTimeout(() => {
        setRedCardVisible(false);
      }, 1900);
    }, []);

  const handleNinjaChallengeActiveChange =
    useCallback((active: boolean) => {
      ninjaChallengeActiveRef.current =
        active;

      const game = gameRef.current;

      if (active) {
        /*
         * Clear every normal obstacle while
         * the rival Ninja encounter runs.
         */
        game.obstacles = [];
        game.spawnTimer = 999;
      } else if (
        game.status === 'running'
      ) {
        game.spawnTimer = 2.5;
      }

      forceRender(
        (value) => value + 1,
      );
    }, []);

  const triggerNinjaDefeat =
    useCallback(() => {
      setNinjaDefeatVisible(true);

      if (
        ninjaDefeatTimerRef.current !== null
      ) {
        clearTimeout(
          ninjaDefeatTimerRef.current,
        );
      }

      ninjaDefeatTimerRef.current =
        setTimeout(() => {
          setNinjaDefeatVisible(false);
          ninjaDefeatTimerRef.current = null;
        }, 1750);
    }, []);

  const handleNinjaEnemyHit =
    useCallback(() => {
      const game = gameRef.current;

      if (game.status !== 'running') {
        return;
      }

      game.status = 'gameOver';
      game.runnerVelocity = 0;

      triggerNinjaDefeat();

      forceRender(
        (value) => value + 1,
      );
    }, [triggerNinjaDefeat]);

  useEffect(() => {
    return () => {
      if (
        ninjaDefeatTimerRef.current !== null
      ) {
        clearTimeout(
          ninjaDefeatTimerRef.current,
        );
      }
    };
  }, []);

  const handleLavaFireballHit =
    useCallback(() => {
      const game = gameRef.current;

      if (
        game.status !== 'running'
      ) {
        return;
      }

      game.status = 'gameOver';
      game.runnerVelocity = 0;

      lavaFireballActiveRef.current =
        false;

      forceRender(
        (value) => value + 1,
      );
    }, []);

  const handleLavaFireballActiveChange =
    useCallback((active: boolean) => {
      lavaFireballActiveRef.current =
        active;

      const game = gameRef.current;

      if (active) {
        /*
         * The fire volley destroys all
         * nearby rocks and lava pits.
         */
        game.obstacles = [];
        game.spawnTimer = 999;
      } else if (
        game.status === 'running'
      ) {
        game.spawnTimer = 2.3;
      }

      forceRender(
        (value) => value + 1,
      );
    }, []);

  const handleGranddaughterActiveChange =
    useCallback((active: boolean) => {
      granddaughterChallengeActiveRef.current =
        active;

      const game = gameRef.current;

      if (active) {
        game.obstacles = [];
        game.spawnTimer = 999;
      } else if (
        game.status === 'running'
      ) {
        game.spawnTimer = 2.4;
      }

      forceRender(
        (value) => value + 1,
      );
    }, []);

  const handleGranddaughterIceCreamCost =
    useCallback(() => {
      const nextCoinTotal = Math.max(
        0,
        coinsRef.current - 4,
      );

      coinsRef.current =
        nextCoinTotal;

      setCoins(nextCoinTotal);

      void AsyncStorage.setItem(
        COINS_STORAGE_KEY,
        String(nextCoinTotal),
      );
    }, []);

  const handleSoccerMiss =
    useCallback(() => {
      const nextCoinTotal = Math.max(
        0,
        coinsRef.current - 4,
      );

      coinsRef.current = nextCoinTotal;
      setCoins(nextCoinTotal);

      void AsyncStorage.setItem(
        COINS_STORAGE_KEY,
        String(nextCoinTotal),
      );
    }, []);

  const handleJumpPressIn =
    useCallback(() => {
      const game = gameRef.current;

      /*
       * Preserve the normal start and
       * restart behaviour.
       */
      if (game.status !== 'running') {
        handleTap();
        return;
      }

      /*
       * Only jump while standing on the
       * ground. Every press now produces
       * the same jump for the selected skin.
       */
      const characterIsGrounded =
        game.runnerY >= -1 &&
        Math.abs(
          game.runnerVelocity,
        ) < 40;

      if (!characterIsGrounded) {
        return;
      }

      jumpHeldRef.current = false;
      jumpHoldTimeRef.current = 0;

      /*
       * Mark the jump as fully powered
       * immediately. Holding the screen
       * cannot increase it any further.
       */
      jumpUpgradedRef.current = true;

      const fixedJumpHeight =
        getFullJumpHeight(
          groundY,
          selectedSkinRef.current,
        );

      game.runnerVelocity =
        -Math.sqrt(
          2 *
            FULL_JUMP_GRAVITY *
            fixedJumpHeight,
        );
    }, [
      groundY,
      handleTap,
    ]);

  const handleJumpPressOut =
    useCallback(() => {
      /*
       * No hold-duration behaviour.
       * Releasing the screen does nothing.
       */
      jumpHeldRef.current = false;
      jumpHoldTimeRef.current = 0;
    }, []);


  useEffect(() => {
    const updateGame = (timestamp: number) => {
      const game = gameRef.current;
      const previousTimestamp = lastFrameRef.current ?? timestamp;
      const deltaTime = Math.min(
        (timestamp - previousTimestamp) / 1000,
        0.035,
      );

      lastFrameRef.current = timestamp;

      if (game.status === 'running') {
        game.elapsed += deltaTime;
        game.distance += game.speed * deltaTime;
        game.score = Math.floor(game.distance * 0.027);

        const currentCoinMilestone =
          Math.floor(game.score / 60);

        if (
          currentCoinMilestone >
          game.lastCoinMilestone
        ) {
          const milestonesPassed =
            currentCoinMilestone -
            game.lastCoinMilestone;

          const currentSkin = getSkin(
            selectedSkinRef.current,
          );

          const coinsEarned =
            milestonesPassed *
            2 *
            currentSkin.coinReward;

          game.lastCoinMilestone =
            currentCoinMilestone;

          const nextCoinTotal =
            coinsRef.current + coinsEarned;

          coinsRef.current = nextCoinTotal;
          setCoins(nextCoinTotal);

          void AsyncStorage.setItem(
            COINS_STORAGE_KEY,
            String(nextCoinTotal),
          );
        }
        game.bestScore = Math.max(game.bestScore, game.score);
        game.speed = Math.min(
          MAX_SPEED,
          START_SPEED + game.score * 0.8,
        );

        const fullJumpHeight =
          Math.max(
            90,
            groundY -
              FULL_JUMP_TOP_CLEARANCE,
          );

        /*
         * Holding for a short moment upgrades
         * the existing low jump to the fixed
         * full-height jump.
         */
        if (
          jumpHeldRef.current &&
          !jumpUpgradedRef.current &&
          game.runnerVelocity < 0
        ) {
          jumpHoldTimeRef.current +=
            deltaTime;

          if (
            jumpHoldTimeRef.current >=
            FULL_JUMP_HOLD_TIME
          ) {
            const currentRise =
              Math.max(
                0,
                -game.runnerY,
              );

            const remainingRise =
              Math.max(
                0,
                fullJumpHeight -
                  currentRise,
              );

            if (remainingRise > 0) {
              game.runnerVelocity =
                -Math.sqrt(
                  2 *
                    UNIFORM_JUMP_GRAVITY *
                    remainingRise,
                );
            }

            jumpUpgradedRef.current =
              true;
          }
        }

        game.runnerVelocity +=
          UNIFORM_JUMP_GRAVITY *
          deltaTime;
        game.runnerY += game.runnerVelocity * deltaTime;

if (game.runnerY > 0) {
          game.runnerY = 0;
          game.runnerVelocity = 0;
        }

        game.spawnTimer -= deltaTime;

        if (
          game.spawnTimer <= 0 &&
          !soccerChallengeActiveRef.current &&
          !ninjaChallengeActiveRef.current &&
          !neymarChallengeActiveRef.current &&
          !freeKickChallengeActiveRef.current
         &&
          !lavaFireballActiveRef.current &&
          !granddaughterChallengeActiveRef.current) {
          const seed =
            game.nextObstacleId +
            Math.floor(game.distance / 120);

          const obstacleRoll =
            randomFromSeed(seed + 2);

          const isLava =
            obstacleRoll > 0.74;

          const obstacleWidth = isLava
            ? 92 + randomFromSeed(seed + 3) * 45
            : 30 + randomFromSeed(seed) * 24;

          /*
           * Lava visually sits inside the ground, but its
           * collision height is larger so Grandpa must make
           * a proper jump to clear it.
           */
          const obstacleHeight = isLava
            ? 42
            : 32 + randomFromSeed(seed + 4) * 34;

          game.obstacles.push({
            id: game.nextObstacleId,
            x: width + 80,
            width: obstacleWidth,
            height: obstacleHeight,
            kind: isLava ? 'lava' : 'rock',
          });

          game.nextObstacleId += 1;

          game.spawnTimer = isLava
            ? 1.7 +
              randomFromSeed(seed + 7) * 0.65
            : 1.2 +
              randomFromSeed(seed + 7) * 1.15;
        }

        game.obstacles.forEach((obstacle) => {
          obstacle.x -= game.speed * deltaTime;
        });

        game.obstacles = game.obstacles.filter(
          (obstacle) => obstacle.x > -100,
        );

        const runnerLeft = RUNNER_X + 5;
        const runnerRight = RUNNER_X + RUNNER_WIDTH - 5;
        const runnerTop =
          groundY - RUNNER_HEIGHT + game.runnerY + 8;
        const runnerBottom = groundY + game.runnerY - 4;

        const hasCollided = game.obstacles.some((obstacle) => {
          const obstacleLeft = obstacle.x + 5;
          const obstacleRight =
            obstacle.x + obstacle.width - 5;
          const obstacleTop =
            groundY - obstacle.height + 6;

          return (
            runnerRight > obstacleLeft &&
            runnerLeft < obstacleRight &&
            runnerBottom > obstacleTop &&
            runnerTop < groundY
          );
        });

        if (hasCollided) {
          if (
            selectedSkinRef.current ===
            'ronaldo'
          ) {
            triggerRedCard();
          }

          if (
            selectedSkinRef.current ===
            'ninja'
          ) {
            triggerNinjaDefeat();
          }

          game.status = 'gameOver';
          game.runnerVelocity = 0;
        }

        forceRender((value) => value + 1);
      }

      animationFrameRef.current =
        requestAnimationFrame(updateGame);
    };

    animationFrameRef.current =
      requestAnimationFrame(updateGame);

    return () => {
      if (animationFrameRef.current !== null) {
        cancelAnimationFrame(animationFrameRef.current);
      }
    };
  }, [groundY, width]);

  const game = gameRef.current;

  const hundredDistanceBlock = Math.floor(
    game.score / 100,
  );

  const isNight =
    hundredDistanceBlock % 2 === 1;

  const runPhase =
    game.elapsed * (4.8 + game.speed / 175);
  const legSwing = Math.sin(runPhase) * 11;
  const armSwing =
    Math.sin(runPhase + Math.PI) * 8;

  const runnerBob =
    game.status === 'running' && game.runnerY === 0
      ? Math.abs(Math.sin(runPhase)) * 2
      : 0;

  const farOffset =
    -((game.distance * 0.08) % 520);
  const middleOffset =
    -((game.distance * 0.17) % 460);
  const cloudOffset =
    -((game.distance * 0.035) % (width + 260));
  const trackOffset =
    -((game.distance * 0.7) % 180);

  return (
    <View style={styles.container}>
      <StatusBar hidden />

      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Mountain Runner. Tap to start or jump."
        onPressIn={handleJumpPressIn}
        onPressOut={handleJumpPressOut}
        style={StyleSheet.absoluteFill}
      >
        <Svg
          width={width}
          height={height}
          viewBox={`0 0 ${width} ${height}`}
        >
          <Defs>
            <LinearGradient
              id="sky"
              x1="0"
              y1="0"
              x2="0"
              y2="1"
            >
              <Stop
                offset="0"
                stopColor={
                  isNight ? '#07152F' : colours.skyTop
                }
              />
              <Stop
                offset="1"
                stopColor={
                  isNight ? '#183E68' : colours.skyBottom
                }
              />
            </LinearGradient>

            <LinearGradient
              id="track"
              x1="0"
              y1="0"
              x2="0"
              y2="1"
            >
              <Stop
                offset="0"
                stopColor={
                  isNight ? '#46515E' : colours.trackTop
                }
              />
              <Stop
                offset="1"
                stopColor={
                  isNight ? '#222B35' : colours.trackBottom
                }
              />
            </LinearGradient>
          </Defs>

          <Rect
            width={width}
            height={height}
            fill="url(#sky)"
          />

          {isNight ? (
            <G>
              <Circle
                cx={width * 0.78}
                cy={height * 0.19}
                r={height * 0.07}
                fill="#F4F1D0"
              />

              <Circle
                cx={width * 0.755}
                cy={height * 0.17}
                r={height * 0.012}
                fill="#D4D2B9"
                opacity="0.65"
              />

              <Circle
                cx={width * 0.8}
                cy={height * 0.21}
                r={height * 0.009}
                fill="#D4D2B9"
                opacity="0.55"
              />

              <Circle
                cx={width * 0.12}
                cy={height * 0.14}
                r="2.2"
                fill="#FFFFFF"
              />

              <Circle
                cx={width * 0.25}
                cy={height * 0.22}
                r="1.8"
                fill="#FFFFFF"
              />

              <Circle
                cx={width * 0.39}
                cy={height * 0.12}
                r="2.4"
                fill="#FFFFFF"
              />

              <Circle
                cx={width * 0.54}
                cy={height * 0.25}
                r="1.7"
                fill="#FFFFFF"
              />

              <Circle
                cx={width * 0.65}
                cy={height * 0.1}
                r="2"
                fill="#FFFFFF"
              />

              <Circle
                cx={width * 0.9}
                cy={height * 0.3}
                r="2.2"
                fill="#FFFFFF"
              />

              <Circle
                cx={width * 0.96}
                cy={height * 0.13}
                r="1.6"
                fill="#FFFFFF"
              />
            </G>
          ) : (
            <Circle
              cx={width * 0.78}
              cy={height * 0.19}
              r={height * 0.085}
              fill={colours.sun}
            />
          )}

          <G
            transform={`translate(${cloudOffset}, 0)`}
            opacity={isNight ? 0.16 : 0.75}
          >
            <Ellipse
              cx="120"
              cy={height * 0.19}
              rx="58"
              ry="19"
              fill={colours.white}
            />
            <Circle
              cx="92"
              cy={height * 0.17}
              r="22"
              fill={colours.white}
            />
            <Circle
              cx="136"
              cy={height * 0.16}
              r="29"
              fill={colours.white}
            />

            <Ellipse
              cx={width + 350}
              cy={height * 0.27}
              rx="68"
              ry="20"
              fill={colours.white}
            />
            <Circle
              cx={width + 320}
              cy={height * 0.25}
              r="25"
              fill={colours.white}
            />
            <Circle
              cx={width + 368}
              cy={height * 0.24}
              r="31"
              fill={colours.white}
            />
          </G>

          <G transform={`translate(${farOffset}, 0)`}>
            <MountainLayer
              mountainWidth={520}
              groundY={groundY}
              peakY={height * 0.29}
              fill={
                isNight ? '#31445B' : colours.farMountain
              }
              repetitions={4}
              snowOpacity={0.75}
            />
          </G>

          <G
            transform={`translate(${middleOffset}, 0)`}
          >
            <MountainLayer
              mountainWidth={460}
              groundY={groundY + 22}
              peakY={height * 0.39}
              fill={
                isNight ? '#1D3847' : colours.middleMountain
              }
              repetitions={5}
              snowOpacity={0.9}
            />
          </G>

          <Path
            d={`M 0 ${groundY - 10}
                C ${width * 0.12} ${groundY - 56},
                  ${width * 0.23} ${groundY + 8},
                  ${width * 0.36} ${groundY - 22}
                C ${width * 0.49} ${groundY - 70},
                  ${width * 0.61} ${groundY + 2},
                  ${width * 0.73} ${groundY - 24}
                C ${width * 0.84} ${groundY - 61},
                  ${width * 0.93} ${groundY - 7},
                  ${width} ${groundY - 28}
                L ${width} ${height}
                L 0 ${height}
                Z`}
            fill={
              isNight ? '#102A34' : colours.nearMountain
            }
          />

          <Path
            d={`M 0 ${groundY}
                C ${width * 0.18} ${groundY - 4},
                  ${width * 0.32} ${groundY + 7},
                  ${width * 0.5} ${groundY}
                C ${width * 0.66} ${groundY - 5},
                  ${width * 0.83} ${groundY + 8},
                  ${width} ${groundY}
                L ${width} ${height}
                L 0 ${height}
                Z`}
            fill="url(#track)"
          />

          <G
            transform={`translate(${trackOffset}, 0)`}
            opacity="0.3"
          >
            {Array.from({
              length: Math.ceil(width / 180) + 3,
            }).map((_, index) => (
              <Path
                key={`track-${index}`}
                d={`M ${index * 180 + 36}
                    ${groundY + 30}
                    q 26 12 64 0`}
                stroke={colours.white}
                strokeWidth="4"
                strokeLinecap="round"
                fill="none"
              />
            ))}
          </G>

          {game.obstacles.map((obstacle) =>
            obstacle.kind === 'lava' ? (
              <LavaHole
                key={obstacle.id}
                obstacle={obstacle}
                groundY={groundY}
              />
            ) : (
              <Rock
                key={obstacle.id}
                obstacle={obstacle}
                groundY={groundY}
              />
            ),
          )}

          <Runner
            x={RUNNER_X}
            groundY={groundY}
            runnerY={game.runnerY - runnerBob}
            legSwing={legSwing}
            armSwing={armSwing}
            skin={selectedSkin}
            isKicking={ronaldoKickActive}
            isNight={isNight}
          />
        </Svg>

        <View
          pointerEvents="none"
          style={styles.hud}
        >
          <View>
            <Text
              style={[
                styles.smallLabel,
                isNight && styles.nightHudText,
              ]}
            >
              DISTANCE
            </Text>

            <Text
              style={[
                styles.score,
                isNight && styles.nightHudText,
              ]}
            >
              {game.score
                .toString()
                .padStart(4, '0')}
            </Text>
          </View>

          <View style={styles.hudRight}>
            <View
              style={[
                styles.coinBox,
                isNight && styles.nightHudPanel,
              ]}
            >
              <Text style={styles.coinLabel}>
                COINS
              </Text>

              <Text style={styles.coinAmount}>
                ● {coins}
              </Text>
            </View>

            <View
              style={[
                styles.bestBox,
                isNight && styles.nightHudPanel,
              ]}
            >
              <Text style={styles.bestLabel}>
                BEST
              </Text>

              <Text style={styles.bestScore}>
                {game.bestScore}
              </Text>
            </View>
          </View>
        </View>

        {game.status !== 'running' && (
          <View
            pointerEvents="none"
            style={styles.overlay}
          >
            <View style={styles.card}>
              <Text style={styles.kicker}>
                HIGH ALTITUDE • ENDLESS RUN
              </Text>

              <Text style={styles.title}>
                MOUNTAIN RUNNER
              </Text>

              <Text style={styles.subtitle}>
                {game.status === 'gameOver'
                  ? `You made it ${game.score} points up the trail.`
                  : 'Race the ridge, clear the rocks and keep climbing.'}
              </Text>

              {game.status === 'gameOver' && (
                <Text style={styles.finalScore}>
                  SCORE {game.score}
                </Text>
              )}

              <View style={styles.tapButton}>
                <Text style={styles.tapText}>
                  {game.status === 'gameOver'
                    ? 'TAP TO RUN AGAIN'
                    : 'TAP TO START'}
                </Text>
              </View>

              <Text style={styles.instructions}>
                Tap while running to jump
              </Text>
            </View>
          </View>
        )}
      </Pressable>

      <BackToAidensGamesButton />

      <SoccerChallenge
        enabled={
          selectedSkin === 'ronaldo' &&
          !freeKickChallengeActive &&
          !neymarChallengeActive
        }
        gameStatus={game.status}
        gameSpeed={game.speed}
        width={width}
        groundY={groundY}
        onMiss={handleSoccerMiss}
        onChallengeActiveChange={
          handleSoccerChallengeActiveChange
        }
        onKickStateChange={
          handleSoccerKickStateChange
        }
      />

      <NeymarChallenge
        enabled={
          selectedSkin === 'ronaldo' &&
          !freeKickChallengeActive &&
          !soccerChallengeActive
        }
        gameStatus={game.status}
        gameSpeed={game.speed}
        width={width}
        groundY={groundY}
        onChallengeActiveChange={
          handleNeymarChallengeActiveChange
        }
        onKickStateChange={
          handleSoccerKickStateChange
        }
      />

      <MonsterChallenge

        active={

          gameRef.current.status === 'running'

        }

        minDelayMs={8000}

        maxDelayMs={15000}

        visibleTimeMs={2500}

      />


      <FreeKickChallenge
        enabled={
          (
            selectedSkin ===
              'robertoCarlos' ||
            selectedSkin === 'ronaldo'
          ) &&
          !soccerChallengeActive &&
          !neymarChallengeActive
        }
        player={
          selectedSkin ===
          'robertoCarlos'
            ? 'robertoCarlos'
            : 'ronaldo'
        }
        gameStatus={game.status}
        gameSpeed={game.speed}
        width={width}
        groundY={groundY}
        onChallengeActiveChange={
          handleFreeKickChallengeActiveChange
        }
        onKickStateChange={
          handleSoccerKickStateChange
        }
      />



      <NinjaChallenge
        enabled={
          selectedSkin === 'ninja'
        }
        gameStatus={game.status}
        gameSpeed={game.speed}
        width={width}
        groundY={groundY}
        onChallengeActiveChange={
          handleNinjaChallengeActiveChange
        }
        onEnemyHit={
          handleNinjaEnemyHit
        }
      />

      <NinjaDefeatOverlay
        visible={ninjaDefeatVisible}
        width={width}
        height={height}
      />

      <LavaFireballChallenge
        enabled={
          selectedSkin === 'lavaKing'
        }
        gameStatus={game.status}
        gameSpeed={game.speed}
        runnerY={game.runnerY}
        width={width}
        groundY={groundY}
        onChallengeActiveChange={
          handleLavaFireballActiveChange
        }
        onHit={
          handleLavaFireballHit
        }
      />

      <GranddaughterChallenge
        enabled={
          selectedSkin === 'classic' ||
          selectedSkin === 'explorer' ||
          selectedSkin === 'champion'
        }
        gameStatus={game.status}
        gameSpeed={game.speed}
        width={width}
        groundY={groundY}
        onChallengeActiveChange={
          handleGranddaughterActiveChange
        }
        onIceCreamCost={
          handleGranddaughterIceCreamCost
        }
      />



      {redCardVisible && (
        <View
          pointerEvents="none"
          style={styles.redCardOverlay}
        >
          <View style={styles.redCardPanel}>
            <View style={styles.redCardGraphic} />

            <Text style={styles.redCardTitle}>
              RED CARD
            </Text>

            <Text style={styles.redCardSubtitle}>
              RONALDO SENT OFF
            </Text>

            <Text style={styles.redCardReason}>
              Obstacle collision
            </Text>
          </View>
        </View>
      )}


      {game.status !== 'running' && (
        <Pressable
          onPress={() => setShowShop(true)}
          style={styles.shopButton}
        >
          <Text style={styles.shopButtonText}>
            SKINS
          </Text>

          <Text style={styles.shopButtonCoins}>
            ● {coins}
          </Text>
        </Pressable>
      )}

      <Modal
        visible={showShop}
        transparent
        animationType="fade"
        onRequestClose={() => setShowShop(false)}
      >
        <View style={styles.shopOverlay}>
          <View style={styles.shopCard}>
            <ScrollView
              showsVerticalScrollIndicator={false}
              contentContainerStyle={
                styles.shopScrollContent
              }
            >
              <View style={styles.shopHeader}>
              <View>
                <Text style={styles.shopTitle}>
                  GRANDPA SKINS
                </Text>

                <Text style={styles.shopSubtitle}>
                  Better skins provide useful bonuses.
                </Text>
              </View>

              <View style={styles.shopCoinBalance}>
                <Text style={styles.shopCoinText}>
                  ● {coins} COINS
                </Text>
              </View>
            </View>

            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.skinGrid}
            >
              {SKINS.map((skinOption) => {
                const isOwned =
                  ownedSkins.includes(skinOption.id);

                const isSelected =
                  selectedSkin === skinOption.id;

                const canAfford =
                  coins >= skinOption.cost;

                let buttonText = `${skinOption.cost} COINS`;

                if (isSelected) {
                  buttonText = 'EQUIPPED';
                } else if (isOwned) {
                  buttonText = 'EQUIP';
                } else if (skinOption.cost === 0) {
                  buttonText = 'FREE';
                }

                return (
                  <Pressable
                    key={skinOption.id}
                    disabled={
                      !isOwned && !canAfford
                    }
                    onPress={() =>
                      handleSkinPress(skinOption)
                    }
                    style={[
                      styles.skinCard,
                      isSelected &&
                        styles.skinCardSelected,
                      !isOwned &&
                        !canAfford &&
                        styles.skinCardDisabled,
                    ]}
                  >
                    <View
                      style={[
                        styles.skinPreview,
                        skinOption.id ===
                          'explorer' &&
                          styles.explorerPreview,
                        skinOption.id ===
                          'champion' &&
                          styles.championPreview,
                      ]}
                    >
                      <Text style={styles.skinEmoji}>
                        {getSkinEmoji(skinOption.id)}
                      </Text>
                    </View>

                    <Text style={styles.skinName}>
                      {skinOption.name}
                    </Text>

                    <Text
                      style={styles.skinDescription}
                    >
                      {skinOption.description}
                    </Text>

                    <Text style={styles.skinPerk}>
                      {skinOption.perk}
                    </Text>

                    <View
                      style={[
                        styles.skinPurchaseButton,
                        isSelected &&
                          styles.skinEquippedButton,
                        !isOwned &&
                          !canAfford &&
                          styles.skinPurchaseDisabled,
                      ]}
                    >
                      <Text
                        style={
                          styles.skinPurchaseText
                        }
                      >
                        {buttonText}
                      </Text>
                    </View>
                  </Pressable>
                );
              })}
            </ScrollView>

            <Pressable
              onPress={() => setShowShop(false)}
              style={styles.closeShopButton}
            >
              <Text style={styles.closeShopText}>
                CLOSE
              </Text>
            </Pressable>
            </ScrollView>
          </View>
        </View>
      </Modal>
    </View>
  );
}

type MountainLayerProps = {
  mountainWidth: number;
  groundY: number;
  peakY: number;
  fill: string;
  repetitions: number;
  snowOpacity: number;
};

function MountainLayer({
  mountainWidth,
  groundY,
  peakY,
  fill,
  repetitions,
  snowOpacity,
}: MountainLayerProps) {
  return (
    <G>
      {Array.from({
        length: repetitions,
      }).map((_, index) => {
        const x = index * mountainWidth;
        const adjustedPeak =
          peakY + (index % 2 === 0 ? 0 : 42);

        return (
          <G key={`mountain-${index}`}>
            <Polygon
              points={`${x - mountainWidth * 0.14},${groundY}
                       ${x + mountainWidth * 0.5},${adjustedPeak}
                       ${x + mountainWidth * 1.12},${groundY}`}
              fill={fill}
            />

            <Polygon
              points={`${x + mountainWidth * 0.5},${adjustedPeak}
                       ${x + mountainWidth * 0.36},${adjustedPeak + 74}
                       ${x + mountainWidth * 0.48},${adjustedPeak + 57}
                       ${x + mountainWidth * 0.57},${adjustedPeak + 79}
                       ${x + mountainWidth * 0.68},${adjustedPeak + 101}`}
              fill={colours.snow}
              opacity={snowOpacity}
            />
          </G>
        );
      })}
    </G>
  );
}

function Rock({
  obstacle,
  groundY,
}: {
  obstacle: Obstacle;
  groundY: number;
}) {
  const x = obstacle.x;
  const y = groundY - obstacle.height;

  return (
    <G>
      <Ellipse
        cx={x + obstacle.width / 2}
        cy={groundY + 3}
        rx={obstacle.width * 0.55}
        ry="7"
        fill="rgba(0,0,0,0.22)"
      />

      <Path
        d={`M ${x} ${groundY}
            L ${x + obstacle.width * 0.12}
              ${y + obstacle.height * 0.42}
            L ${x + obstacle.width * 0.42}
              ${y}
            L ${x + obstacle.width * 0.82}
              ${y + obstacle.height * 0.28}
            L ${x + obstacle.width}
              ${groundY}
            Z`}
        fill={colours.rock}
      />

      <Path
        d={`M ${x + obstacle.width * 0.42}
              ${y}
            L ${x + obstacle.width * 0.82}
              ${y + obstacle.height * 0.28}
            L ${x + obstacle.width * 0.63}
              ${y + obstacle.height * 0.45}
            Z`}
        fill={colours.rockLight}
        opacity="0.75"
      />
    </G>
  );
}


function Truck({
  obstacle,
  groundY,
}: {
  obstacle: Obstacle;
  groundY: number;
}) {
  const x = obstacle.x;
  const y = groundY - obstacle.height;
  const frontWheelX = x + 18;
  const rearWheelX = x + obstacle.width - 17;

  return (
    <G>
      <Ellipse
        cx={x + obstacle.width / 2}
        cy={groundY + 3}
        rx={obstacle.width * 0.54}
        ry="7"
        fill="rgba(0,0,0,0.22)"
      />

      <Rect
        x={x + 33}
        y={y + 8}
        width={obstacle.width - 37}
        height={obstacle.height - 20}
        rx="4"
        fill={colours.truckBody}
      />

      <Rect
        x={x + 37}
        y={y + 15}
        width={Math.max(18, obstacle.width - 46)}
        height="5"
        rx="2.5"
        fill="rgba(255,255,255,0.34)"
      />

      <Path
        d={`M ${x + 3} ${groundY - 12}
            L ${x + 3} ${y + 21}
            Q ${x + 3} ${y + 16}
              ${x + 9} ${y + 16}
            L ${x + 22} ${y + 16}
            L ${x + 31} ${y + 28}
            L ${x + 34} ${groundY - 12}
            Z`}
        fill={colours.truckCab}
      />

      <Polygon
        points={`${x + 10},${y + 19}
                 ${x + 21},${y + 19}
                 ${x + 28},${y + 27}
                 ${x + 10},${y + 27}`}
        fill={colours.truckWindow}
      />

      <Rect
        x={x}
        y={groundY - 15}
        width="8"
        height="5"
        rx="2"
        fill={colours.rockLight}
      />

      <Circle
        cx={x + 5}
        cy={groundY - 21}
        r="3"
        fill={colours.button}
      />

      <Circle
        cx={frontWheelX}
        cy={groundY - 6}
        r="9"
        fill={colours.tyre}
      />

      <Circle
        cx={frontWheelX}
        cy={groundY - 6}
        r="4"
        fill={colours.hub}
      />

      <Circle
        cx={rearWheelX}
        cy={groundY - 6}
        r="9"
        fill={colours.tyre}
      />

      <Circle
        cx={rearWheelX}
        cy={groundY - 6}
        r="4"
        fill={colours.hub}
      />
    </G>
  );
}


function LavaHole({
  obstacle,
  groundY,
}: {
  obstacle: Obstacle;
  groundY: number;
}) {
  const x = obstacle.x;
  const centreX = x + obstacle.width / 2;
  const lavaY = groundY - 3;

  return (
    <G>
      {/* Shadow beneath the broken ground */}
      <Ellipse
        cx={centreX}
        cy={groundY + 4}
        rx={obstacle.width * 0.55}
        ry="11"
        fill="rgba(0,0,0,0.34)"
      />

      {/* Broken rocky rim */}
      <Path
        d={`M ${x} ${groundY}
            L ${x + obstacle.width * 0.08}
              ${groundY - 9}
            L ${x + obstacle.width * 0.18}
              ${groundY - 5}
            L ${x + obstacle.width * 0.28}
              ${groundY - 11}
            L ${x + obstacle.width * 0.39}
              ${groundY - 6}
            L ${x + obstacle.width * 0.5}
              ${groundY - 12}
            L ${x + obstacle.width * 0.62}
              ${groundY - 6}
            L ${x + obstacle.width * 0.73}
              ${groundY - 11}
            L ${x + obstacle.width * 0.84}
              ${groundY - 5}
            L ${x + obstacle.width * 0.94}
              ${groundY - 9}
            L ${x + obstacle.width}
              ${groundY}
            Z`}
        fill="#2C2524"
      />

      {/* Dark molten edge */}
      <Ellipse
        cx={centreX}
        cy={lavaY}
        rx={obstacle.width * 0.45}
        ry="10"
        fill="#741D12"
      />

      {/* Main lava */}
      <Ellipse
        cx={centreX}
        cy={lavaY - 1}
        rx={obstacle.width * 0.39}
        ry="7"
        fill="#FF4D16"
      />

      {/* Hot centre */}
      <Ellipse
        cx={centreX - obstacle.width * 0.06}
        cy={lavaY - 2}
        rx={obstacle.width * 0.23}
        ry="4"
        fill="#FFB000"
      />

      <Path
        d={`M ${x + obstacle.width * 0.18}
              ${lavaY - 2}
            Q ${x + obstacle.width * 0.34}
              ${lavaY - 8}
              ${x + obstacle.width * 0.47}
              ${lavaY - 2}
            Q ${x + obstacle.width * 0.62}
              ${lavaY + 3}
              ${x + obstacle.width * 0.82}
              ${lavaY - 3}`}
        stroke="#FFE066"
        strokeWidth="3"
        strokeLinecap="round"
        fill="none"
      />

      {/* Lava bubbles */}
      <Circle
        cx={x + obstacle.width * 0.3}
        cy={lavaY - 7}
        r="3"
        fill="#FFD166"
      />

      <Circle
        cx={x + obstacle.width * 0.68}
        cy={lavaY - 5}
        r="2.4"
        fill="#FFD166"
      />

      <Circle
        cx={x + obstacle.width * 0.78}
        cy={lavaY - 8}
        r="1.8"
        fill="#FFF0A6"
      />
    </G>
  );
}


type SpecialRunnerProps = {
  x: number;
  groundY: number;
  runnerY: number;
  legSwing: number;
  armSwing: number;
  isNight: boolean;
  isKicking?: boolean;
};

function RonaldoRunner({
  x,
  groundY,
  runnerY,
  legSwing,
  armSwing,
  isNight,
  isKicking = false,
}: SpecialRunnerProps) {
  const baseY = groundY - 4 + runnerY;
  const hipY = baseY - 31;
  const shoulderY = baseY - 58;
  const headY = baseY - 76;

  const jerseyColour = isNight
    ? '#162050'
    : '#C8102E';

  const shortsColour = isNight
    ? '#26346F'
    : '#087A55';

  return (
    <G>
      <Ellipse
        cx={x + 20}
        cy={groundY + 3}
        rx="27"
        ry="7"
        fill="rgba(0,0,0,0.22)"
        opacity={runnerY < -8 ? 0.08 : 0.32}
      />

      {/* Back leg */}
      <Path
        d={`M ${x + 18} ${hipY}
            L ${x + 10 - legSwing * 0.4}
              ${baseY - 17}
            L ${x + 2 - legSwing}
              ${baseY - 3}`}
        stroke="#C9835D"
        strokeWidth="8"
        strokeLinecap="round"
        strokeLinejoin="round"
        fill="none"
      />

      {/* Back football sock */}
      <Path
        d={`M ${x + 4 - legSwing}
              ${baseY - 14}
            L ${x + 2 - legSwing}
              ${baseY - 3}`}
        stroke="#F6F7F8"
        strokeWidth="9"
        strokeLinecap="round"
      />

      {/* Back boot */}
      <Path
        d={`M ${x - 5 - legSwing}
              ${baseY}
            Q ${x + 3 - legSwing}
              ${baseY - 6}
              ${x + 13 - legSwing}
              ${baseY}
            L ${x + 12 - legSwing}
              ${baseY + 4}
            L ${x - 5 - legSwing}
              ${baseY + 4}
            Z`}
        fill="#17191D"
      />

      <Path
        d={`M ${x - 1 - legSwing}
              ${baseY + 1}
            L ${x + 10 - legSwing}
              ${baseY + 1}`}
        stroke="#E0B328"
        strokeWidth="2"
      />

      {/* Front leg */}
      <Path
        d={`M ${x + 26} ${hipY}
            L ${x + 31 + legSwing * 0.35}
              ${baseY - 17}
            L ${x + 41 + legSwing}
              ${baseY - 4}`}
        stroke="#C9835D"
        strokeWidth="8"
        strokeLinecap="round"
        strokeLinejoin="round"
        fill="none"
      />

      {/* Front football sock */}
      <Path
        d={`M ${x + 39 + legSwing}
              ${baseY - 14}
            L ${x + 41 + legSwing}
              ${baseY - 4}`}
        stroke="#F6F7F8"
        strokeWidth="9"
        strokeLinecap="round"
      />

      {/* Front boot */}
      <Path
        d={`M ${x + 35 + legSwing}
              ${baseY - 1}
            Q ${x + 43 + legSwing}
              ${baseY - 7}
              ${x + 54 + legSwing}
              ${baseY}
            L ${x + 54 + legSwing}
              ${baseY + 4}
            L ${x + 35 + legSwing}
              ${baseY + 4}
            Z`}
        fill="#17191D"
      />

      <Path
        d={`M ${x + 39 + legSwing}
              ${baseY}
            L ${x + 51 + legSwing}
              ${baseY}`}
        stroke="#E0B328"
        strokeWidth="2"
      />

      {/* Athletic football shorts */}
      <Path
        d={`M ${x + 10} ${hipY - 7}
            L ${x + 34} ${hipY - 7}
            L ${x + 32} ${hipY + 12}
            L ${x + 23} ${hipY + 10}
            L ${x + 19} ${hipY + 12}
            L ${x + 9} ${hipY + 11}
            Z`}
        fill={shortsColour}
      />

      <Path
        d={`M ${x + 22} ${hipY - 5}
            L ${x + 22} ${hipY + 9}`}
        stroke="rgba(255,255,255,0.55)"
        strokeWidth="2"
      />

      {/* Athletic jersey */}
      <Path
        d={`M ${x + 10} ${shoulderY + 2}
            Q ${x + 20} ${shoulderY - 7}
              ${x + 31} ${shoulderY + 1}
            L ${x + 35} ${hipY - 5}
            Q ${x + 23} ${hipY}
              ${x + 9} ${hipY - 5}
            Z`}
        fill={jerseyColour}
      />

      {/* Jersey centre stripe */}
      <Path
        d={`M ${x + 22} ${shoulderY}
            L ${x + 22} ${hipY - 5}`}
        stroke="#087A55"
        strokeWidth="4"
        opacity={isNight ? 0.45 : 0.9}
      />

      {/* Number seven */}
      <Path
        d={`M ${x + 17} ${shoulderY + 11}
            L ${x + 28} ${shoulderY + 11}
            L ${x + 20} ${shoulderY + 28}`}
        stroke="#FFFFFF"
        strokeWidth="3"
        strokeLinecap="round"
        strokeLinejoin="round"
        fill="none"
      />

      {/* Strong back arm */}
      <Path
        d={`M ${x + 11} ${shoulderY + 7}
            L ${x + 2 - armSwing * 0.45}
              ${shoulderY + 20}
            L ${x + 8 - armSwing}
              ${hipY + 5}`}
        stroke="#C9835D"
        strokeWidth="7"
        strokeLinecap="round"
        strokeLinejoin="round"
        fill="none"
      />

      {/* Strong front arm */}
      <Path
        d={`M ${x + 31} ${shoulderY + 7}
            L ${x + 41 + armSwing * 0.5}
              ${shoulderY + 20}
            L ${x + 35 + armSwing}
              ${hipY + 5}`}
        stroke="#C9835D"
        strokeWidth="7"
        strokeLinecap="round"
        strokeLinejoin="round"
        fill="none"
      />

      {/* Ears */}
      <Circle
        cx={x + 11}
        cy={headY + 7}
        r="3.5"
        fill="#C9835D"
      />

      <Circle
        cx={x + 33}
        cy={headY + 7}
        r="3.5"
        fill="#C9835D"
      />

      {/* Adult athletic face */}
      <Path
        d={`M ${x + 11} ${headY + 4}
            Q ${x + 12} ${headY - 8}
              ${x + 23} ${headY - 9}
            Q ${x + 34} ${headY - 7}
              ${x + 33} ${headY + 6}
            Q ${x + 32} ${headY + 17}
              ${x + 22} ${headY + 19}
            Q ${x + 12} ${headY + 16}
              ${x + 11} ${headY + 4}
            Z`}
        fill="#C9835D"
      />

      {/* Styled dark hair */}
      <Path
        d={`M ${x + 11} ${headY + 2}
            Q ${x + 12} ${headY - 10}
              ${x + 21} ${headY - 11}
            L ${x + 25} ${headY - 16}
            L ${x + 27} ${headY - 10}
            Q ${x + 35} ${headY - 7}
              ${x + 33} ${headY + 3}
            Q ${x + 26} ${headY - 2}
              ${x + 11} ${headY + 2}
            Z`}
        fill="#211A17"
      />

      {/* Brows */}
      <Path
        d={`M ${x + 14} ${headY + 5}
            Q ${x + 17} ${headY + 2}
              ${x + 20} ${headY + 5}`}
        stroke="#33231C"
        strokeWidth="2"
        strokeLinecap="round"
        fill="none"
      />

      <Path
        d={`M ${x + 24} ${headY + 5}
            Q ${x + 27} ${headY + 2}
              ${x + 30} ${headY + 5}`}
        stroke="#33231C"
        strokeWidth="2"
        strokeLinecap="round"
        fill="none"
      />

      {/* Eyes */}
      <Circle
        cx={x + 17}
        cy={headY + 7}
        r="1.2"
        fill="#1F262A"
      />

      <Circle
        cx={x + 27}
        cy={headY + 7}
        r="1.2"
        fill="#1F262A"
      />

      {/* Nose */}
      <Path
        d={`M ${x + 22} ${headY + 7}
            L ${x + 21} ${headY + 12}
            L ${x + 24} ${headY + 12}`}
        stroke="#A9684C"
        strokeWidth="1.4"
        strokeLinecap="round"
        strokeLinejoin="round"
        fill="none"
      />

      {/* Confident smile */}
      <Path
        d={`M ${x + 17} ${headY + 15}
            Q ${x + 22} ${headY + 18}
              ${x + 28} ${headY + 14}`}
        stroke="#7E443A"
        strokeWidth="1.6"
        strokeLinecap="round"
        fill="none"
      />
      {isKicking && (
        <G>
          {/* Ronaldo kick extension */}
          <Path
            d={`M ${x + 26} ${hipY}
                L ${x + 43} ${baseY - 24}
                L ${x + 72} ${baseY - 23}`}
            stroke="#C9835D"
            strokeWidth="10"
            strokeLinecap="round"
            strokeLinejoin="round"
            fill="none"
          />

          <Path
            d={`M ${x + 60} ${baseY - 23}
                L ${x + 74} ${baseY - 23}`}
            stroke="#FFFFFF"
            strokeWidth="11"
            strokeLinecap="round"
          />

          <Path
            d={`M ${x + 70} ${baseY - 23}
                L ${x + 88} ${baseY - 23}`}
            stroke="#17191D"
            strokeWidth="9"
            strokeLinecap="round"
          />
        </G>
      )}

    </G>
  );
}

function RobertoCarlosRunner({
  x,
  groundY,
  runnerY,
  legSwing,
  armSwing,
  isNight,
  isKicking = false,
}: SpecialRunnerProps) {
  const baseY =
    groundY - 4 + runnerY;

  const hipY = baseY - 30;
  const shoulderY = baseY - 56;
  const headY = baseY - 74;

  const jerseyColour = isNight
    ? '#8A7628'
    : '#F2C230';

  const shortsColour = isNight
    ? '#182B5F'
    : '#2354A3';

  return (
    <G>
      <Ellipse
        cx={x + 20}
        cy={groundY + 3}
        rx="29"
        ry="7"
        fill="rgba(0,0,0,0.23)"
        opacity={
          runnerY < -8 ? 0.08 : 0.33
        }
      />

      {/* Powerful back leg */}
      <Path
        d={`M ${x + 17} ${hipY}
            L ${x + 9 - legSwing * 0.4}
              ${baseY - 16}
            L ${x + 1 - legSwing}
              ${baseY - 3}`}
        stroke="#A96849"
        strokeWidth="10"
        strokeLinecap="round"
        strokeLinejoin="round"
        fill="none"
      />

      <Path
        d={`M ${x + 1 - legSwing}
              ${baseY - 14}
            L ${x + 1 - legSwing}
              ${baseY - 3}`}
        stroke="#FFFFFF"
        strokeWidth="10"
        strokeLinecap="round"
      />

      <Path
        d={`M ${x - 7 - legSwing}
              ${baseY}
            L ${x + 13 - legSwing}
              ${baseY}`}
        stroke="#15181C"
        strokeWidth="8"
        strokeLinecap="round"
      />

      {isKicking ? (
        <G>
          {/* Roberto Carlos power-kick leg */}
          <Path
            d={`M ${x + 27} ${hipY}
                L ${x + 43}
                  ${baseY - 25}
                L ${x + 76}
                  ${baseY - 25}`}
            stroke="#A96849"
            strokeWidth="11"
            strokeLinecap="round"
            strokeLinejoin="round"
            fill="none"
          />

          <Path
            d={`M ${x + 62}
                  ${baseY - 25}
                L ${x + 77}
                  ${baseY - 25}`}
            stroke="#FFFFFF"
            strokeWidth="11"
            strokeLinecap="round"
          />

          <Path
            d={`M ${x + 73}
                  ${baseY - 25}
                L ${x + 95}
                  ${baseY - 25}`}
            stroke="#15181C"
            strokeWidth="10"
            strokeLinecap="round"
          />

          {/* Power flash */}
          <Path
            d={`M ${x + 96}
                  ${baseY - 33}
                L ${x + 111}
                  ${baseY - 25}
                L ${x + 96}
                  ${baseY - 17}
                L ${x + 101}
                  ${baseY - 25}
                Z`}
            fill="#FFD166"
          />
        </G>
      ) : (
        <G>
          {/* Normal front running leg */}
          <Path
            d={`M ${x + 27} ${hipY}
                L ${x + 32 + legSwing * 0.35}
                  ${baseY - 16}
                L ${x + 43 + legSwing}
                  ${baseY - 3}`}
            stroke="#A96849"
            strokeWidth="10"
            strokeLinecap="round"
            strokeLinejoin="round"
            fill="none"
          />

          <Path
            d={`M ${x + 41 + legSwing}
                  ${baseY - 14}
                L ${x + 43 + legSwing}
                  ${baseY - 3}`}
            stroke="#FFFFFF"
            strokeWidth="10"
            strokeLinecap="round"
          />

          <Path
            d={`M ${x + 36 + legSwing}
                  ${baseY}
                L ${x + 57 + legSwing}
                  ${baseY}`}
            stroke="#15181C"
            strokeWidth="8"
            strokeLinecap="round"
          />
        </G>
      )}

      {/* Blue football shorts */}
      <Path
        d={`M ${x + 8} ${hipY - 7}
            L ${x + 36} ${hipY - 7}
            L ${x + 34} ${hipY + 12}
            L ${x + 24} ${hipY + 10}
            L ${x + 19} ${hipY + 12}
            L ${x + 8} ${hipY + 11}
            Z`}
        fill={shortsColour}
      />

      {/* Yellow number-six jersey */}
      <Path
        d={`M ${x + 8} ${shoulderY + 3}
            Q ${x + 21} ${shoulderY - 7}
              ${x + 34} ${shoulderY + 2}
            L ${x + 37} ${hipY - 5}
            Q ${x + 22} ${hipY}
              ${x + 7} ${hipY - 5}
            Z`}
        fill={jerseyColour}
      />

      {/* Green collar */}
      <Path
        d={`M ${x + 16} ${shoulderY}
            Q ${x + 22} ${shoulderY + 7}
              ${x + 28} ${shoulderY}`}
        stroke="#168249"
        strokeWidth="3"
        strokeLinecap="round"
        fill="none"
      />

      {/* Number six */}
      <Path
        d={`M ${x + 28} ${shoulderY + 11}
            Q ${x + 18} ${shoulderY + 12}
              ${x + 18} ${shoulderY + 22}
            Q ${x + 18} ${shoulderY + 31}
              ${x + 27} ${shoulderY + 28}
            Q ${x + 33} ${shoulderY + 25}
              ${x + 28} ${shoulderY + 19}
            Q ${x + 22} ${shoulderY + 16}
              ${x + 18} ${shoulderY + 22}`}
        stroke="#168249"
        strokeWidth="3"
        strokeLinecap="round"
        strokeLinejoin="round"
        fill="none"
      />

      {/* Strong arms */}
      <Path
        d={`M ${x + 9} ${shoulderY + 9}
            L ${x + 1 - armSwing * 0.45}
              ${shoulderY + 21}
            L ${x + 8 - armSwing}
              ${hipY + 5}`}
        stroke="#A96849"
        strokeWidth="8"
        strokeLinecap="round"
        strokeLinejoin="round"
        fill="none"
      />

      <Path
        d={`M ${x + 34} ${shoulderY + 9}
            L ${x + 44 + armSwing * 0.5}
              ${shoulderY + 21}
            L ${x + 37 + armSwing}
              ${hipY + 5}`}
        stroke="#A96849"
        strokeWidth="8"
        strokeLinecap="round"
        strokeLinejoin="round"
        fill="none"
      />

      {/* Face */}
      <Circle
        cx={x + 22}
        cy={headY + 8}
        r="13"
        fill="#A96849"
      />

      {/* Close-shaved hair */}
      <Path
        d={`M ${x + 10} ${headY + 5}
            Q ${x + 11} ${headY - 6}
              ${x + 22} ${headY - 7}
            Q ${x + 34} ${headY - 5}
              ${x + 34} ${headY + 5}
            Q ${x + 24} ${headY}
              ${x + 10} ${headY + 5}
            Z`}
        fill="#25201E"
      />

      {/* Eyebrows */}
      <Path
        d={`M ${x + 14} ${headY + 6}
            L ${x + 19} ${headY + 5}`}
        stroke="#31251F"
        strokeWidth="2"
        strokeLinecap="round"
      />

      <Path
        d={`M ${x + 25} ${headY + 5}
            L ${x + 30} ${headY + 6}`}
        stroke="#31251F"
        strokeWidth="2"
        strokeLinecap="round"
      />

      {/* Eyes */}
      <Circle
        cx={x + 17}
        cy={headY + 8}
        r="1.2"
        fill="#1E2327"
      />

      <Circle
        cx={x + 27}
        cy={headY + 8}
        r="1.2"
        fill="#1E2327"
      />

      {/* Nose */}
      <Path
        d={`M ${x + 22} ${headY + 9}
            L ${x + 21} ${headY + 13}
            L ${x + 24} ${headY + 13}`}
        stroke="#865039"
        strokeWidth="1.4"
        strokeLinecap="round"
        strokeLinejoin="round"
        fill="none"
      />

      {/* Smile */}
      <Path
        d={`M ${x + 17} ${headY + 16}
            Q ${x + 22} ${headY + 19}
              ${x + 28} ${headY + 15}`}
        stroke="#6E3D31"
        strokeWidth="1.6"
        strokeLinecap="round"
        fill="none"
      />
    </G>
  );
}

function NeymarRunner({
  x,
  groundY,
  runnerY,
  legSwing,
  armSwing,
  isNight,
}: SpecialRunnerProps) {
  const baseY =
    groundY - 4 + runnerY;

  const hipY = baseY - 31;
  const shoulderY = baseY - 58;
  const headY = baseY - 76;

  const jerseyColour = isNight
    ? '#8B7420'
    : '#F2C230';

  const shortsColour = isNight
    ? '#172E63'
    : '#2354A3';

  return (
    <G>
      <Ellipse
        cx={x + 20}
        cy={groundY + 3}
        rx="27"
        ry="7"
        fill="rgba(0,0,0,0.22)"
        opacity={
          runnerY < -8 ? 0.08 : 0.32
        }
      />

      {/* Back leg */}
      <Path
        d={`M ${x + 18} ${hipY}
            L ${x + 10 - legSwing * 0.4}
              ${baseY - 17}
            L ${x + 2 - legSwing}
              ${baseY - 3}`}
        stroke="#BC7B55"
        strokeWidth="8"
        strokeLinecap="round"
        strokeLinejoin="round"
        fill="none"
      />

      <Path
        d={`M ${x + 2 - legSwing}
              ${baseY - 14}
            L ${x + 2 - legSwing}
              ${baseY - 3}`}
        stroke="#FFFFFF"
        strokeWidth="9"
        strokeLinecap="round"
      />

      <Path
        d={`M ${x - 5 - legSwing}
              ${baseY}
            L ${x + 13 - legSwing}
              ${baseY}`}
        stroke="#17191D"
        strokeWidth="7"
        strokeLinecap="round"
      />

      {/* Front leg */}
      <Path
        d={`M ${x + 26} ${hipY}
            L ${x + 31 + legSwing * 0.35}
              ${baseY - 17}
            L ${x + 42 + legSwing}
              ${baseY - 4}`}
        stroke="#BC7B55"
        strokeWidth="8"
        strokeLinecap="round"
        strokeLinejoin="round"
        fill="none"
      />

      <Path
        d={`M ${x + 40 + legSwing}
              ${baseY - 14}
            L ${x + 42 + legSwing}
              ${baseY - 4}`}
        stroke="#FFFFFF"
        strokeWidth="9"
        strokeLinecap="round"
      />

      <Path
        d={`M ${x + 36 + legSwing}
              ${baseY - 1}
            L ${x + 55 + legSwing}
              ${baseY - 1}`}
        stroke="#17191D"
        strokeWidth="7"
        strokeLinecap="round"
      />

      {/* Shorts */}
      <Path
        d={`M ${x + 10} ${hipY - 7}
            L ${x + 34} ${hipY - 7}
            L ${x + 32} ${hipY + 12}
            L ${x + 23} ${hipY + 10}
            L ${x + 19} ${hipY + 12}
            L ${x + 9} ${hipY + 11}
            Z`}
        fill={shortsColour}
      />

      {/* Yellow No. 10 jersey */}
      <Path
        d={`M ${x + 10} ${shoulderY + 2}
            Q ${x + 20} ${shoulderY - 7}
              ${x + 31} ${shoulderY + 1}
            L ${x + 35} ${hipY - 5}
            Q ${x + 23} ${hipY}
              ${x + 9} ${hipY - 5}
            Z`}
        fill={jerseyColour}
      />

      <Path
        d={`M ${x + 17} ${shoulderY + 10}
            L ${x + 17} ${shoulderY + 28}`}
        stroke="#17824A"
        strokeWidth="3"
        strokeLinecap="round"
      />

      <Ellipse
        cx={x + 27}
        cy={shoulderY + 19}
        rx="5"
        ry="9"
        fill="none"
        stroke="#17824A"
        strokeWidth="3"
      />

      {/* Arms */}
      <Path
        d={`M ${x + 11} ${shoulderY + 7}
            L ${x + 2 - armSwing * 0.45}
              ${shoulderY + 20}
            L ${x + 8 - armSwing}
              ${hipY + 5}`}
        stroke="#BC7B55"
        strokeWidth="7"
        strokeLinecap="round"
        strokeLinejoin="round"
        fill="none"
      />

      <Path
        d={`M ${x + 31} ${shoulderY + 7}
            L ${x + 41 + armSwing * 0.5}
              ${shoulderY + 20}
            L ${x + 35 + armSwing}
              ${hipY + 5}`}
        stroke="#BC7B55"
        strokeWidth="7"
        strokeLinecap="round"
        strokeLinejoin="round"
        fill="none"
      />

      {/* Face */}
      <Circle
        cx={x + 22}
        cy={headY + 7}
        r="13"
        fill="#BC7B55"
      />

      {/* Curly hair */}
      <Circle
        cx={x + 12}
        cy={headY}
        r="6"
        fill="#211B19"
      />

      <Circle
        cx={x + 17}
        cy={headY - 6}
        r="6"
        fill="#211B19"
      />

      <Circle
        cx={x + 24}
        cy={headY - 7}
        r="6"
        fill="#211B19"
      />

      <Circle
        cx={x + 31}
        cy={headY - 3}
        r="6"
        fill="#211B19"
      />

      <Circle
        cx={x + 34}
        cy={headY + 3}
        r="5"
        fill="#211B19"
      />

      <Circle
        cx={x + 17}
        cy={headY + 7}
        r="1.2"
        fill="#1E2327"
      />

      <Circle
        cx={x + 27}
        cy={headY + 7}
        r="1.2"
        fill="#1E2327"
      />

      <Path
        d={`M ${x + 17} ${headY + 15}
            Q ${x + 22} ${headY + 18}
              ${x + 28} ${headY + 14}`}
        stroke="#7D4334"
        strokeWidth="1.6"
        strokeLinecap="round"
        fill="none"
      />
    </G>
  );
}

function NinjaRunner({
  x,
  groundY,
  runnerY,
  legSwing,
  armSwing,
  isNight,
}: SpecialRunnerProps) {
  const baseY = groundY - 4 + runnerY;
  const hipY = baseY - 31;
  const shoulderY = baseY - 57;
  const headY = baseY - 74;

  const suitColour = isNight
    ? '#070A12'
    : '#17202A';

  return (
    <G>
      <Ellipse
        cx={x + 19}
        cy={groundY + 3}
        rx="26"
        ry="7"
        fill="rgba(0,0,0,0.25)"
        opacity={runnerY < -8 ? 0.08 : 0.32}
      />

      <Path
        d={`M ${x + 17} ${hipY}
            L ${x + 9 - legSwing * 0.4}
              ${baseY - 16}
            L ${x + 1 - legSwing}
              ${baseY}`}
        stroke={suitColour}
        strokeWidth="10"
        strokeLinecap="round"
        strokeLinejoin="round"
        fill="none"
      />

      <Path
        d={`M ${x + 25} ${hipY}
            L ${x + 30 + legSwing * 0.35}
              ${baseY - 16}
            L ${x + 41 + legSwing}
              ${baseY - 3}`}
        stroke={suitColour}
        strokeWidth="10"
        strokeLinecap="round"
        strokeLinejoin="round"
        fill="none"
      />

      <Path
        d={`M ${x - 5 - legSwing} ${baseY + 1}
            L ${x + 12 - legSwing} ${baseY + 1}`}
        stroke="#08090B"
        strokeWidth="7"
        strokeLinecap="round"
      />

      <Path
        d={`M ${x + 35 + legSwing} ${baseY - 2}
            L ${x + 54 + legSwing} ${baseY - 2}`}
        stroke="#08090B"
        strokeWidth="7"
        strokeLinecap="round"
      />

      <Path
        d={`M ${x + 9} ${shoulderY + 2}
            Q ${x + 20} ${shoulderY - 7}
              ${x + 31} ${shoulderY + 2}
            L ${x + 34} ${hipY}
            Q ${x + 22} ${hipY + 4}
              ${x + 9} ${hipY}
            Z`}
        fill={suitColour}
      />

      <Path
        d={`M ${x + 10} ${shoulderY + 9}
            L ${x + 3 - armSwing * 0.5}
              ${shoulderY + 20}
            L ${x + 9 - armSwing}
              ${hipY + 5}`}
        stroke={suitColour}
        strokeWidth="8"
        strokeLinecap="round"
        strokeLinejoin="round"
        fill="none"
      />

      <Path
        d={`M ${x + 31} ${shoulderY + 9}
            L ${x + 40 + armSwing * 0.5}
              ${shoulderY + 20}
            L ${x + 34 + armSwing}
              ${hipY + 5}`}
        stroke={suitColour}
        strokeWidth="8"
        strokeLinecap="round"
        strokeLinejoin="round"
        fill="none"
      />

      <Circle
        cx={x + 21}
        cy={headY + 7}
        r="13"
        fill="#C88A67"
      />

      {/* Ninja hood */}
      <Path
        d={`M ${x + 8} ${headY + 8}
            Q ${x + 8} ${headY - 8}
              ${x + 21} ${headY - 9}
            Q ${x + 35} ${headY - 8}
              ${x + 34} ${headY + 9}
            L ${x + 30} ${headY + 18}
            L ${x + 12} ${headY + 18}
            Z`}
        fill={suitColour}
      />

      {/* Eye opening */}
      <Path
        d={`M ${x + 11} ${headY + 4}
            Q ${x + 21} ${headY}
              ${x + 31} ${headY + 4}
            L ${x + 30} ${headY + 10}
            Q ${x + 21} ${headY + 7}
              ${x + 12} ${headY + 10}
            Z`}
        fill="#C88A67"
      />

      <Circle
        cx={x + 17}
        cy={headY + 6}
        r="1.4"
        fill="#111318"
      />

      <Circle
        cx={x + 26}
        cy={headY + 6}
        r="1.4"
        fill="#111318"
      />

      {/* Red headband */}
      <Path
        d={`M ${x + 8} ${headY}
            Q ${x + 21} ${headY - 4}
              ${x + 34} ${headY}
            L ${x + 34} ${headY + 4}
            Q ${x + 21} ${headY}
              ${x + 8} ${headY + 4}
            Z`}
        fill="#D43D35"
      />

      <Path
        d={`M ${x + 32} ${headY + 1}
            Q ${x + 46} ${headY - 4}
              ${x + 51} ${headY + 4}`}
        stroke="#D43D35"
        strokeWidth="4"
        strokeLinecap="round"
        fill="none"
      />

      <Path
        d={`M ${x + 32} ${headY + 3}
            Q ${x + 45} ${headY + 8}
              ${x + 49} ${headY + 14}`}
        stroke="#B62E29"
        strokeWidth="3"
        strokeLinecap="round"
        fill="none"
      />

      {/* Belt */}
      <Rect
        x={x + 9}
        y={hipY - 4}
        width="25"
        height="5"
        rx="2"
        fill="#A72824"
      />

      <Circle
        cx={x + 22}
        cy={hipY - 1.5}
        r="2.3"
        fill="#E8B84A"
      />
    </G>
  );
}

function LavaKingRunner({
  x,
  groundY,
  runnerY,
  legSwing,
  armSwing,
}: SpecialRunnerProps) {
  const baseY = groundY - 4 + runnerY;
  const hipY = baseY - 31;
  const shoulderY = baseY - 57;
  const headY = baseY - 74;

  return (
    <G>
      <Ellipse
        cx={x + 20}
        cy={groundY + 3}
        rx="29"
        ry="8"
        fill="rgba(255,74,0,0.25)"
        opacity={runnerY < -8 ? 0.08 : 0.52}
      />

      {/* Molten legs */}
      <Path
        d={`M ${x + 17} ${hipY}
            L ${x + 9 - legSwing * 0.4}
              ${baseY - 16}
            L ${x + 1 - legSwing}
              ${baseY}`}
        stroke="#A92B15"
        strokeWidth="11"
        strokeLinecap="round"
        strokeLinejoin="round"
        fill="none"
      />

      <Path
        d={`M ${x + 26} ${hipY}
            L ${x + 30 + legSwing * 0.35}
              ${baseY - 16}
            L ${x + 42 + legSwing}
              ${baseY - 3}`}
        stroke="#A92B15"
        strokeWidth="11"
        strokeLinecap="round"
        strokeLinejoin="round"
        fill="none"
      />

      {/* Flaming boots */}
      <Path
        d={`M ${x - 5 - legSwing} ${baseY + 1}
            L ${x + 13 - legSwing} ${baseY + 1}`}
        stroke="#FF9E00"
        strokeWidth="8"
        strokeLinecap="round"
      />

      <Path
        d={`M ${x + 35 + legSwing} ${baseY - 2}
            L ${x + 55 + legSwing} ${baseY - 2}`}
        stroke="#FF9E00"
        strokeWidth="8"
        strokeLinecap="round"
      />

      {/* Lava armour */}
      <Path
        d={`M ${x + 8} ${shoulderY + 4}
            L ${x + 15} ${shoulderY - 5}
            L ${x + 29} ${shoulderY - 5}
            L ${x + 36} ${shoulderY + 4}
            L ${x + 33} ${hipY}
            Q ${x + 22} ${hipY + 5}
              ${x + 9} ${hipY}
            Z`}
        fill="#9C2718"
        stroke="#FF7518"
        strokeWidth="2"
      />

      {/* Molten armour cracks */}
      <Path
        d={`M ${x + 19} ${shoulderY}
            L ${x + 24} ${shoulderY + 11}
            L ${x + 19} ${shoulderY + 20}
            L ${x + 25} ${hipY - 3}`}
        stroke="#FFC247"
        strokeWidth="3"
        strokeLinecap="round"
        fill="none"
      />

      <Path
        d={`M ${x + 9} ${shoulderY + 9}
            L ${x + 2 - armSwing * 0.5}
              ${shoulderY + 20}
            L ${x + 8 - armSwing}
              ${hipY + 5}`}
        stroke="#C63C1E"
        strokeWidth="9"
        strokeLinecap="round"
        strokeLinejoin="round"
        fill="none"
      />

      <Path
        d={`M ${x + 34} ${shoulderY + 9}
            L ${x + 42 + armSwing * 0.5}
              ${shoulderY + 20}
            L ${x + 36 + armSwing}
              ${hipY + 5}`}
        stroke="#C63C1E"
        strokeWidth="9"
        strokeLinecap="round"
        strokeLinejoin="round"
        fill="none"
      />

      {/* Head */}
      <Circle
        cx={x + 22}
        cy={headY + 8}
        r="12"
        fill="#C95228"
      />

      {/* Flame crown */}
      <Path
        d={`M ${x + 10} ${headY + 2}
            L ${x + 13} ${headY - 12}
            L ${x + 19} ${headY - 5}
            L ${x + 23} ${headY - 17}
            L ${x + 28} ${headY - 5}
            L ${x + 35} ${headY - 12}
            L ${x + 33} ${headY + 3}
            Z`}
        fill="#FF7B00"
        stroke="#FFC247"
        strokeWidth="2"
      />

      <Circle
        cx={x + 17}
        cy={headY + 7}
        r="2"
        fill="#FFF0A6"
      />

      <Circle
        cx={x + 27}
        cy={headY + 7}
        r="2"
        fill="#FFF0A6"
      />

      <Path
        d={`M ${x + 16} ${headY + 15}
            Q ${x + 22} ${headY + 19}
              ${x + 29} ${headY + 14}`}
        stroke="#5C140D"
        strokeWidth="2"
        strokeLinecap="round"
        fill="none"
      />

      {/* Fire sparks */}
      <Circle
        cx={x + 2}
        cy={shoulderY - 5}
        r="2.5"
        fill="#FFD166"
      />

      <Circle
        cx={x + 42}
        cy={headY - 5}
        r="2"
        fill="#FF9E00"
      />

      <Circle
        cx={x + 39}
        cy={shoulderY + 2}
        r="1.7"
        fill="#FFE29A"
      />
    </G>
  );
}

type RunnerProps = {
  x: number;
  groundY: number;
  runnerY: number;
  legSwing: number;
  armSwing: number;
  skin: SkinId;
  isKicking: boolean;
  isNight: boolean;
};

function Runner({
  x,
  groundY,
  runnerY,
  legSwing,
  armSwing,
  skin,
  isKicking,
  isNight,
}: RunnerProps) {

  if (skin === 'ronaldo') {
    return (
      <RonaldoRunner
        x={x}
        groundY={groundY}
        runnerY={runnerY}
        legSwing={legSwing}
        armSwing={armSwing}
        isNight={isNight}
        isKicking={isKicking}
      />
    );
  }

  if (skin === 'robertoCarlos') {
    return (
      <RobertoCarlosRunner
        x={x}
        groundY={groundY}
        runnerY={runnerY}
        legSwing={legSwing}
        armSwing={armSwing}
        isNight={isNight}
        isKicking={isKicking}
      />
    );
  }

  if (skin === 'neymar') {
    return (
      <NeymarRunner
        x={x}
        groundY={groundY}
        runnerY={runnerY}
        legSwing={legSwing}
        armSwing={armSwing}
        isNight={isNight}
      />
    );
  }

  if (skin === 'ninja') {
    return (
      <NinjaRunner
        x={x}
        groundY={groundY}
        runnerY={runnerY}
        legSwing={legSwing}
        armSwing={armSwing}
        isNight={isNight}
      />
    );
  }

  if (skin === 'lavaKing') {
    return (
      <LavaKingRunner
        x={x}
        groundY={groundY}
        runnerY={runnerY}
        legSwing={legSwing}
        armSwing={armSwing}
        isNight={isNight}
      />
    );
  }

  const baseY = groundY - 4 + runnerY;
  const hipY = baseY - 31;
  const shoulderY = baseY - 55;
  const headY = baseY - 73;

  const caneHandX = x + 6 - armSwing * 0.6;
  const caneHandY = shoulderY + 20;
  const caneBottomX = caneHandX + 8;

  return (
    <G>
      <Ellipse
        cx={x + 18}
        cy={groundY + 3}
        rx="26"
        ry="7"
        fill="rgba(0,0,0,0.2)"
        opacity={runnerY < -8 ? 0.08 : 0.32}
      />

      {/* Walking cane behind Grandpa */}
      <Path
        d={`M ${caneHandX + 1} ${caneHandY - 2}
            Q ${caneHandX - 5} ${caneHandY - 8}
              ${caneHandX - 1} ${caneHandY - 12}`}
        stroke="#6B4423"
        strokeWidth="4"
        strokeLinecap="round"
        fill="none"
      />

      <Path
        d={`M ${caneHandX} ${caneHandY - 1}
            L ${caneBottomX} ${baseY + 1}`}
        stroke="#6B4423"
        strokeWidth="4"
        strokeLinecap="round"
        fill="none"
      />

      {/* Back leg */}
      <Path
        d={`M ${x + 17} ${hipY}
            L ${x + 9 - legSwing * 0.4}
              ${baseY - 17}
            L ${x + 2 - legSwing}
              ${baseY - 3}`}
        stroke="#D8A077"
        strokeWidth="7"
        strokeLinecap="round"
        strokeLinejoin="round"
        fill="none"
      />

      {/* Back sock */}
      <Path
        d={`M ${x + 2 - legSwing}
              ${baseY - 10}
            L ${x + 2 - legSwing}
              ${baseY - 2}`}
        stroke="#E8F1F2"
        strokeWidth="8"
        strokeLinecap="round"
      />

      <Path
        d={`M ${x - 1 - legSwing}
              ${baseY - 7}
            L ${x + 5 - legSwing}
              ${baseY - 7}`}
        stroke="#6E9FA5"
        strokeWidth="2"
        strokeLinecap="round"
      />

      {/* Back shoe */}
      <Path
        d={`M ${x - 5 - legSwing}
              ${baseY}
            Q ${x + 2 - legSwing}
              ${baseY - 5}
              ${x + 11 - legSwing}
              ${baseY}
            L ${x + 11 - legSwing}
              ${baseY + 3}
            L ${x - 5 - legSwing}
              ${baseY + 3}
            Z`}
        fill={isNight ? '#8C79A8' : '#4B3429'}
      />

      {/* Front leg */}
      <Path
        d={`M ${x + 25} ${hipY}
            L ${x + 29 + legSwing * 0.35}
              ${baseY - 17}
            L ${x + 38 + legSwing}
              ${baseY - 4}`}
        stroke="#D8A077"
        strokeWidth="7"
        strokeLinecap="round"
        strokeLinejoin="round"
        fill="none"
      />

      {/* Front sock */}
      <Path
        d={`M ${x + 38 + legSwing}
              ${baseY - 11}
            L ${x + 38 + legSwing}
              ${baseY - 3}`}
        stroke="#E8F1F2"
        strokeWidth="8"
        strokeLinecap="round"
      />

      <Path
        d={`M ${x + 35 + legSwing}
              ${baseY - 8}
            L ${x + 41 + legSwing}
              ${baseY - 8}`}
        stroke="#6E9FA5"
        strokeWidth="2"
        strokeLinecap="round"
      />

      {/* Front shoe */}
      <Path
        d={`M ${x + 33 + legSwing}
              ${baseY - 1}
            Q ${x + 40 + legSwing}
              ${baseY - 6}
              ${x + 50 + legSwing}
              ${baseY}
            L ${x + 50 + legSwing}
              ${baseY + 3}
            L ${x + 33 + legSwing}
              ${baseY + 3}
            Z`}
        fill={isNight ? '#8C79A8' : '#4B3429'}
      />

      {/* High-waisted shorts */}
      <Rect
        x={x + 10}
        y={hipY - 6}
        width="22"
        height="18"
        rx="6"
        fill={isNight ? '#5267A3' : '#5A6673'}
      />

      <Path
        d={`M ${x + 20} ${hipY - 5}
            L ${x + 20} ${hipY + 10}`}
        stroke={isNight ? '#D8E2FF' : '#3D4750'}
        strokeWidth="2"
      />

      {isNight && (
        <G>
          {/* Long pyjama trouser legs */}
          <Path
            d={`M ${x + 16} ${hipY + 4}
                L ${x + 9 - legSwing * 0.4}
                  ${baseY - 17}
                L ${x + 2 - legSwing}
                  ${baseY - 5}`}
            stroke="#5267A3"
            strokeWidth="11"
            strokeLinecap="round"
            strokeLinejoin="round"
            fill="none"
          />

          <Path
            d={`M ${x + 25} ${hipY + 4}
                L ${x + 29 + legSwing * 0.35}
                  ${baseY - 17}
                L ${x + 38 + legSwing}
                  ${baseY - 6}`}
            stroke="#5267A3"
            strokeWidth="11"
            strokeLinecap="round"
            strokeLinejoin="round"
            fill="none"
          />

          {/* Light pyjama stripes */}
          <Path
            d={`M ${x + 8 - legSwing * 0.4}
                  ${baseY - 18}
                L ${x + 2 - legSwing}
                  ${baseY - 7}`}
            stroke="#B9C8F2"
            strokeWidth="2"
            strokeLinecap="round"
          />

          <Path
            d={`M ${x + 29 + legSwing * 0.35}
                  ${baseY - 18}
                L ${x + 37 + legSwing}
                  ${baseY - 7}`}
            stroke="#B9C8F2"
            strokeWidth="2"
            strokeLinecap="round"
          />
        </G>
      )}

      {/* Cardigan body with slightly bent posture */}
      <Path
        d={`M ${x + 11} ${shoulderY + 2}
            Q ${x + 17} ${shoulderY - 7}
              ${x + 28} ${shoulderY}
            Q ${x + 34} ${shoulderY + 13}
              ${x + 31} ${hipY + 1}
            Q ${x + 20} ${hipY + 5}
              ${x + 9} ${hipY}
            Q ${x + 7} ${shoulderY + 15}
              ${x + 11} ${shoulderY + 2}
            Z`}
        fill={isNight ? '#6679B8' : '#547C75'}
      />

      {/* White shirt under cardigan */}
      <Path
        d={`M ${x + 19} ${shoulderY}
            L ${x + 24} ${shoulderY}
            L ${x + 25} ${hipY - 2}
            L ${x + 19} ${hipY - 2}
            Z`}
        fill={isNight ? '#DCE5FF' : '#F2EEE4'}
      />

      {/* Cardigan edges */}
      <Path
        d={`M ${x + 18} ${shoulderY + 2}
            L ${x + 18} ${hipY - 1}`}
        stroke={isNight ? '#DCE5FF' : '#355A54'}
        strokeWidth="2"
      />

      <Path
        d={`M ${x + 26} ${shoulderY + 2}
            L ${x + 26} ${hipY - 1}`}
        stroke={isNight ? '#DCE5FF' : '#355A54'}
        strokeWidth="2"
      />

      {/* Cardigan buttons */}
      <Circle
        cx={x + 22}
        cy={shoulderY + 14}
        r="1.5"
        fill={isNight ? '#F4F7FF' : '#E3C38B'}
      />

      <Circle
        cx={x + 22}
        cy={shoulderY + 22}
        r="1.5"
        fill={isNight ? '#F4F7FF' : '#E3C38B'}
      />

      {isNight && (
        <G>
          {/* Pyjama shirt decorations */}
          <Rect
            x={x + 11}
            y={shoulderY + 12}
            width="7"
            height="8"
            rx="2"
            fill="#5267A3"
            stroke="#DCE5FF"
            strokeWidth="1"
          />

          <Circle
            cx={x + 14}
            cy={shoulderY + 7}
            r="1.5"
            fill="#FFF2A8"
          />

          <Circle
            cx={x + 29}
            cy={shoulderY + 12}
            r="1.3"
            fill="#FFF2A8"
          />

          <Circle
            cx={x + 13}
            cy={shoulderY + 25}
            r="1.2"
            fill="#FFF2A8"
          />
        </G>
      )}

      {/* Cane arm */}
      <Path
        d={`M ${x + 12} ${shoulderY + 7}
            L ${x + 4 - armSwing * 0.4}
              ${shoulderY + 18}
            L ${caneHandX}
              ${caneHandY}`}
        stroke="#D8A077"
        strokeWidth="6"
        strokeLinecap="round"
        strokeLinejoin="round"
        fill="none"
      />

      {/* Free arm */}
      <Path
        d={`M ${x + 29} ${shoulderY + 7}
            L ${x + 38 + armSwing * 0.5}
              ${shoulderY + 19}
            L ${x + 33 + armSwing}
              ${hipY + 6}`}
        stroke="#D8A077"
        strokeWidth="6"
        strokeLinecap="round"
        strokeLinejoin="round"
        fill="none"
      />

      {/* Ears */}
      <Circle
        cx={x + 10}
        cy={headY + 7}
        r="4"
        fill="#D8A077"
      />

      <Circle
        cx={x + 31}
        cy={headY + 7}
        r="4"
        fill="#D8A077"
      />

      {/* Head */}
      <Circle
        cx={x + 21}
        cy={headY + 5}
        r="12"
        fill="#D8A077"
      />

      {/* Grey hair around bald crown */}
      <Circle
        cx={x + 11}
        cy={headY + 1}
        r="5"
        fill="#D5D7D8"
      />

      <Circle
        cx={x + 13}
        cy={headY - 3}
        r="4"
        fill="#D5D7D8"
      />

      <Circle
        cx={x + 30}
        cy={headY + 1}
        r="5"
        fill="#D5D7D8"
      />

      <Circle
        cx={x + 28}
        cy={headY - 3}
        r="4"
        fill="#D5D7D8"
      />

      <Path
        d={`M ${x + 14} ${headY - 4}
            Q ${x + 21} ${headY - 8}
              ${x + 28} ${headY - 4}`}
        stroke="#ECEDED"
        strokeWidth="2"
        strokeLinecap="round"
        fill="none"
        opacity="0.55"
      />

      {isNight && (
        <G>
          {/* Grandpa's nightcap */}
          <Path
            d={`M ${x + 9} ${headY - 1}
                Q ${x + 20} ${headY - 14}
                  ${x + 34} ${headY - 6}
                Q ${x + 29} ${headY - 1}
                  ${x + 28} ${headY + 1}
                Q ${x + 19} ${headY - 4}
                  ${x + 9} ${headY - 1}
                Z`}
            fill="#6679B8"
          />

          <Path
            d={`M ${x + 9} ${headY}
                Q ${x + 20} ${headY - 5}
                  ${x + 29} ${headY + 1}`}
            stroke="#DCE5FF"
            strokeWidth="3"
            strokeLinecap="round"
            fill="none"
          />

          <Circle
            cx={x + 34}
            cy={headY - 6}
            r="4"
            fill="#DCE5FF"
          />
        </G>
      )}

      {/* Bushy grey eyebrows */}
      <Path
        d={`M ${x + 12} ${headY + 2}
            Q ${x + 16} ${headY - 1}
              ${x + 19} ${headY + 2}`}
        stroke="#8B8F91"
        strokeWidth="2.5"
        strokeLinecap="round"
        fill="none"
      />

      <Path
        d={`M ${x + 22} ${headY + 2}
            Q ${x + 26} ${headY - 1}
              ${x + 29} ${headY + 2}`}
        stroke="#8B8F91"
        strokeWidth="2.5"
        strokeLinecap="round"
        fill="none"
      />

      {/* Round glasses */}
      <Circle
        cx={x + 16}
        cy={headY + 5}
        r="4.5"
        fill="rgba(190,230,240,0.18)"
        stroke="#36454F"
        strokeWidth="1.5"
      />

      <Circle
        cx={x + 26}
        cy={headY + 5}
        r="4.5"
        fill="rgba(190,230,240,0.18)"
        stroke="#36454F"
        strokeWidth="1.5"
      />

      <Path
        d={`M ${x + 20.5} ${headY + 5}
            L ${x + 21.5} ${headY + 5}`}
        stroke="#36454F"
        strokeWidth="1.5"
      />

      <Path
        d={`M ${x + 11.5} ${headY + 4}
            L ${x + 9} ${headY + 2}`}
        stroke="#36454F"
        strokeWidth="1.5"
      />

      <Path
        d={`M ${x + 30.5} ${headY + 4}
            L ${x + 33} ${headY + 2}`}
        stroke="#36454F"
        strokeWidth="1.5"
      />

      {/* Eyes */}
      <Circle
        cx={x + 16}
        cy={headY + 5}
        r="1"
        fill="#25313A"
      />

      <Circle
        cx={x + 26}
        cy={headY + 5}
        r="1"
        fill="#25313A"
      />

      {/* Nose */}
      <Circle
        cx={x + 22}
        cy={headY + 9}
        r="2.2"
        fill="#C98E69"
      />

      {/* Big Grandpa moustache */}
      <Path
        d={`M ${x + 13} ${headY + 12}
            Q ${x + 17} ${headY + 8}
              ${x + 21} ${headY + 12}
            Q ${x + 25} ${headY + 8}
              ${x + 30} ${headY + 12}
            Q ${x + 26} ${headY + 16}
              ${x + 21} ${headY + 13}
            Q ${x + 17} ${headY + 16}
              ${x + 13} ${headY + 12}
            Z`}
        fill="#D5D7D8"
      />

      {/* Smile */}
      <Path
        d={`M ${x + 18} ${headY + 15}
            Q ${x + 22} ${headY + 18}
              ${x + 26} ${headY + 15}`}
        stroke="#8A5344"
        strokeWidth="1.4"
        strokeLinecap="round"
        fill="none"
      />
      {skin === 'explorer' && (
        <G>
          {/* Explorer hiking cap */}
          <Path
            d={`M ${x + 9} ${headY - 1}
                Q ${x + 20} ${headY - 11}
                  ${x + 32} ${headY - 2}
                L ${x + 28} ${headY + 1}
                Q ${x + 19} ${headY - 4}
                  ${x + 9} ${headY - 1}
                Z`}
            fill="#D85A3B"
          />

          <Path
            d={`M ${x + 25} ${headY}
                L ${x + 38} ${headY + 2}`}
            stroke="#B5442D"
            strokeWidth="4"
            strokeLinecap="round"
          />

          {/* Explorer badge */}
          <Circle
            cx={x + 30}
            cy={shoulderY + 15}
            r="4"
            fill="#FFD166"
          />

          <Path
            d={`M ${x + 28} ${shoulderY + 15}
                L ${x + 30} ${shoulderY + 12}
                L ${x + 32} ${shoulderY + 15}
                L ${x + 30} ${shoulderY + 18}
                Z`}
            fill="#244E43"
          />
        </G>
      )}

      {skin === 'champion' && (
        <G>
          {/* Champion crown */}
          <Path
            d={`M ${x + 9} ${headY - 2}
                L ${x + 12} ${headY - 14}
                L ${x + 18} ${headY - 7}
                L ${x + 22} ${headY - 16}
                L ${x + 27} ${headY - 7}
                L ${x + 33} ${headY - 14}
                L ${x + 31} ${headY - 1}
                Z`}
            fill="#FFD166"
            stroke="#D99A17"
            strokeWidth="1.5"
          />

          <Circle
            cx={x + 22}
            cy={headY - 9}
            r="2"
            fill="#E74C3C"
          />

          {/* Champion medal */}
          <Path
            d={`M ${x + 17} ${shoulderY + 8}
                L ${x + 20} ${shoulderY + 17}
                L ${x + 23} ${shoulderY + 8}`}
            stroke="#D94B4B"
            strokeWidth="3"
            fill="none"
          />

          <Circle
            cx={x + 20}
            cy={shoulderY + 20}
            r="5"
            fill="#FFD166"
            stroke="#D99A17"
            strokeWidth="1.5"
          />

          <Circle
            cx={x + 4}
            cy={headY - 5}
            r="2"
            fill="#FFF3B0"
          />

          <Circle
            cx={x + 38}
            cy={headY + 7}
            r="2.4"
            fill="#FFF3B0"
          />
        </G>
      )}

    </G>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colours.skyTop,
  },
  hud: {
    position: 'absolute',
    top: 24,
    left: 28,
    right: 28,
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
  },
  smallLabel: {
    color: colours.ink,
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 2.1,
    opacity: 0.72,
  },
  score: {
    color: colours.ink,
    fontSize: 36,
    fontWeight: '900',
    letterSpacing: 1,
    lineHeight: 40,
  },
  nightHudText: {
    color: colours.white,
    textShadowColor: 'rgba(0,0,0,0.55)',
    textShadowOffset: {
      width: 0,
      height: 2,
    },
    textShadowRadius: 4,
  },
  bestBox: {
    minWidth: 88,
    borderRadius: 18,
    paddingVertical: 9,
    paddingHorizontal: 16,
    backgroundColor: 'rgba(255,255,255,0.66)',
    alignItems: 'center',
  },
  bestLabel: {
    color: colours.ink,
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 1.7,
    opacity: 0.62,
  },
  bestScore: {
    color: colours.ink,
    fontSize: 20,
    fontWeight: '900',
  },
  overlay: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    backgroundColor: 'rgba(8,24,40,0.68)',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
  },
  card: {
    width: '100%',
    maxWidth: 510,
    borderRadius: 30,
    backgroundColor: 'rgba(255,255,255,0.95)',
    paddingHorizontal: 34,
    paddingVertical: 30,
    alignItems: 'center',
    shadowColor: '#000000',
    shadowOffset: {
      width: 0,
      height: 14,
    },
    shadowOpacity: 0.22,
    shadowRadius: 24,
    elevation: 12,
  },
  kicker: {
    color: colours.nearMountain,
    fontSize: 10,
    fontWeight: '900',
    letterSpacing: 2.2,
    marginBottom: 8,
  },
  title: {
    color: colours.ink,
    fontSize: 38,
    fontWeight: '900',
    letterSpacing: -1.4,
    textAlign: 'center',
  },
  subtitle: {
    color: colours.ink,
    maxWidth: 390,
    marginTop: 8,
    fontSize: 16,
    lineHeight: 23,
    textAlign: 'center',
    opacity: 0.72,
  },
  finalScore: {
    color: colours.shirt,
    marginTop: 16,
    fontSize: 25,
    fontWeight: '900',
    letterSpacing: 1.5,
  },
  tapButton: {
    marginTop: 22,
    borderRadius: 999,
    backgroundColor: colours.button,
    paddingVertical: 13,
    paddingHorizontal: 28,
  },
  tapText: {
    color: colours.ink,
    fontSize: 14,
    fontWeight: '900',
    letterSpacing: 1.2,
  },
  instructions: {
    color: colours.ink,
    marginTop: 13,
    fontSize: 12,
    fontWeight: '700',
    opacity: 0.52,
  },
  hudRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  coinBox: {
    minWidth: 94,
    borderRadius: 18,
    paddingVertical: 9,
    paddingHorizontal: 14,
    backgroundColor: 'rgba(255,255,255,0.66)',
    alignItems: 'center',
  },
  nightHudPanel: {
    backgroundColor: 'rgba(255,255,255,0.82)',
  },
  coinLabel: {
    color: colours.ink,
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 1.5,
    opacity: 0.62,
  },
  coinAmount: {
    color: '#D39400',
    fontSize: 19,
    fontWeight: '900',
  },
  shopButton: {
    position: 'absolute',
    right: 28,
    bottom: 24,
    minWidth: 112,
    borderRadius: 999,
    backgroundColor: colours.button,
    paddingVertical: 11,
    paddingHorizontal: 19,
    alignItems: 'center',
    shadowColor: '#000000',
    shadowOffset: {
      width: 0,
      height: 5,
    },
    shadowOpacity: 0.25,
    shadowRadius: 9,
    elevation: 7,
  },
  shopButtonText: {
    color: colours.ink,
    fontSize: 14,
    fontWeight: '900',
    letterSpacing: 1.3,
  },
  shopButtonCoins: {
    color: '#8F6200',
    marginTop: 2,
    fontSize: 11,
    fontWeight: '900',
  },
  shopOverlay: {
    flex: 1,
    backgroundColor: 'rgba(5,15,28,0.86)',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 20,
  },
  shopCard: {
    width: '100%',
    maxWidth: 780,
    maxHeight: '92%',
    borderRadius: 28,
    backgroundColor: '#F7FAFC',
    overflow: 'hidden',
    shadowColor: '#000000',
    shadowOffset: {
      width: 0,
      height: 15,
    },
    shadowOpacity: 0.3,
    shadowRadius: 25,
    elevation: 14,
  },
  shopScrollContent: {
    padding: 20,
  },
  shopHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 18,
  },
  shopTitle: {
    color: colours.ink,
    fontSize: 27,
    fontWeight: '900',
    letterSpacing: -0.8,
  },
  shopSubtitle: {
    color: colours.ink,
    marginTop: 3,
    fontSize: 13,
    opacity: 0.62,
  },
  shopCoinBalance: {
    borderRadius: 999,
    backgroundColor: '#FFF0B5',
    paddingVertical: 10,
    paddingHorizontal: 15,
  },
  shopCoinText: {
    color: '#9A6900',
    fontSize: 13,
    fontWeight: '900',
  },
  skinGrid: {
    flexDirection: 'row',
    gap: 12,
    paddingRight: 18,
  },
  skinCard: {
    width: 190,
    minHeight: 245,
    borderWidth: 2,
    borderColor: '#DCE5EA',
    borderRadius: 20,
    backgroundColor: colours.white,
    padding: 15,
  },
  skinCardSelected: {
    borderColor: colours.button,
    backgroundColor: '#FFF9E8',
  },
  skinCardDisabled: {
    opacity: 0.48,
  },
  skinPreview: {
    height: 54,
    borderRadius: 14,
    backgroundColor: '#DDEBE7',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 11,
  },
  explorerPreview: {
    backgroundColor: '#F7D4C8',
  },
  championPreview: {
    backgroundColor: '#FFF0B5',
  },
  skinEmoji: {
    fontSize: 30,
  },
  skinName: {
    color: colours.ink,
    fontSize: 17,
    fontWeight: '900',
  },
  skinDescription: {
    color: colours.ink,
    minHeight: 40,
    marginTop: 5,
    fontSize: 12,
    lineHeight: 17,
    opacity: 0.63,
  },
  skinPerk: {
    color: colours.nearMountain,
    minHeight: 37,
    marginTop: 8,
    fontSize: 12,
    lineHeight: 17,
    fontWeight: '800',
  },
  skinPurchaseButton: {
    marginTop: 10,
    borderRadius: 999,
    backgroundColor: colours.button,
    paddingVertical: 9,
    alignItems: 'center',
  },
  skinEquippedButton: {
    backgroundColor: colours.nearMountain,
  },
  skinPurchaseDisabled: {
    backgroundColor: '#A9B2B8',
  },
  skinPurchaseText: {
    color: colours.white,
    fontSize: 11,
    fontWeight: '900',
    letterSpacing: 0.8,
  },
  closeShopButton: {
    alignSelf: 'center',
    marginTop: 18,
    borderRadius: 999,
    backgroundColor: colours.ink,
    paddingVertical: 11,
    paddingHorizontal: 34,
  },
  closeShopText: {
    color: colours.white,
    fontSize: 12,
    fontWeight: '900',
    letterSpacing: 1.2,
  },

  redCardOverlay: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    zIndex: 150,
    backgroundColor: 'rgba(4,12,24,0.74)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  redCardPanel: {
    minWidth: 285,
    borderRadius: 28,
    backgroundColor: 'rgba(255,255,255,0.97)',
    paddingVertical: 24,
    paddingHorizontal: 34,
    alignItems: 'center',
    shadowColor: '#000000',
    shadowOffset: {
      width: 0,
      height: 14,
    },
    shadowOpacity: 0.35,
    shadowRadius: 22,
    elevation: 18,
  },
  redCardGraphic: {
    width: 62,
    height: 92,
    marginBottom: 14,
    borderWidth: 4,
    borderColor: '#B40E1C',
    borderRadius: 7,
    backgroundColor: '#E21D2E',
    transform: [
      { rotate: '-8deg' },
    ],
  },
  redCardTitle: {
    color: '#D31829',
    fontSize: 35,
    fontWeight: '900',
    letterSpacing: 2,
  },
  redCardSubtitle: {
    color: colours.ink,
    marginTop: 4,
    fontSize: 18,
    fontWeight: '900',
    letterSpacing: 1,
  },
  redCardReason: {
    color: colours.ink,
    marginTop: 5,
    fontSize: 13,
    fontWeight: '700',
    opacity: 0.58,
  },

});
