import React, {
  useCallback,
  useEffect,
  useRef,
  useState,
} from 'react';
import {
  Animated,
  Easing,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import Svg, {
  Circle,
  G,
  Path,
  Rect,
} from 'react-native-svg';

type GameStatus =
  | 'ready'
  | 'running'
  | 'gameOver';

type ChallengePhase =
  | 'idle'
  | 'approaching'
  | 'kicked'
  | 'miss';

type ChallengeState = {
  phase: ChallengePhase;
  enemyX: number;
  enemyOffsetY: number;
  enemyVelocityX: number;
  enemyVelocityY: number;
  enemyRotation: number;
  spawnTimer: number;
  resultTimer: number;
  kickAnimationTimer: number;
};

type NinjaChallengeProps = {
  enabled: boolean;
  gameStatus: GameStatus;
  gameSpeed: number;
  width: number;
  groundY: number;
  onChallengeActiveChange: (
    active: boolean,
  ) => void;
  onEnemyHit: () => void;
};

type NinjaDefeatOverlayProps = {
  visible: boolean;
  width: number;
  height: number;
};

const RUNNER_X = 84;

const KICK_MIN_X = RUNNER_X + 38;
const KICK_MAX_X = RUNNER_X + 122;

function randomSpawnDelay() {
  return 8 + Math.random() * 6;
}

function createChallengeState(
  width: number,
): ChallengeState {
  return {
    phase: 'idle',
    enemyX: width + 70,
    enemyOffsetY: 0,
    enemyVelocityX: 0,
    enemyVelocityY: 0,
    enemyRotation: 0,
    spawnTimer: randomSpawnDelay(),
    resultTimer: 0,
    kickAnimationTimer: 0,
  };
}

export default function NinjaChallenge({
  enabled,
  gameStatus,
  gameSpeed,
  width,
  groundY,
  onChallengeActiveChange,
  onEnemyHit,
}: NinjaChallengeProps) {
  const challengeRef = useRef<ChallengeState>(
    createChallengeState(width),
  );

  const enabledRef = useRef(enabled);
  const gameStatusRef = useRef(gameStatus);
  const gameSpeedRef = useRef(gameSpeed);
  const widthRef = useRef(width);

  const onChallengeActiveChangeRef =
    useRef(onChallengeActiveChange);

  const onEnemyHitRef = useRef(onEnemyHit);

  const animationFrameRef =
    useRef<number | null>(null);

  const lastFrameRef =
    useRef<number | null>(null);

  const wasRunningRef = useRef(false);

  const [, forceRender] = useState(0);

  enabledRef.current = enabled;
  gameStatusRef.current = gameStatus;
  gameSpeedRef.current = gameSpeed;
  widthRef.current = width;

  onChallengeActiveChangeRef.current =
    onChallengeActiveChange;

  onEnemyHitRef.current = onEnemyHit;

  const resetChallenge = useCallback(() => {
    onChallengeActiveChangeRef.current(false);

    challengeRef.current =
      createChallengeState(
        widthRef.current,
      );

    forceRender((value) => value + 1);
  }, []);

  const registerMiss = useCallback(() => {
    const challenge = challengeRef.current;

    if (
      challenge.phase === 'idle' ||
      challenge.phase === 'miss'
    ) {
      return;
    }

    challenge.phase = 'miss';
    challenge.resultTimer = 0.7;
    challenge.kickAnimationTimer = 0;

    forceRender((value) => value + 1);

    onEnemyHitRef.current();
  }, []);

  const handleKick = useCallback(() => {
    const challenge = challengeRef.current;

    if (
      challenge.phase !== 'approaching'
    ) {
      return;
    }

    const kickIsReady =
      challenge.enemyX >= KICK_MIN_X &&
      challenge.enemyX <= KICK_MAX_X;

    if (!kickIsReady) {
      registerMiss();
      return;
    }

    challenge.phase = 'kicked';

    challenge.enemyVelocityX = 650;
    challenge.enemyVelocityY = -330;
    challenge.enemyRotation = 0;

    challenge.resultTimer = 1.15;
    challenge.kickAnimationTimer = 0.4;

    forceRender((value) => value + 1);
  }, [registerMiss]);

  useEffect(() => {
    const updateChallenge = (
      timestamp: number,
    ) => {
      const previousTimestamp =
        lastFrameRef.current ?? timestamp;

      const deltaTime = Math.min(
        (timestamp - previousTimestamp) / 1000,
        0.035,
      );

      lastFrameRef.current = timestamp;

      const canRun =
        enabledRef.current &&
        gameStatusRef.current === 'running';

      if (!canRun) {
        if (wasRunningRef.current) {
          onChallengeActiveChangeRef.current(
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

        wasRunningRef.current = false;

        animationFrameRef.current =
          requestAnimationFrame(
            updateChallenge,
          );

        return;
      }

      wasRunningRef.current = true;

      const challenge = challengeRef.current;

      if (
        challenge.kickAnimationTimer > 0
      ) {
        challenge.kickAnimationTimer -=
          deltaTime;
      }

      if (challenge.phase === 'idle') {
        challenge.spawnTimer -= deltaTime;

        if (challenge.spawnTimer <= 0) {
          challenge.phase = 'approaching';

          challenge.enemyX =
            widthRef.current + 65;

          challenge.enemyOffsetY = 0;
          challenge.enemyRotation = 0;
          challenge.enemyVelocityX = 0;
          challenge.enemyVelocityY = 0;

          onChallengeActiveChangeRef.current(
            true,
          );

          forceRender(
            (value) => value + 1,
          );
        }
      } else if (
        challenge.phase === 'approaching'
      ) {
        challenge.enemyX -=
          gameSpeedRef.current *
          1.08 *
          deltaTime;

        if (
          challenge.enemyX <
          RUNNER_X - 28
        ) {
          registerMiss();
        }
      } else if (
        challenge.phase === 'kicked'
      ) {
        challenge.enemyVelocityY +=
          700 * deltaTime;

        challenge.enemyX +=
          challenge.enemyVelocityX *
          deltaTime;

        challenge.enemyOffsetY +=
          challenge.enemyVelocityY *
          deltaTime;

        challenge.enemyRotation +=
          850 * deltaTime;

        challenge.resultTimer -= deltaTime;

        if (
          challenge.resultTimer <= 0 ||
          challenge.enemyX >
            widthRef.current + 120
        ) {
          resetChallenge();
        }
      } else if (
        challenge.phase === 'miss'
      ) {
        challenge.resultTimer -= deltaTime;

        if (challenge.resultTimer <= 0) {
          resetChallenge();
        }
      }

      forceRender((value) => value + 1);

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
        animationFrameRef.current !== null
      ) {
        cancelAnimationFrame(
          animationFrameRef.current,
        );
      }

      onChallengeActiveChangeRef.current(
        false,
      );
    };
  }, [
    registerMiss,
    resetChallenge,
  ]);

  const challenge = challengeRef.current;

  if (
    !enabled ||
    gameStatus !== 'running' ||
    challenge.phase === 'idle'
  ) {
    return null;
  }

  const kickReady =
    challenge.enemyX >= KICK_MIN_X &&
    challenge.enemyX <= KICK_MAX_X;

  const enemyBaseY =
    groundY - 6 + challenge.enemyOffsetY;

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
        <EnemyNinja
          x={challenge.enemyX}
          baseY={enemyBaseY}
          rotation={
            challenge.enemyRotation
          }
        />

        {challenge.kickAnimationTimer >
          0 && (
          <PlayerKick
            x={RUNNER_X}
            groundY={groundY}
          />
        )}
      </Svg>

      <View
        pointerEvents="none"
        style={styles.challengeBanner}
      >
        <Text style={styles.challengeTitle}>
          NINJA AMBUSH
        </Text>

        <Text
          style={styles.challengeSubtitle}
        >
          {challenge.phase ===
          'approaching'
            ? kickReady
              ? 'KICK NOW!'
              : 'Wait for the green button'
            : challenge.phase === 'kicked'
              ? 'Enemy launched!'
              : 'AMBUSHED!'}
        </Text>
      </View>

      {challenge.phase ===
        'approaching' && (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Kick the enemy ninja"
          onPress={handleKick}
          style={[
            styles.kickButton,
            kickReady &&
              styles.kickButtonReady,
          ]}
        >
          <Text style={styles.kickIcon}>
            🥷
          </Text>

          <Text style={styles.kickText}>
            {kickReady
              ? 'KICK NOW!'
              : 'KICK'}
          </Text>
        </Pressable>
      )}

      {challenge.phase === 'kicked' && (
        <View
          pointerEvents="none"
          style={styles.successMessage}
        >
          <Text style={styles.successText}>
            ENEMY DEFEATED!
          </Text>
        </View>
      )}
    </View>
  );
}

function EnemyNinja({
  x,
  baseY,
  rotation,
}: {
  x: number;
  baseY: number;
  rotation: number;
}) {
  const transform =
    `translate(${x} ${baseY - 42}) ` +
    `rotate(${rotation})`;

  return (
    <G transform={transform}>
      <Circle
        cx="0"
        cy="42"
        r="25"
        fill="rgba(0,0,0,0.2)"
        transform="scale(1 0.25)"
      />

      <Path
        d="M -10 0 Q 0 -12 11 0 L 15 29 Q 1 35 -14 29 Z"
        fill="#151A20"
      />

      <Path
        d="M -11 7 Q 0 1 11 7 L 9 15 Q 0 11 -9 15 Z"
        fill="#C68866"
      />

      <Circle
        cx="-4"
        cy="10"
        r="1.4"
        fill="#111111"
      />

      <Circle
        cx="5"
        cy="10"
        r="1.4"
        fill="#111111"
      />

      <Path
        d="M -13 19 L 14 19"
        stroke="#D13A34"
        strokeWidth="5"
        strokeLinecap="round"
      />

      <Path
        d="M -12 27 L -21 41"
        stroke="#151A20"
        strokeWidth="8"
        strokeLinecap="round"
      />

      <Path
        d="M 12 27 L 22 40"
        stroke="#151A20"
        strokeWidth="8"
        strokeLinecap="round"
      />

      <Path
        d="M -8 28 L -13 48"
        stroke="#151A20"
        strokeWidth="9"
        strokeLinecap="round"
      />

      <Path
        d="M 8 28 L 14 48"
        stroke="#151A20"
        strokeWidth="9"
        strokeLinecap="round"
      />

      <Path
        d="M 12 19 Q 29 13 34 7"
        stroke="#D13A34"
        strokeWidth="4"
        strokeLinecap="round"
        fill="none"
      />
    </G>
  );
}

function PlayerKick({
  x,
  groundY,
}: {
  x: number;
  groundY: number;
}) {
  return (
    <G>
      <Path
        d={`M ${x + 24} ${groundY - 35}
            L ${x + 47} ${groundY - 24}
            L ${x + 80} ${groundY - 25}`}
        stroke="#161C22"
        strokeWidth="12"
        strokeLinecap="round"
        strokeLinejoin="round"
        fill="none"
      />

      <Path
        d={`M ${x + 71} ${groundY - 25}
            L ${x + 92} ${groundY - 25}`}
        stroke="#090B0E"
        strokeWidth="11"
        strokeLinecap="round"
      />

      <Path
        d={`M ${x + 90} ${groundY - 31}
            L ${x + 102} ${groundY - 25}
            L ${x + 90} ${groundY - 19}`}
        fill="#FFD166"
      />
    </G>
  );
}

export function NinjaDefeatOverlay({
  visible,
  width,
  height,
}: NinjaDefeatOverlayProps) {
  const swordProgress = useRef(
    new Animated.Value(0),
  ).current;

  const headProgress = useRef(
    new Animated.Value(0),
  ).current;

  useEffect(() => {
    if (!visible) {
      swordProgress.setValue(0);
      headProgress.setValue(0);
      return;
    }

    swordProgress.setValue(0);
    headProgress.setValue(0);

    Animated.parallel([
      Animated.timing(swordProgress, {
        toValue: 1,
        duration: 480,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }),
      Animated.sequence([
        Animated.delay(210),
        Animated.timing(headProgress, {
          toValue: 1,
          duration: 620,
          easing: Easing.out(Easing.cubic),
          useNativeDriver: true,
        }),
      ]),
    ]).start();
  }, [
    headProgress,
    swordProgress,
    visible,
  ]);

  if (!visible) {
    return null;
  }

  const swordTranslateX =
    swordProgress.interpolate({
      inputRange: [0, 1],
      outputRange: [
        -width * 0.9,
        width * 0.9,
      ],
    });

  const headTranslateY =
    headProgress.interpolate({
      inputRange: [0, 1],
      outputRange: [0, -95],
    });

  const headTranslateX =
    headProgress.interpolate({
      inputRange: [0, 1],
      outputRange: [0, 55],
    });

  const headRotate =
    headProgress.interpolate({
      inputRange: [0, 1],
      outputRange: ['0deg', '300deg'],
    });

  return (
    <View
      pointerEvents="none"
      style={styles.defeatOverlay}
    >
      <View
        style={[
          styles.defeatedNinja,
          {
            top: height * 0.42,
          },
        ]}
      >
        <Animated.View
          style={[
            styles.defeatedHead,
            {
              transform: [
                {
                  translateY:
                    headTranslateY,
                },
                {
                  translateX:
                    headTranslateX,
                },
                {
                  rotate: headRotate,
                },
              ],
            },
          ]}
        >
          <View style={styles.headEyeBand}>
            <View style={styles.headEye} />
            <View style={styles.headEye} />
          </View>
        </Animated.View>

        <View style={styles.defeatedBody}>
          <View style={styles.redNinjaBelt} />
        </View>
      </View>

      <Animated.View
        style={[
          styles.swordContainer,
          {
            top: height * 0.46,
            transform: [
              {
                translateX:
                  swordTranslateX,
              },
              {
                rotate: '-13deg',
              },
            ],
          },
        ]}
      >
        <View style={styles.swordBlade} />

        <View style={styles.swordGuard} />

        <View style={styles.swordHandle} />
      </Animated.View>

      <View style={styles.slashFlash} />

      <View style={styles.defeatMessage}>
        <Text style={styles.defeatTitle}>
          NINJA DEFEATED
        </Text>

        <Text style={styles.defeatSubtitle}>
          The final sword strike
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  challengeLayer: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    zIndex: 45,
  },
  artwork: {
    position: 'absolute',
    top: 0,
    left: 0,
  },
  challengeBanner: {
    position: 'absolute',
    top: 20,
    alignSelf: 'center',
    borderRadius: 999,
    backgroundColor:
      'rgba(5,12,20,0.9)',
    paddingVertical: 8,
    paddingHorizontal: 20,
    alignItems: 'center',
  },
  challengeTitle: {
    color: '#FFFFFF',
    fontSize: 11,
    fontWeight: '900',
    letterSpacing: 1.6,
  },
  challengeSubtitle: {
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
    backgroundColor: '#A51E27',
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
    backgroundColor: '#159447',
    transform: [{ scale: 1.08 }],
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
  successMessage: {
    position: 'absolute',
    top: '38%',
    alignSelf: 'center',
    borderRadius: 20,
    backgroundColor:
      'rgba(6,15,25,0.9)',
    paddingVertical: 14,
    paddingHorizontal: 28,
  },
  successText: {
    color: '#FFD166',
    fontSize: 24,
    fontWeight: '900',
    letterSpacing: 1.5,
  },
  defeatOverlay: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    zIndex: 200,
    overflow: 'hidden',
    backgroundColor:
      'rgba(3,8,15,0.83)',
  },
  defeatedNinja: {
    position: 'absolute',
    alignSelf: 'center',
    width: 90,
    height: 130,
    alignItems: 'center',
  },
  defeatedHead: {
    width: 54,
    height: 54,
    borderRadius: 27,
    backgroundColor: '#11171D',
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 3,
  },
  headEyeBand: {
    width: 46,
    height: 14,
    borderRadius: 7,
    backgroundColor: '#C68C69',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-around',
    paddingHorizontal: 7,
  },
  headEye: {
    width: 4,
    height: 4,
    borderRadius: 2,
    backgroundColor: '#080A0C',
  },
  defeatedBody: {
    width: 66,
    height: 76,
    marginTop: -3,
    borderTopLeftRadius: 16,
    borderTopRightRadius: 16,
    backgroundColor: '#11171D',
    alignItems: 'center',
    justifyContent: 'center',
  },
  redNinjaBelt: {
    width: 68,
    height: 8,
    backgroundColor: '#C62832',
  },
  swordContainer: {
    position: 'absolute',
    left: '20%',
    width: 380,
    height: 36,
    flexDirection: 'row',
    alignItems: 'center',
  },
  swordBlade: {
    width: 285,
    height: 17,
    borderTopRightRadius: 13,
    borderBottomRightRadius: 5,
    backgroundColor: '#EDF5F8',
    borderWidth: 2,
    borderColor: '#9CAAB0',
  },
  swordGuard: {
    width: 17,
    height: 36,
    borderRadius: 5,
    backgroundColor: '#D8A928',
  },
  swordHandle: {
    width: 70,
    height: 16,
    borderRadius: 5,
    backgroundColor: '#5D3420',
  },
  slashFlash: {
    position: 'absolute',
    top: '47%',
    left: '10%',
    right: '10%',
    height: 4,
    borderRadius: 2,
    backgroundColor: '#FFFFFF',
    opacity: 0.65,
    transform: [{ rotate: '-13deg' }],
  },
  defeatMessage: {
    position: 'absolute',
    bottom: 30,
    alignSelf: 'center',
    borderRadius: 22,
    backgroundColor:
      'rgba(255,255,255,0.96)',
    paddingVertical: 14,
    paddingHorizontal: 30,
    alignItems: 'center',
  },
  defeatTitle: {
    color: '#A51E27',
    fontSize: 27,
    fontWeight: '900',
    letterSpacing: 1.6,
  },
  defeatSubtitle: {
    color: '#17202A',
    marginTop: 3,
    fontSize: 12,
    fontWeight: '700',
    opacity: 0.6,
  },
});
