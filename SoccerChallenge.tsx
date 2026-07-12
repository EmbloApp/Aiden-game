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
  | 'goal'
  | 'miss';

type ChallengeState = {
  phase: ChallengePhase;
  ballX: number;
  ballOffsetY: number;
  ballVelocityX: number;
  ballVelocityY: number;
  goalX: number;
  spawnTimer: number;
  resultTimer: number;
  kickAnimationTimer: number;
};

type SoccerChallengeProps = {
  enabled: boolean;
  gameStatus: GameStatus;
  gameSpeed: number;
  width: number;
  groundY: number;
  onMiss: () => void;
  onChallengeActiveChange: (
    active: boolean,
  ) => void;
  onKickStateChange: (
    kicking: boolean,
  ) => void;
};

const RUNNER_X = 84;
const BALL_RADIUS = 12;

const KICK_MIN_X = RUNNER_X + 20;
const KICK_MAX_X = RUNNER_X + 112;

const GOAL_WIDTH = 92;
const GOAL_HEIGHT = 76;

const BALL_GRAVITY = 820;
const KICK_VELOCITY_X = 720;
const KICK_VELOCITY_Y = -350;

function randomSpawnDelay() {
  return 8 + Math.random() * 6;
}

function createChallengeState(
  width: number,
): ChallengeState {
  return {
    phase: 'idle',
    ballX: width + 35,
    ballOffsetY: 0,
    ballVelocityX: 0,
    ballVelocityY: 0,
    goalX: width + 455,
    spawnTimer: randomSpawnDelay(),
    resultTimer: 0,
    kickAnimationTimer: 0,
  };
}

