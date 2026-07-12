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
  Rect,
} from 'react-native-svg';

type GameStatus =
  | 'ready'
  | 'running'
  | 'gameOver';

type ChallengePhase =
  | 'idle'
  | 'approaching'
  | 'asking'
  | 'refused'
  | 'iceCream';

type ChallengeState = {
  phase: ChallengePhase;
  x: number;
  spawnTimer: number;
  askTimer: number;
};

type GranddaughterChallengeProps = {
  enabled: boolean;
  gameStatus: GameStatus;
  gameSpeed: number;
  width: number;
  groundY: number;
  onChallengeActiveChange: (
    active: boolean,
  ) => void;
  onIceCreamCost: () => void;
};

const STOP_X = 205;

function randomSpawnDelay() {
  return 10 + Math.random() * 8;
}

function createState(
  width: number,
): ChallengeState {
  return {
    phase: 'idle',
    x: width + 65,
    spawnTimer: randomSpawnDelay(),
    askTimer: 0,
  };
}

export default function GranddaughterChallenge({
  enabled,
  gameStatus,
  gameSpeed,
  width,
  groundY,
  onChallengeActiveChange,
  onIceCreamCost,
}: GranddaughterChallengeProps) {
  const challengeRef =
    useRef<ChallengeState>(
      createState(width),
    );

  const enabledRef = useRef(enabled);

  const gameStatusRef =
    useRef(gameStatus);

  const gameSpeedRef =
    useRef(gameSpeed);

  const widthRef = useRef(width);

  const activeChangeRef =
    useRef(onChallengeActiveChange);

  const iceCreamCostRef =
    useRef(onIceCreamCost);

  const animationFrameRef =
    useRef<number | null>(null);

  const previousFrameRef =
    useRef<number | null>(null);

  const [, forceRender] =
    useState(0);

  enabledRef.current = enabled;
  gameStatusRef.current = gameStatus;
  gameSpeedRef.current = gameSpeed;
  widthRef.current = width;

  activeChangeRef.current =
    onChallengeActiveChange;

  iceCreamCostRef.current =
    onIceCreamCost;

  const resetChallenge =
    useCallback(() => {
      activeChangeRef.current(false);

      challengeRef.current =
        createState(
          widthRef.current,
        );

      forceRender(
        (value) => value + 1,
      );
    }, []);

  const handleSayNo =
    useCallback(() => {
      const challenge =
        challengeRef.current;

      if (
        challenge.phase !== 'asking'
      ) {
        return;
      }

      challenge.phase = 'refused';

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
            createState(
              widthRef.current,
            );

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
          challenge.phase =
            'approaching';

          challenge.x =
            widthRef.current + 55;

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
        challenge.x -=
          gameSpeedRef.current *
          0.82 *
          deltaTime;

        if (
          challenge.x <= STOP_X
        ) {
          challenge.x = STOP_X;
          challenge.phase = 'asking';
          challenge.askTimer = 3.2;

          forceRender(
            (value) => value + 1,
          );
        }
      } else if (
        challenge.phase === 'asking'
      ) {
        challenge.askTimer -=
          deltaTime;

        if (
          challenge.askTimer <= 0
        ) {
          challenge.phase =
            'iceCream';

          iceCreamCostRef.current();

          forceRender(
            (value) => value + 1,
          );
        }
      } else if (
        challenge.phase === 'refused'
      ) {
        challenge.x +=
          245 * deltaTime;

        if (
          challenge.x >
          widthRef.current + 70
        ) {
          resetChallenge();
        }
      } else {
        challenge.x +=
          185 * deltaTime;

        if (
          challenge.x >
          widthRef.current + 70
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
    };
  }, [resetChallenge]);

  const challenge =
    challengeRef.current;

  if (
    !enabled ||
    gameStatus !== 'running' ||
    challenge.phase === 'idle'
  ) {
    return null;
  }

  const hasIceCream =
    challenge.phase === 'iceCream';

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
        <Granddaughter
          x={challenge.x}
          groundY={groundY}
          hasIceCream={hasIceCream}
        />
      </Svg>

      <View
        pointerEvents="none"
        style={styles.banner}
      >
        <Text style={styles.title}>
          GRANDPA CHALLENGE
        </Text>

        <Text style={styles.subtitle}>
          {challenge.phase ===
          'approaching'
            ? 'Someone is coming...'
            : challenge.phase ===
                'asking'
              ? 'Ice cream request!'
              : challenge.phase ===
                  'refused'
                ? 'Grandpa said no'
                : 'Ice cream bought — 4 coins'}
        </Text>
      </View>

      {challenge.phase ===
        'asking' && (
        <>
          <View
            pointerEvents="none"
            style={
              styles.granddaughterBubble
            }
          >
            <Text style={styles.bubbleText}>
              Grandpa, can I have an
              ice cream?
            </Text>
          </View>

          <View
            pointerEvents="none"
            style={styles.grandpaBubble}
          >
            <Text
              style={styles.grandpaText}
            >
              No.
            </Text>
          </View>

          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Tell granddaughter no ice cream"
            onPress={handleSayNo}
            style={styles.noButton}
          >
            <Text style={styles.noIcon}>
              🍦
            </Text>

            <Text style={styles.noText}>
              SAY NO
            </Text>
          </Pressable>
        </>
      )}

      {challenge.phase ===
        'refused' && (
        <View
          pointerEvents="none"
          style={styles.resultBox}
        >
          <Text
            style={styles.refusedText}
          >
            NO ICE CREAM TODAY
          </Text>
        </View>
      )}

      {challenge.phase ===
        'iceCream' && (
        <View
          pointerEvents="none"
          style={styles.resultBox}
        >
          <Text style={styles.costText}>
            -4 COINS
          </Text>
        </View>
      )}
    </View>
  );
}

