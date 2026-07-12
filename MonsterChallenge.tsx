import React, {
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

type MonsterChallengeProps = {
  active: boolean;
  minDelayMs?: number;
  maxDelayMs?: number;
  visibleTimeMs?: number;
  onMonsterHit?: () => void;
  onMonsterMissed?: () => void;
};

function randomBetween(
  minimum: number,
  maximum: number,
) {
  return (
    Math.floor(
      Math.random() *
        (maximum - minimum + 1),
    ) + minimum
  );
}

export default function MonsterChallenge({
  active,
  minDelayMs = 8000,
  maxDelayMs = 15000,
  visibleTimeMs = 2500,
  onMonsterHit,
  onMonsterMissed,
}: MonsterChallengeProps) {
  const [monsterVisible, setMonsterVisible] =
    useState(false);

  const [monsterHit, setMonsterHit] =
    useState(false);

  const spawnTimerRef =
    useRef<ReturnType<typeof setTimeout> | null>(
      null,
    );

  const missTimerRef =
    useRef<ReturnType<typeof setTimeout> | null>(
      null,
    );

  const hideTimerRef =
    useRef<ReturnType<typeof setTimeout> | null>(
      null,
    );

  useEffect(() => {
    if (!active) {
      setMonsterVisible(false);
      setMonsterHit(false);
      return;
    }

    if (monsterVisible) {
      return;
    }

    const delay = randomBetween(
      minDelayMs,
      maxDelayMs,
    );

    spawnTimerRef.current = setTimeout(() => {
      setMonsterHit(false);
      setMonsterVisible(true);
    }, delay);

    return () => {
      if (spawnTimerRef.current) {
        clearTimeout(spawnTimerRef.current);
      }
    };
  }, [
    active,
    monsterVisible,
    minDelayMs,
    maxDelayMs,
  ]);

  useEffect(() => {
    if (
      !active ||
      !monsterVisible ||
      monsterHit
    ) {
      return;
    }

    missTimerRef.current = setTimeout(() => {
      setMonsterVisible(false);
      onMonsterMissed?.();
    }, visibleTimeMs);

    return () => {
      if (missTimerRef.current) {
        clearTimeout(missTimerRef.current);
      }
    };
  }, [
    active,
    monsterVisible,
    monsterHit,
    visibleTimeMs,
    onMonsterMissed,
  ]);

  useEffect(() => {
    return () => {
      if (spawnTimerRef.current) {
        clearTimeout(spawnTimerRef.current);
      }

      if (missTimerRef.current) {
        clearTimeout(missTimerRef.current);
      }

      if (hideTimerRef.current) {
        clearTimeout(hideTimerRef.current);
      }
    };
  }, []);

  const hitMonster = () => {
    if (
      !active ||
      !monsterVisible ||
      monsterHit
    ) {
      return;
    }

    if (missTimerRef.current) {
      clearTimeout(missTimerRef.current);
    }

    setMonsterHit(true);
    onMonsterHit?.();

    hideTimerRef.current = setTimeout(() => {
      setMonsterVisible(false);
      setMonsterHit(false);
    }, 600);
  };

  if (!active || !monsterVisible) {
    return null;
  }

  return (
    <View
      pointerEvents="box-none"
      style={styles.overlay}
    >
      <View style={styles.challengeArea}>
        <Text style={styles.warning}>
          MONSTER!
        </Text>

        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Hit the monster"
          onPress={hitMonster}
          style={styles.hammerButton}
        >
          <Text
            style={[
              styles.hammer,
              monsterHit &&
                styles.hammerSwinging,
            ]}
          >
            🔨
          </Text>

          <Text style={styles.hitText}>
            HIT!
          </Text>
        </Pressable>

        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Monster"
          onPress={hitMonster}
          style={[
            styles.monsterBody,
            monsterHit &&
              styles.monsterBodyHit,
          ]}
        >
          {monsterHit && (
            <Text style={styles.stars}>
              ⭐ 💫 ⭐
            </Text>
          )}

          <Text
            style={[
              styles.monster,
              monsterHit &&
                styles.monsterHit,
            ]}
          >
            👹
          </Text>

          <Text style={styles.monsterLabel}>
            {monsterHit
              ? 'BONK!'
              : 'HIT HIS HEAD!'}
          </Text>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  overlay: {
    ...StyleSheet.absoluteFill,
    zIndex: 900,
  },

  challengeArea: {
    position: 'absolute',
    right: '12%',
    bottom: '20%',
    width: 170,
    alignItems: 'center',
  },

  warning: {
    marginBottom: 2,
    color: '#ffef64',
    fontSize: 18,
    fontWeight: '900',
    textShadowColor: '#491000',
    textShadowOffset: {
      width: 2,
      height: 2,
    },
    textShadowRadius: 1,
  },

  hammerButton: {
    position: 'absolute',
    top: 12,
    right: 0,
    zIndex: 5,
    alignItems: 'center',
    paddingHorizontal: 10,
    paddingVertical: 4,
  },

  hammer: {
    fontSize: 48,
    transform: [
      {
        rotate: '-25deg',
      },
    ],
  },

  hammerSwinging: {
    transform: [
      {
        rotate: '45deg',
      },
    ],
  },

  hitText: {
    marginTop: -7,
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 8,
    backgroundColor: '#ffe44d',
    color: '#2b1600',
    fontSize: 13,
    fontWeight: '900',
  },

  monsterBody: {
    width: 120,
    minHeight: 125,
    alignItems: 'center',
    justifyContent: 'flex-end',
    paddingTop: 20,
    paddingBottom: 5,
  },

  monsterBodyHit: {
    transform: [
      {
        translateY: 8,
      },
      {
        rotate: '-8deg',
      },
    ],
  },

  monster: {
    fontSize: 76,
  },

  monsterHit: {
    transform: [
      {
        scale: 0.88,
      },
    ],
  },

  monsterLabel: {
    marginTop: -7,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 8,
    backgroundColor: '#32110b',
    color: '#ffffff',
    fontSize: 12,
    fontWeight: '900',
  },

  stars: {
    position: 'absolute',
    top: 4,
    zIndex: 4,
    fontSize: 18,
  },
});