export default function SoccerChallenge({
  enabled,
  gameStatus,
  gameSpeed,
  width,
  groundY,
  onMiss,
  onChallengeActiveChange,
  onKickStateChange,
}: SoccerChallengeProps) {
  const challengeRef = useRef<ChallengeState>(
    createChallengeState(width),
  );

  const enabledRef = useRef(enabled);
  const statusRef = useRef(gameStatus);
  const speedRef = useRef(gameSpeed);
  const widthRef = useRef(width);
  const groundYRef = useRef(groundY);

  const onMissRef = useRef(onMiss);

  const onChallengeActiveChangeRef =
    useRef(onChallengeActiveChange);

  const onKickStateChangeRef =
    useRef(onKickStateChange);

  const activeLastFrameRef = useRef(false);

  const lastFrameRef =
    useRef<number | null>(null);

  const animationFrameRef =
    useRef<number | null>(null);

  const [, forceRender] = useState(0);

  enabledRef.current = enabled;
  statusRef.current = gameStatus;
  speedRef.current = gameSpeed;
  widthRef.current = width;
  groundYRef.current = groundY;
  onMissRef.current = onMiss;

  onChallengeActiveChangeRef.current =
    onChallengeActiveChange;

  onKickStateChangeRef.current =
    onKickStateChange;

  const finishChallenge = useCallback(() => {
    onChallengeActiveChangeRef.current(false);
    onKickStateChangeRef.current(false);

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
      challenge.phase === 'goal' ||
      challenge.phase === 'miss'
    ) {
      return;
    }

    challenge.phase = 'miss';
    challenge.resultTimer = 1.55;
    challenge.kickAnimationTimer = 0;

    onKickStateChangeRef.current(false);
    onMissRef.current();

    forceRender((value) => value + 1);
  }, []);

  const registerGoal = useCallback(() => {
    const challenge = challengeRef.current;

    if (challenge.phase !== 'kicked') {
      return;
    }

    challenge.phase = 'goal';
    challenge.resultTimer = 1.65;
    challenge.kickAnimationTimer = 0;

    onKickStateChangeRef.current(false);

    forceRender((value) => value + 1);
  }, []);

  const handleKick = useCallback(() => {
    const challenge = challengeRef.current;

    if (challenge.phase !== 'approaching') {
      return;
    }

    const kickIsCorrect =
      challenge.ballX >= KICK_MIN_X &&
      challenge.ballX <= KICK_MAX_X;

    if (!kickIsCorrect) {
      registerMiss();
      return;
    }

    challenge.phase = 'kicked';

    challenge.ballVelocityX =
      KICK_VELOCITY_X;

    challenge.ballVelocityY =
      KICK_VELOCITY_Y;

    challenge.kickAnimationTimer = 0.42;

    onKickStateChangeRef.current(true);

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

      const challenge = challengeRef.current;

      const challengeCanRun =
        enabledRef.current &&
        statusRef.current === 'running';

      if (!challengeCanRun) {
        if (activeLastFrameRef.current) {
          onChallengeActiveChangeRef.current(
            false,
          );

          onKickStateChangeRef.current(false);

          challengeRef.current =
            createChallengeState(
              widthRef.current,
            );

          forceRender(
            (value) => value + 1,
          );
        }

        activeLastFrameRef.current = false;

        animationFrameRef.current =
          requestAnimationFrame(
            updateChallenge,
          );

        return;
      }

      activeLastFrameRef.current = true;

      const worldSpeed = speedRef.current;

      if (
        challenge.kickAnimationTimer > 0
      ) {
        challenge.kickAnimationTimer -=
          deltaTime;

        if (
          challenge.kickAnimationTimer <= 0
        ) {
          onKickStateChangeRef.current(
            false,
          );
        }
      }

      if (challenge.phase === 'idle') {
        challenge.spawnTimer -= deltaTime;

        if (challenge.spawnTimer <= 0) {
          challenge.phase = 'approaching';

          challenge.ballX =
            widthRef.current + 35;

          challenge.ballOffsetY = 0;

          challenge.goalX =
            widthRef.current + 455;

          challenge.ballVelocityX = 0;
          challenge.ballVelocityY = 0;

          onChallengeActiveChangeRef.current(
            true,
          );
        }
      } else if (
        challenge.phase === 'approaching'
      ) {
        challenge.ballX -=
          worldSpeed * deltaTime;

        challenge.goalX -=
          worldSpeed * deltaTime;

        if (
          challenge.ballX <
          RUNNER_X - 36
        ) {
          registerMiss();
        }
      } else if (
        challenge.phase === 'kicked'
      ) {
        challenge.ballX +=
          (
            challenge.ballVelocityX -
            worldSpeed
          ) * deltaTime;

        challenge.goalX -=
          worldSpeed * deltaTime;

        challenge.ballVelocityY +=
          BALL_GRAVITY * deltaTime;

        challenge.ballOffsetY +=
          challenge.ballVelocityY *
          deltaTime;

        if (challenge.ballOffsetY > 0) {
          challenge.ballOffsetY = 0;

          challenge.ballVelocityY =
            -95;
        }

        const ballCentreY =
          groundYRef.current -
          BALL_RADIUS +
          challenge.ballOffsetY;

        const goalLeft =
          challenge.goalX + 4;

        const goalRight =
          challenge.goalX +
          GOAL_WIDTH -
          4;

        const goalTop =
          groundYRef.current -
          GOAL_HEIGHT;

        const ballInsideGoal =
          challenge.ballX >= goalLeft &&
          challenge.ballX <= goalRight &&
          ballCentreY >= goalTop - 8 &&
          ballCentreY <=
            groundYRef.current + 6;

        if (ballInsideGoal) {
          registerGoal();
        } else {
          const ballPassedGoal =
            challenge.ballX >
            challenge.goalX +
              GOAL_WIDTH +
              80;

          const goalPassedScreen =
            challenge.goalX < -130;

          if (
            ballPassedGoal ||
            goalPassedScreen
          ) {
            registerMiss();
          }
        }
      } else {
        challenge.resultTimer -= deltaTime;

        if (challenge.resultTimer <= 0) {
          finishChallenge();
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

      onKickStateChangeRef.current(false);
    };
  }, [
    finishChallenge,
    registerGoal,
    registerMiss,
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
    challenge.ballX >= KICK_MIN_X &&
    challenge.ballX <= KICK_MAX_X;

  const ballScreenY =
    groundY -
    BALL_RADIUS +
    challenge.ballOffsetY;

  const showKickButton =
    challenge.phase === 'approaching';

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
        style={styles.soccerArtwork}
      >
        <Goal
          x={challenge.goalX}
          groundY={groundY}
        />

        <SoccerBall
          x={challenge.ballX}
          y={ballScreenY}
        />
      </Svg>

      <View
        pointerEvents="none"
        style={styles.challengeBanner}
      >
        <Text style={styles.challengeTitle}>
          RONALDO CHALLENGE
        </Text>

        <Text style={styles.challengeSubtitle}>
          {challenge.phase ===
          'approaching'
            ? kickReady
              ? 'KICK NOW!'
              : 'Wait for the green button'
            : challenge.phase === 'kicked'
              ? 'Shot on goal!'
              : challenge.phase === 'goal'
                ? 'GOAL!'
                : 'MISSED — 4 COINS'}
        </Text>
      </View>

      {showKickButton && (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Kick the soccer ball"
          onPress={handleKick}
          style={[
            styles.kickButton,
            kickReady &&
              styles.kickButtonReady,
          ]}
        >
          <Text style={styles.kickButtonIcon}>
            ⚽
          </Text>

          <Text style={styles.kickButtonText}>
            {kickReady
              ? 'KICK NOW!'
              : 'KICK'}
          </Text>
        </Pressable>
      )}

      {challenge.phase === 'goal' && (
        <View
          pointerEvents="none"
          style={styles.resultMessage}
        >
          <Text style={styles.goalText}>
            GOAL!
          </Text>
        </View>
      )}

      {challenge.phase === 'miss' && (
        <View
          pointerEvents="none"
          style={styles.resultMessage}
        >
          <Text style={styles.missText}>
            -4 COINS
          </Text>
        </View>
      )}
    </View>
  );
}

function SoccerBall({
  x,
  y,
}: {
  x: number;
  y: number;
}) {
  return (
    <G>
      <Circle
        cx={x + 2}
        cy={y + 4}
        r={BALL_RADIUS + 2}
        fill="rgba(0,0,0,0.25)"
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
        x={x + 5}
        y={topY + 5}
        width={GOAL_WIDTH - 10}
        height={GOAL_HEIGHT - 5}
        fill="rgba(220,240,250,0.16)"
      />

      <Path
        d={`M ${x + 8} ${topY + 7}
            L ${x + GOAL_WIDTH - 8}
              ${groundY - 4}
            M ${x + 28} ${topY + 4}
            L ${x + GOAL_WIDTH - 8}
              ${groundY - 23}
            M ${x + 49} ${topY + 4}
            L ${x + GOAL_WIDTH - 8}
              ${groundY - 44}
            M ${x + 69} ${topY + 4}
            L ${x + GOAL_WIDTH - 8}
              ${groundY - 64}`}
        stroke="rgba(230,248,255,0.67)"
        strokeWidth="1.5"
        fill="none"
      />

      <Path
        d={`M ${x + GOAL_WIDTH - 8}
              ${topY + 7}
            L ${x + 8}
              ${groundY - 4}
            M ${x + GOAL_WIDTH - 28}
              ${topY + 4}
            L ${x + 8}
              ${groundY - 24}
            M ${x + GOAL_WIDTH - 50}
              ${topY + 4}
            L ${x + 8}
              ${groundY - 45}`}
        stroke="rgba(230,248,255,0.52)"
        strokeWidth="1.5"
        fill="none"
      />

      <Rect
        x={x}
        y={topY}
        width="8"
        height={GOAL_HEIGHT + 5}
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
        height={GOAL_HEIGHT + 5}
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
    zIndex: 40,
  },
  soccerArtwork: {
    position: 'absolute',
    top: 0,
    left: 0,
  },
  challengeBanner: {
    position: 'absolute',
    top: 20,
    alignSelf: 'center',
    borderRadius: 999,
    backgroundColor: 'rgba(8,20,36,0.88)',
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
    minWidth: 146,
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
  kickButtonIcon: {
    fontSize: 22,
  },
  kickButtonText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '900',
    letterSpacing: 1,
  },
  resultMessage: {
    position: 'absolute',
    top: '39%',
    alignSelf: 'center',
    borderRadius: 20,
    backgroundColor: 'rgba(8,18,30,0.9)',
    paddingVertical: 14,
    paddingHorizontal: 30,
  },
  goalText: {
    color: '#FFD166',
    fontSize: 34,
    fontWeight: '900',
    letterSpacing: 2,
  },
  missText: {
    color: '#FF6760',
    fontSize: 26,
    fontWeight: '900',
    letterSpacing: 1.4,
  },
});