function Granddaughter({
  x,
  groundY,
  hasIceCream,
}: {
  x: number;
  groundY: number;
  hasIceCream: boolean;
}) {
  const baseY = groundY - 4;

  return (
    <G>
      <Ellipse
        cx={x}
        cy={groundY + 3}
        rx="22"
        ry="6"
        fill="rgba(0,0,0,0.2)"
      />

      {/* Legs */}
      <Path
        d={`M ${x - 5} ${baseY - 25}
            L ${x - 8} ${baseY - 6}`}
        stroke="#C78C68"
        strokeWidth="6"
        strokeLinecap="round"
      />

      <Path
        d={`M ${x + 6} ${baseY - 25}
            L ${x + 10} ${baseY - 6}`}
        stroke="#C78C68"
        strokeWidth="6"
        strokeLinecap="round"
      />

      {/* Shoes */}
      <Path
        d={`M ${x - 14} ${baseY - 3}
            L ${x - 3} ${baseY - 3}`}
        stroke="#6C3B72"
        strokeWidth="6"
        strokeLinecap="round"
      />

      <Path
        d={`M ${x + 5} ${baseY - 3}
            L ${x + 17} ${baseY - 3}`}
        stroke="#6C3B72"
        strokeWidth="6"
        strokeLinecap="round"
      />

      {/* Dress */}
      <Path
        d={`M ${x - 12} ${baseY - 50}
            L ${x + 12} ${baseY - 50}
            L ${x + 18} ${baseY - 24}
            L ${x - 18} ${baseY - 24}
            Z`}
        fill="#E85D9E"
      />

      {/* Arms */}
      <Path
        d={`M ${x - 10} ${baseY - 46}
            L ${x - 21} ${baseY - 33}`}
        stroke="#C78C68"
        strokeWidth="6"
        strokeLinecap="round"
      />

      <Path
        d={`M ${x + 10} ${baseY - 46}
            L ${x + 20} ${baseY - 34}`}
        stroke="#C78C68"
        strokeWidth="6"
        strokeLinecap="round"
      />

      {/* Head */}
      <Circle
        cx={x}
        cy={baseY - 67}
        r="13"
        fill="#C78C68"
      />

      {/* Hair */}
      <Path
        d={`M ${x - 13} ${baseY - 68}
            Q ${x - 11} ${baseY - 83}
              ${x} ${baseY - 82}
            Q ${x + 13} ${baseY - 82}
              ${x + 13} ${baseY - 67}
            Q ${x + 4} ${baseY - 76}
              ${x - 13} ${baseY - 68}
            Z`}
        fill="#5A3828"
      />

      <Circle
        cx={x - 5}
        cy={baseY - 66}
        r="1.2"
        fill="#20252B"
      />

      <Circle
        cx={x + 5}
        cy={baseY - 66}
        r="1.2"
        fill="#20252B"
      />

      <Path
        d={`M ${x - 5} ${baseY - 59}
            Q ${x} ${baseY - 56}
              ${x + 6} ${baseY - 60}`}
        stroke="#7C493C"
        strokeWidth="1.5"
        strokeLinecap="round"
        fill="none"
      />

      {/* Ice cream when Grandpa gives in */}
      {hasIceCream && (
        <G>
          <Path
            d={`M ${x + 17} ${baseY - 38}
                L ${x + 25} ${baseY - 20}
                L ${x + 31} ${baseY - 38}
                Z`}
            fill="#D49A55"
          />

          <Circle
            cx={x + 24}
            cy={baseY - 42}
            r="7"
            fill="#F6C5D7"
            stroke="#FFFFFF"
            strokeWidth="1.5"
          />
        </G>
      )}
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
      zIndex: 51,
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
        'rgba(42,30,66,0.92)',
      paddingVertical: 8,
      paddingHorizontal: 20,
      alignItems: 'center',
    },
    title: {
      color: '#FFFFFF',
      fontSize: 11,
      fontWeight: '900',
      letterSpacing: 1.5,
    },
    subtitle: {
      color: '#FFD166',
      marginTop: 2,
      fontSize: 12,
      fontWeight: '800',
    },
    granddaughterBubble: {
      position: 'absolute',
      top: 76,
      right: 32,
      maxWidth: 230,
      borderRadius: 18,
      backgroundColor: '#FFFFFF',
      paddingVertical: 10,
      paddingHorizontal: 15,
      shadowColor: '#000000',
      shadowOffset: {
        width: 0,
        height: 5,
      },
      shadowOpacity: 0.2,
      shadowRadius: 8,
      elevation: 7,
    },
    grandpaBubble: {
      position: 'absolute',
      top: 115,
      left: 62,
      borderRadius: 17,
      backgroundColor: '#F6E7BF',
      paddingVertical: 8,
      paddingHorizontal: 18,
    },
    bubbleText: {
      color: '#202936',
      fontSize: 13,
      fontWeight: '800',
      textAlign: 'center',
    },
    grandpaText: {
      color: '#473921',
      fontSize: 15,
      fontWeight: '900',
    },
    noButton: {
      position: 'absolute',
      right: 22,
      bottom: 22,
      minWidth: 160,
      borderWidth: 3,
      borderColor: '#FFFFFF',
      borderRadius: 999,
      backgroundColor: '#7960B4',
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
      shadowOpacity: 0.32,
      shadowRadius: 12,
      elevation: 12,
    },
    noIcon: {
      fontSize: 22,
    },
    noText: {
      color: '#FFFFFF',
      fontSize: 15,
      fontWeight: '900',
      letterSpacing: 1,
    },
    resultBox: {
      position: 'absolute',
      top: '39%',
      alignSelf: 'center',
      borderRadius: 20,
      backgroundColor:
        'rgba(25,20,38,0.91)',
      paddingVertical: 14,
      paddingHorizontal: 28,
    },
    refusedText: {
      color: '#FFD166',
      fontSize: 21,
      fontWeight: '900',
      letterSpacing: 1.2,
    },
    costText: {
      color: '#FF6961',
      fontSize: 27,
      fontWeight: '900',
      letterSpacing: 1.5,
    },
  });
