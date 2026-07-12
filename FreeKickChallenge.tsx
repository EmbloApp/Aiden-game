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

export type FreeKickPlayer =
  | 'ronaldo'
  | 'robertoCarlos';

type ChallengePhase =
  | 'idle'
  | 'approaching'
  | 'kicked'
  | 'goal'
  | 'miss';

type ChallengeState = {
  phase: ChallengePhase;
  ballX: number;
  ballOffsetY: number;
  ballVelocityX: number;
  ballVelocityY: number;
  ballRotation: number;
  goalX: number;
  spawnTimer: number;
  resultTimer: number;
  kickAnimationTimer: number;
};

type FreeKickChallengeProps = {
  enabled: boolean;
  player: FreeKickPlayer;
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

const RUNNER_X = 84;
const BALL_RADIUS = 12;

const KICK_MIN_X =
  RUNNER_X + 24;

const KICK_MAX_X =
  RUNNER_X + 112;

const GOAL_WIDTH = 132;
const GOAL_HEIGHT = 100;

const BALL_GRAVITY = 840;

function randomSpawnDelay() {
  return 11 + Math.random() * 8;
}

function createChallengeState(
  width: number,
): ChallengeState {
  return {
    phase: 'idle',
    ballX: width + 45,
    ballOffsetY: 0,
    ballVelocityX: 0,
    ballVelocityY: 0,
    ballRotation: 0,
    goalX: width + 480,
    spawnTimer: randomSpawnDelay(),
    resultTimer: 0,
    kickAnimationTimer: 0,
  };
}

export default function FreeKickChallenge({
  enabled,
  player,
  gameStatus,
  gameSpeed,
  width,
  groundY,
  onChallengeActiveChange,
  onKickStateChange,
}: FreeKickChallengeProps) {
  const challengeRef =
    useRef<ChallengeState>(
      createChallengeState(width),
    );

  const enabledRef = useRef(enabled);
  const playerRef = useRef(player);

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
  playerRef.current = player;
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
        challenge.phase === 'idle' ||
        challenge.phase === 'goal' ||
        challenge.phase === 'miss'
      ) {
        return;
      }

      challenge.phase = 'miss';
      challenge.resultTimer = 1.4;
      challenge.kickAnimationTimer = 0;

      kickChangeRef.current(false);

      forceRender(
        (value) => value + 1,
      );
    }, []);

  const registerGoal =
    useCallback(() => {
      const challenge =
        challengeRef.current;

      if (
        challenge.phase !== 'kicked'
      ) {
        return;
      }

      challenge.phase = 'goal';
      challenge.resultTimer = 1.7;
      challenge.kickAnimationTimer = 0;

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
        challenge.ballX >=
          KICK_MIN_X &&
        challenge.ballX <=
          KICK_MAX_X;

      if (!kickIsReady) {
        registerMiss();
        return;
      }

      const isRobertoCarlos =
        playerRef.current ===
        'robertoCarlos';

      challenge.phase = 'kicked';

      challenge.ballVelocityX =
        isRobertoCarlos ? 940 : 790;

      challenge.ballVelocityY =
        isRobertoCarlos ? -430 : -365;

      challenge.ballRotation = 0;

      challenge.kickAnimationTimer =
        0.46;

      kickChangeRef.current(true);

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

        wasRunningRef.current = false;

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
        challenge.kickAnimationTimer >
        0
      ) {
        challenge.kickAnimationTimer -=
          deltaTime;

        if (
          challenge.kickAnimationTimer <=
          0
        ) {
          kickChangeRef.current(false);
        }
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

          challenge.ballX =
            widthRef.current + 40;

          challenge.ballOffsetY = 0;
          challenge.ballVelocityX = 0;
          challenge.ballVelocityY = 0;
          challenge.ballRotation = 0;

          challenge.goalX =
            widthRef.current + 480;

          activeChangeRef.current(true);

          forceRender(
            (value) => value + 1,
          );
        }
      } else if (
        challenge.phase ===
        'approaching'
      ) {
        challenge.ballX -=
          gameSpeedRef.current *
          deltaTime;

        challenge.goalX -=
          gameSpeedRef.current *
          deltaTime;

        if (
          challenge.ballX <
          RUNNER_X - 35
        ) {
          registerMiss();
        }
      } else if (
        challenge.phase === 'kicked'
      ) {
        challenge.ballX +=
          (
            challenge.ballVelocityX -
            gameSpeedRef.current
          ) * deltaTime;

        challenge.goalX -=
          gameSpeedRef.current *
          deltaTime;

        challenge.ballVelocityY +=
          BALL_GRAVITY * deltaTime;

        challenge.ballOffsetY +=
          challenge.ballVelocityY *
          deltaTime;

        challenge.ballRotation +=
          (
            playerRef.current ===
            'robertoCarlos'
              ? 1200
              : 850
          ) * deltaTime;

        if (
          challenge.ballOffsetY > 0
        ) {
          challenge.ballOffsetY = 0;

          challenge.ballVelocityY =
            -85;
        }

        const ballCentreY =
          groundY -
          BALL_RADIUS +
          challenge.ballOffsetY;

        const goalLeft =
          challenge.goalX + 5;

        const goalRight =
          challenge.goalX +
          GOAL_WIDTH -
          5;

        const goalTop =
          groundY -
          GOAL_HEIGHT;

        const ballInsideGoal =
          challenge.ballX >=
            goalLeft &&
          challenge.ballX <=
            goalRight &&
          ballCentreY >=
            goalTop - 10 &&
          ballCentreY <=
            groundY + 8;

        if (ballInsideGoal) {
          registerGoal();
        } else {
          const ballPassedGoal =
            challenge.ballX >
            challenge.goalX +
              GOAL_WIDTH +
              80;

          const goalPassedScreen =
            challenge.goalX < -140;

          if (
            ballPassedGoal ||
            goalPassedScreen
          ) {
            registerMiss();
          }
        }
      } else {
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
    registerGoal,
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
    challenge.ballX >=
      KICK_MIN_X &&
    challenge.ballX <=
      KICK_MAX_X;

  const ballY =
    groundY -
    BALL_RADIUS +
    challenge.ballOffsetY;

  const playerName =
    player === 'robertoCarlos'
      ? 'ROBERTO CARLOS'
      : 'RONALDO';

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
        <Goal
          x={challenge.goalX}
          groundY={groundY}
        />

        <Football
          x={challenge.ballX}
          y={ballY}
          rotation={
            challenge.ballRotation
          }
        />
      </Svg>

      <View
        pointerEvents="none"
        style={styles.banner}
      >
        <Text style={styles.title}>
          POWER FREE KICK
        </Text>

        <Text style={styles.subtitle}>
          {challenge.phase ===
          'approaching'
            ? kickReady
              ? `${playerName}: KICK NOW!`
              : 'Wait for the green button'
            : challenge.phase ===
                'kicked'
              ? player ===
                  'robertoCarlos'
                ? 'THUNDERBOLT SHOT!'
                : 'SHOT ON GOAL!'
              : challenge.phase ===
                  'goal'
                ? 'GOAL!'
                : 'FREE KICK MISSED'}
        </Text>
      </View>

      {challenge.phase ===
        'approaching' && (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Take the power free kick"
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

      {challenge.phase === 'goal' && (
        <View
          pointerEvents="none"
          style={styles.resultBox}
        >
          <Text style={styles.goalText}>
            GOAL!
          </Text>

          <Text
            style={styles.goalSubtitle}
          >
            {player ===
            'robertoCarlos'
              ? 'Roberto Carlos power!'
              : 'Ronaldo scores!'}
          </Text>
        </View>
      )}

      {challenge.phase === 'miss' && (
        <View
          pointerEvents="none"
          style={styles.resultBox}
        >
          <Text style={styles.missText}>
            MISSED
          </Text>
        </View>
      )}
    </View>
  );
}

function Football({
  x,
  y,
  rotation,
}: {
  x: number;
  y: number;
  rotation: number;
}) {
  return (
    <G
      transform={`rotate(${rotation} ${x} ${y})`}
    >
      <Ellipse
        cx={x + 2}
        cy={y + 15}
        rx="14"
        ry="4"
        fill="rgba(0,0,0,0.22)"
      />

      <Circle
        cx={x}
        cy={y}
        r={BALL_RADIUS}
        fill="#FFFFFF"
        stroke="#20252B"
        strokeWidth="1.5"
      />

      <Path
        d={`M ${x} ${y - 5}
            L ${x + 5} ${y - 2}
            L ${x + 3} ${y + 4}
            L ${x - 3} ${y + 4}
            L ${x - 5} ${y - 2}
            Z`}
        fill="#20252B"
      />

      <Path
        d={`M ${x - 5} ${y - 2}
            L ${x - 10} ${y - 6}
            M ${x + 5} ${y - 2}
            L ${x + 10} ${y - 6}
            M ${x + 3} ${y + 4}
            L ${x + 7} ${y + 10}
            M ${x - 3} ${y + 4}
            L ${x - 7} ${y + 10}`}
        stroke="#20252B"
        strokeWidth="1.5"
        strokeLinecap="round"
      />
    </G>
  );
}

function Goal({
  x,
  groundY,
}: {
  x: number;
  groundY: number;
}) {
  const topY =
    groundY - GOAL_HEIGHT;

  return (
    <G>
      <Rect
        x={x + 6}
        y={topY + 6}
        width={GOAL_WIDTH - 12}
        height={GOAL_HEIGHT - 6}
        fill="rgba(220,240,250,0.14)"
      />

      <Path
        d={`M ${x + 8} ${topY + 8}
            L ${x + GOAL_WIDTH - 8}
              ${groundY - 4}
            M ${x + 30} ${topY + 4}
            L ${x + GOAL_WIDTH - 8}
              ${groundY - 25}
            M ${x + 52} ${topY + 4}
            L ${x + GOAL_WIDTH - 8}
              ${groundY - 47}
            M ${x + 74} ${topY + 4}
            L ${x + GOAL_WIDTH - 8}
              ${groundY - 68}`}
        stroke="rgba(230,248,255,0.65)"
        strokeWidth="1.5"
        fill="none"
      />

      <Path
        d={`M ${x + GOAL_WIDTH - 8}
              ${topY + 8}
            L ${x + 8}
              ${groundY - 4}
            M ${x + GOAL_WIDTH - 30}
              ${topY + 4}
            L ${x + 8}
              ${groundY - 26}
            M ${x + GOAL_WIDTH - 52}
              ${topY + 4}
            L ${x + 8}
              ${groundY - 48}`}
        stroke="rgba(230,248,255,0.5)"
        strokeWidth="1.5"
        fill="none"
      />

      <Rect
        x={x}
        y={topY}
        width="8"
        height={GOAL_HEIGHT + 6}
        rx="3"
        fill="#FFFFFF"
        stroke="#AEBAC2"
        strokeWidth="1"
      />

      <Rect
        x={x}
        y={topY}
        width={GOAL_WIDTH}
        height="8"
        rx="3"
        fill="#FFFFFF"
        stroke="#AEBAC2"
        strokeWidth="1"
      />

      <Rect
        x={x + GOAL_WIDTH - 8}
        y={topY}
        width="8"
        height={GOAL_HEIGHT + 6}
        rx="3"
        fill="#FFFFFF"
        stroke="#AEBAC2"
        strokeWidth="1"
      />
    </G>
  );
}

const styles = StyleSheet.create({
  challengeLayer: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    zIndex: 48,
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
      'rgba(5,28,59,0.92)',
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
  resultBox: {
    position: 'absolute',
    top: '38%',
    alignSelf: 'center',
    borderRadius: 20,
    backgroundColor:
      'rgba(5,24,50,0.93)',
    paddingVertical: 14,
    paddingHorizontal: 30,
    alignItems: 'center',
  },
  goalText: {
    color: '#FFD166',
    fontSize: 34,
    fontWeight: '900',
    letterSpacing: 2,
  },
  goalSubtitle: {
    color: '#FFFFFF',
    marginTop: 2,
    fontSize: 12,
    fontWeight: '800',
  },
  missText: {
    color: '#FF6760',
    fontSize: 27,
    fontWeight: '900',
    letterSpacing: 1.5,
  },
});
