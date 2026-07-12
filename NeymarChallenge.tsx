import React, {
  useCallback,
  useEffect,
  useRef,
  useState,
} from 'react';
import {
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import Svg, {
  Circle,
  Ellipse,
  G,
  Path,
} from 'react-native-svg';

type GameStatus =
  | 'ready'
  | 'running'
  | 'gameOver';

type ChallengePhase =
  | 'idle'
  | 'approaching'
  | 'kicked'
  | 'missed';

type ChallengeState = {
  phase: ChallengePhase;
  rivalX: number;
  rivalOffsetY: number;
  rivalVelocityX: number;
  rivalVelocityY: number;
  rivalRotation: number;
  spawnTimer: number;
  resultTimer: number;
};

type NeymarChallengeProps = {
  enabled: boolean;
  gameStatus: GameStatus;
  gameSpeed: number;
  width: number;
  groundY: number;
  onChallengeActiveChange: (
    active: boolean,
  ) => void;
  onKickStateChange: (
    kicking: boolean,
  ) => void;
};

const RONALDO_X = 84;

const KICK_MIN_X =
  RONALDO_X + 42;

const KICK_MAX_X =
  RONALDO_X + 126;

function randomSpawnDelay() {
  return 10 + Math.random() * 7;
}

function createChallengeState(
  width: number,
): ChallengeState {
  return {
    phase: 'idle',
    rivalX: width + 70,
    rivalOffsetY: 0,
    rivalVelocityX: 0,
    rivalVelocityY: 0,
    rivalRotation: 0,
    spawnTimer: randomSpawnDelay(),
    resultTimer: 0,
  };
}

export default function NeymarChallenge({
  enabled,
  gameStatus,
  gameSpeed,
  width,
  groundY,
  onChallengeActiveChange,
  onKickStateChange,
}: NeymarChallengeProps) {
  const challengeRef =
    useRef<ChallengeState>(
      createChallengeState(width),
    );

  const enabledRef = useRef(enabled);

  const gameStatusRef =
    useRef(gameStatus);

  const gameSpeedRef =
    useRef(gameSpeed);

  const widthRef = useRef(width);

  const activeChangeRef =
    useRef(onChallengeActiveChange);

  const kickChangeRef =
    useRef(onKickStateChange);

  const animationFrameRef =
    useRef<number | null>(null);

  const lastFrameRef =
    useRef<number | null>(null);

  const wasRunningRef =
    useRef(false);

  const [, forceRender] =
    useState(0);

  enabledRef.current = enabled;
  gameStatusRef.current = gameStatus;
  gameSpeedRef.current = gameSpeed;
  widthRef.current = width;

  activeChangeRef.current =
    onChallengeActiveChange;

  kickChangeRef.current =
    onKickStateChange;

  const resetChallenge =
    useCallback(() => {
      activeChangeRef.current(false);
      kickChangeRef.current(false);

      challengeRef.current =
        createChallengeState(
          widthRef.current,
        );

      forceRender(
        (value) => value + 1,
      );
    }, []);

  const registerMiss =
    useCallback(() => {
      const challenge =
        challengeRef.current;

      if (
        challenge.phase !==
        'approaching'
      ) {
        return;
      }

      challenge.phase = 'missed';
      challenge.resultTimer = 1.25;

      kickChangeRef.current(false);

      forceRender(
        (value) => value + 1,
      );
    }, []);

  const handleKick =
    useCallback(() => {
      const challenge =
        challengeRef.current;

      if (
        challenge.phase !==
        'approaching'
      ) {
        return;
      }

      const kickIsReady =
        challenge.rivalX >=
          KICK_MIN_X &&
        challenge.rivalX <=
          KICK_MAX_X;

      if (!kickIsReady) {
        registerMiss();
        return;
      }

      challenge.phase = 'kicked';

      challenge.rivalVelocityX =
        690;

      challenge.rivalVelocityY =
        -340;

      challenge.rivalRotation = 0;
      challenge.resultTimer = 1.3;

      kickChangeRef.current(true);

      setTimeout(() => {
        kickChangeRef.current(false);
      }, 420);

      forceRender(
        (value) => value + 1,
      );
    }, [registerMiss]);

  useEffect(() => {
    const updateChallenge = (
      timestamp: number,
    ) => {
      const previousTimestamp =
        lastFrameRef.current ??
        timestamp;

      const deltaTime = Math.min(
        (
          timestamp -
          previousTimestamp
        ) / 1000,
        0.035,
      );

      lastFrameRef.current =
        timestamp;

      const canRun =
        enabledRef.current &&
        gameStatusRef.current ===
          'running';

      if (!canRun) {
        if (wasRunningRef.current) {
          activeChangeRef.current(
            false,
          );

          kickChangeRef.current(
            false,
          );

          challengeRef.current =
            createChallengeState(
              widthRef.current,
            );

          forceRender(
            (value) => value + 1,
          );
        }

        wasRunningRef.current =
          false;

        animationFrameRef.current =
          requestAnimationFrame(
            updateChallenge,
          );

        return;
      }

      wasRunningRef.current = true;

      const challenge =
        challengeRef.current;

      if (
        challenge.phase === 'idle'
      ) {
        challenge.spawnTimer -=
          deltaTime;

        if (
          challenge.spawnTimer <= 0
        ) {
          challenge.phase =
            'approaching';

          challenge.rivalX =
            widthRef.current + 65;

          challenge.rivalOffsetY = 0;
          challenge.rivalRotation = 0;
          challenge.rivalVelocityX = 0;
          challenge.rivalVelocityY = 0;

          activeChangeRef.current(
            true,
          );

          forceRender(
            (value) => value + 1,
          );
        }
      } else if (
        challenge.phase ===
        'approaching'
      ) {
        challenge.rivalX -=
          gameSpeedRef.current *
          1.04 *
          deltaTime;

        if (
          challenge.rivalX <
          RONALDO_X - 34
        ) {
          registerMiss();
        }
      } else if (
        challenge.phase === 'kicked'
      ) {
        challenge.rivalVelocityY +=
          720 * deltaTime;

        challenge.rivalX +=
          challenge.rivalVelocityX *
          deltaTime;

        challenge.rivalOffsetY +=
          challenge.rivalVelocityY *
          deltaTime;

        challenge.rivalRotation +=
          780 * deltaTime;

        challenge.resultTimer -=
          deltaTime;

        if (
          challenge.resultTimer <= 0 ||
          challenge.rivalX >
            widthRef.current + 130
        ) {
          resetChallenge();
        }
      } else if (
        challenge.phase === 'missed'
      ) {
        challenge.rivalX -=
          gameSpeedRef.current *
          deltaTime;

        challenge.resultTimer -=
          deltaTime;

        if (
          challenge.resultTimer <= 0
        ) {
          resetChallenge();
        }
      }

      forceRender(
        (value) => value + 1,
      );

      animationFrameRef.current =
        requestAnimationFrame(
          updateChallenge,
        );
    };

    animationFrameRef.current =
      requestAnimationFrame(
        updateChallenge,
      );

    return () => {
      if (
        animationFrameRef.current !==
        null
      ) {
        cancelAnimationFrame(
          animationFrameRef.current,
        );
      }

      activeChangeRef.current(false);
      kickChangeRef.current(false);
    };
  }, [
    registerMiss,
    resetChallenge,
  ]);

  const challenge =
    challengeRef.current;

  if (
    !enabled ||
    gameStatus !== 'running' ||
    challenge.phase === 'idle'
  ) {
    return null;
  }

  const kickReady =
    challenge.rivalX >=
      KICK_MIN_X &&
    challenge.rivalX <=
      KICK_MAX_X;

  const rivalBaseY =
    groundY -
    5 +
    challenge.rivalOffsetY;

  return (
    <View
      pointerEvents="box-none"
      style={styles.challengeLayer}
    >
      <Svg
        pointerEvents="none"
        width={width}
        height={groundY + 100}
        viewBox={`0 0 ${width} ${
          groundY + 100
        }`}
        style={styles.artwork}
      >
        <NeymarRival
          x={challenge.rivalX}
          baseY={rivalBaseY}
          rotation={
            challenge.rivalRotation
          }
        />
      </Svg>

      <View
        pointerEvents="none"
        style={styles.banner}
      >
        <Text style={styles.title}>
          RONALDO VS NEYMAR
        </Text>

        <Text style={styles.subtitle}>
          {challenge.phase ===
          'approaching'
            ? kickReady
              ? 'KICK NOW!'
              : 'Wait for the green button'
            : challenge.phase ===
                'kicked'
              ? 'NEYMAR LAUNCHED!'
              : 'KICK MISSED'}
        </Text>
      </View>

      {challenge.phase ===
        'approaching' && (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Kick Neymar"
          onPress={handleKick}
          style={[
            styles.kickButton,
            kickReady &&
              styles.kickButtonReady,
          ]}
        >
          <Text style={styles.kickIcon}>
            ⚽
          </Text>

          <Text style={styles.kickText}>
            {kickReady
              ? 'KICK NOW!'
              : 'KICK'}
          </Text>
        </Pressable>
      )}

      {challenge.phase ===
        'kicked' && (
        <View
          pointerEvents="none"
          style={styles.resultBox}
        >
          <Text style={styles.successText}>
            RONALDO WINS!
          </Text>
        </View>
      )}
    </View>
  );
}

function NeymarRival({
  x,
  baseY,
  rotation,
}: {
  x: number;
  baseY: number;
  rotation: number;
}) {
  const transform =
    `translate(${x} ${
      baseY - 48
    }) rotate(${rotation})`;

  return (
    <G transform={transform}>
      <Ellipse
        cx="0"
        cy="51"
        rx="27"
        ry="6"
        fill="rgba(0,0,0,0.22)"
      />

      {/* Legs */}
      <Path
        d="M -7 27 L -12 43 L -21 52"
        stroke="#BC7B55"
        strokeWidth="8"
        strokeLinecap="round"
        strokeLinejoin="round"
        fill="none"
      />

      <Path
        d="M 8 27 L 13 43 L 23 51"
        stroke="#BC7B55"
        strokeWidth="8"
        strokeLinecap="round"
        strokeLinejoin="round"
        fill="none"
      />

      {/* Football boots */}
      <Path
        d="M -27 52 L -11 52"
        stroke="#1A1C20"
        strokeWidth="7"
        strokeLinecap="round"
      />

      <Path
        d="M 17 51 L 35 51"
        stroke="#1A1C20"
        strokeWidth="7"
        strokeLinecap="round"
      />

      {/* Blue shorts */}
      <Path
        d="M -14 20 L 14 20 L 12 34 L 2 32 L -3 34 L -14 33 Z"
        fill="#1F52A2"
      />

      {/* Yellow shirt */}
      <Path
        d="M -14 -4 Q 0 -13 15 -3 L 17 23 Q 0 29 -17 22 Z"
        fill="#F4C430"
      />

      {/* Number ten */}
      <Path
        d="M -6 2 L -6 16"
        stroke="#17824A"
        strokeWidth="3"
        strokeLinecap="round"
      />

      <Ellipse
        cx="5"
        cy="9"
        rx="5"
        ry="8"
        fill="none"
        stroke="#17824A"
        strokeWidth="3"
      />

      {/* Arms */}
      <Path
        d="M -13 2 L -23 15 L -16 27"
        stroke="#BC7B55"
        strokeWidth="7"
        strokeLinecap="round"
        strokeLinejoin="round"
        fill="none"
      />

      <Path
        d="M 14 2 L 25 14 L 18 27"
        stroke="#BC7B55"
        strokeWidth="7"
        strokeLinecap="round"
        strokeLinejoin="round"
        fill="none"
      />

      {/* Face */}
      <Circle
        cx="1"
        cy="-15"
        r="13"
        fill="#BC7B55"
      />

      {/* Curly dark hair */}
      <Circle
        cx="-9"
        cy="-22"
        r="6"
        fill="#211B19"
      />

      <Circle
        cx="-3"
        cy="-27"
        r="6"
        fill="#211B19"
      />

      <Circle
        cx="4"
        cy="-28"
        r="6"
        fill="#211B19"
      />

      <Circle
        cx="11"
        cy="-24"
        r="6"
        fill="#211B19"
      />

      <Circle
        cx="14"
        cy="-18"
        r="5"
        fill="#211B19"
      />

      {/* Eyes */}
      <Circle
        cx="-4"
        cy="-15"
        r="1.3"
        fill="#1B1D20"
      />

      <Circle
        cx="6"
        cy="-15"
        r="1.3"
        fill="#1B1D20"
      />

      <Path
        d="M -4 -8 Q 1 -5 7 -9"
        stroke="#7D4334"
        strokeWidth="1.6"
        strokeLinecap="round"
        fill="none"
      />
    </G>
  );
}

const styles =
  StyleSheet.create({
    challengeLayer: {
      position: 'absolute',
      top: 0,
      right: 0,
      bottom: 0,
      left: 0,
      zIndex: 46,
    },
    artwork: {
      position: 'absolute',
      top: 0,
      left: 0,
    },
    banner: {
      position: 'absolute',
      top: 20,
      alignSelf: 'center',
      borderRadius: 999,
      backgroundColor:
        'rgba(9,31,66,0.91)',
      paddingVertical: 8,
      paddingHorizontal: 20,
      alignItems: 'center',
    },
    title: {
      color: '#FFFFFF',
      fontSize: 11,
      fontWeight: '900',
      letterSpacing: 1.6,
    },
    subtitle: {
      color: '#FFD166',
      marginTop: 2,
      fontSize: 12,
      fontWeight: '800',
    },
    kickButton: {
      position: 'absolute',
      right: 22,
      bottom: 22,
      minWidth: 150,
      borderWidth: 3,
      borderColor: '#FFFFFF',
      borderRadius: 999,
      backgroundColor: '#D63B32',
      paddingVertical: 14,
      paddingHorizontal: 20,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      gap: 8,
      shadowColor: '#000000',
      shadowOffset: {
        width: 0,
        height: 8,
      },
      shadowOpacity: 0.35,
      shadowRadius: 12,
      elevation: 12,
    },
    kickButtonReady: {
      backgroundColor: '#0FA45B',
      transform: [
        {
          scale: 1.08,
        },
      ],
    },
    kickIcon: {
      fontSize: 22,
    },
    kickText: {
      color: '#FFFFFF',
      fontSize: 15,
      fontWeight: '900',
      letterSpacing: 1,
    },
    resultBox: {
      position: 'absolute',
      top: '38%',
      alignSelf: 'center',
      borderRadius: 20,
      backgroundColor:
        'rgba(8,25,52,0.92)',
      paddingVertical: 14,
      paddingHorizontal: 28,
    },
    successText: {
      color: '#FFD166',
      fontSize: 24,
      fontWeight: '900',
      letterSpacing: 1.4,
    },
  });
