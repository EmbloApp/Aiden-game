import React, {
  useCallback,
  useEffect,
  useRef,
  useState,
} from 'react';
import {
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
  | 'wave';

type Fireball = {
  id: number;
  x: number;
  size: number;
  bobPhase: number;
};

type ChallengeState = {
  phase: ChallengePhase;
  spawnTimer: number;
  elapsed: number;
  waveCount: number;
  fireballs: Fireball[];
};

type LavaFireballChallengeProps = {
  enabled: boolean;
  gameStatus: GameStatus;
  gameSpeed: number;
  runnerY: number;
  width: number;
  groundY: number;
  onChallengeActiveChange: (
    active: boolean,
  ) => void;
  onHit: () => void;
};

const RUNNER_LEFT = 82;
const RUNNER_RIGHT = 128;

/*
 * runnerY is negative while jumping.
 * The Lava King must be at least this
 * high when a fireball crosses him.
 */
const SAFE_JUMP_HEIGHT = -36;

function randomSpawnDelay() {
  return 7 + Math.random() * 8;
}

function createState(): ChallengeState {
  return {
    phase: 'idle',
    spawnTimer: randomSpawnDelay(),
    elapsed: 0,
    waveCount: 0,
    fireballs: [],
  };
}

export default function LavaFireballChallenge({
  enabled,
  gameStatus,
  gameSpeed,
  runnerY,
  width,
  groundY,
  onChallengeActiveChange,
  onHit,
}: LavaFireballChallengeProps) {
  const challengeRef =
    useRef<ChallengeState>(
      createState(),
    );

  const enabledRef = useRef(enabled);

  const gameStatusRef =
    useRef(gameStatus);

  const gameSpeedRef =
    useRef(gameSpeed);

  const runnerYRef =
    useRef(runnerY);

  const widthRef =
    useRef(width);

  const activeChangeRef =
    useRef(onChallengeActiveChange);

  const onHitRef =
    useRef(onHit);

  const animationFrameRef =
    useRef<number | null>(null);

  const previousFrameRef =
    useRef<number | null>(null);

  const collisionTriggeredRef =
    useRef(false);

  const [, forceRender] =
    useState(0);

  enabledRef.current = enabled;
  gameStatusRef.current = gameStatus;
  gameSpeedRef.current = gameSpeed;
  runnerYRef.current = runnerY;
  widthRef.current = width;

  activeChangeRef.current =
    onChallengeActiveChange;

  onHitRef.current = onHit;

  const resetChallenge =
    useCallback(() => {
      activeChangeRef.current(false);

      collisionTriggeredRef.current =
        false;

      challengeRef.current =
        createState();

      forceRender(
        (value) => value + 1,
      );
    }, []);

  const beginFireballWave =
    useCallback(() => {
      const count =
        Math.random() < 0.5
          ? 2
          : 3;

      const spacing =
        220 + Math.random() * 35;

      const firstX =
        widthRef.current + 70;

      challengeRef.current = {
        phase: 'wave',
        spawnTimer: 0,
        elapsed: 0,
        waveCount: count,
        fireballs: Array.from(
          { length: count },
          (_, index) => ({
            id: index,
            x:
              firstX +
              index * spacing,
            size:
              16 +
              Math.random() * 4,
            bobPhase:
              Math.random() *
              Math.PI *
              2,
          }),
        ),
      };

      collisionTriggeredRef.current =
        false;

      /*
       * App.tsx clears rocks and lava
       * while the fireball wave runs.
       */
      activeChangeRef.current(true);

      forceRender(
        (value) => value + 1,
      );
    }, []);

  useEffect(() => {
    const updateChallenge = (
      timestamp: number,
    ) => {
      const previousTimestamp =
        previousFrameRef.current ??
        timestamp;

      const deltaTime = Math.min(
        (
          timestamp -
          previousTimestamp
        ) / 1000,
        0.035,
      );

      previousFrameRef.current =
        timestamp;

      const canRun =
        enabledRef.current &&
        gameStatusRef.current ===
          'running';

      const challenge =
        challengeRef.current;

      if (!canRun) {
        if (
          challenge.phase !== 'idle'
        ) {
          activeChangeRef.current(
            false,
          );

          challengeRef.current =
            createState();

          collisionTriggeredRef.current =
            false;

          forceRender(
            (value) => value + 1,
          );
        }

        animationFrameRef.current =
          requestAnimationFrame(
            updateChallenge,
          );

        return;
      }

      if (
        challenge.phase === 'idle'
      ) {
        challenge.spawnTimer -=
          deltaTime;

        if (
          challenge.spawnTimer <= 0
        ) {
          beginFireballWave();
        }
      } else {
        challenge.elapsed +=
          deltaTime;

        const obstacleSpeed =
          gameSpeedRef.current + 115;

        for (
          const fireball of
          challenge.fireballs
        ) {
          fireball.x -=
            obstacleSpeed *
            deltaTime;
        }

        const runnerIsHighEnough =
          runnerYRef.current <=
          SAFE_JUMP_HEIGHT;

        if (
          !collisionTriggeredRef.current
        ) {
          for (
            const fireball of
            challenge.fireballs
          ) {
            const fireballLeft =
              fireball.x -
              fireball.size;

            const fireballRight =
              fireball.x +
              fireball.size;

            const overlapsRunner =
              fireballRight >=
                RUNNER_LEFT &&
              fireballLeft <=
                RUNNER_RIGHT;

            if (
              overlapsRunner &&
              !runnerIsHighEnough
            ) {
              collisionTriggeredRef.current =
                true;

              activeChangeRef.current(
                false,
              );

              onHitRef.current();
              break;
            }
          }
        }

        const everyFireballPassed =
          challenge.fireballs.every(
            (fireball) =>
              fireball.x <
              -fireball.size - 50,
          );

        if (everyFireballPassed) {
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
    };
  }, [
    beginFireballWave,
    resetChallenge,
  ]);

  const challenge =
    challengeRef.current;

  if (
    !enabled ||
    gameStatus !== 'running' ||
    challenge.phase !== 'wave'
  ) {
    return null;
  }

  return (
    <View
      pointerEvents="none"
      style={styles.challengeLayer}
    >
      <Svg
        width={width}
        height={groundY + 100}
        viewBox={`0 0 ${width} ${
          groundY + 100
        }`}
        style={styles.artwork}
      >
        {challenge.fireballs.map(
          (fireball) => {
            const bounce =
              Math.sin(
                challenge.elapsed * 8 +
                  fireball.bobPhase,
              ) * 3;

            const y =
              groundY -
              fireball.size -
              3 +
              bounce;

            return (
              <IncomingFireball
                key={fireball.id}
                x={fireball.x}
                y={y}
                size={fireball.size}
              />
            );
          },
        )}
      </Svg>

      <View style={styles.banner}>
        <Text style={styles.title}>
          FIREBALL WAVE
        </Text>

        <Text style={styles.subtitle}>
          JUMP OVER ALL{' '}
          {challenge.waveCount}!
        </Text>
      </View>
    </View>
  );
}

function IncomingFireball({
  x,
  y,
  size,
}: {
  x: number;
  y: number;
  size: number;
}) {
  return (
    <G>
      {/* Flame trail follows behind it */}
      <Path
        d={`M ${x + size * 0.15} ${y}
            Q ${x + size * 1.6}
              ${y - size * 0.75}
              ${x + size * 3}
              ${y}
            Q ${x + size * 1.7}
              ${y + size * 0.85}
              ${x + size * 0.15}
              ${y}
            Z`}
        fill="#FF4C0A"
        opacity="0.85"
      />

      <Path
        d={`M ${x + size * 0.3} ${y}
            Q ${x + size * 1.25}
              ${y - size * 0.42}
              ${x + size * 2.2}
              ${y}
            Q ${x + size * 1.3}
              ${y + size * 0.5}
              ${x + size * 0.3}
              ${y}
            Z`}
        fill="#FFB000"
      />

      <Ellipse
        cx={x}
        cy={y + size + 5}
        rx={size + 5}
        ry="4"
        fill="rgba(0,0,0,0.24)"
      />

      <Circle
        cx={x}
        cy={y}
        r={size}
        fill="#E93410"
        stroke="#8F160A"
        strokeWidth="2"
      />

      <Circle
        cx={x - 3}
        cy={y - 4}
        r={size * 0.68}
        fill="#FF8A00"
      />

      <Circle
        cx={x - 5}
        cy={y - 6}
        r={size * 0.35}
        fill="#FFF09A"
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
      zIndex: 52,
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
        'rgba(75,12,3,0.93)',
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
      fontWeight: '900',
    },
  });
