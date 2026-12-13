/* 보컬 드래곤 — 밸런스·판정 설정(한 곳). balance 는 개발 패키지 config/balance.json v1.1 그대로(시험이 값을 대조),
   tune 은 구현하며 정한 시작값. 모두 실제 목소리로 검증 전의 '초기 가설'이라 여기 숫자만 바꿔 조정함 */
(function (G) {
  "use strict";
  const VD = G.VDef = G.VDef || {};
  const balance = {
   "version": "1.1-prototype",
   "status": "untested_initial_values",
   "referenceA4Hz": 440,
   "calibration": { "seconds": 3, "maxSemitoneOffset": 2, "postPromptIgnoreMs": 300 },
   "common": { "minFireEnergyPct": 20, "recoverySeconds": 1.5, "freezeCombatDuringRecovery": true, "waveRestSeconds": 2, "maxEnergyPct": 100, "bossReapproachDelaySeconds": 2, "waveStartDelaySeconds": 2 },
   "difficulty": {
    "easy": {
     "goldChargeSeconds": 6,
     "goldToleranceCents": 50,
     "silenceGraceSeconds": 0.4,
     "pitchLossPctPointsPerSecond": 10,
     "silenceLossPctPointsPerSecond": 40,
     "dragonHp": 150,
     "enemySpeedMultiplier": 0.8,
     "blueRateHz": [3, 8],
     "blueCenterToleranceCents": 60,
     "blueMinCycles": 3,
     "blueChargeSecondsAfterDetection": 1.5,
     "blueAmplitudeCentsHalfPeakToPeak": [15, 100],
     "blueMinQuality": 60
    },
    "normal": {
     "goldChargeSeconds": 9,
     "goldToleranceCents": 35,
     "silenceGraceSeconds": 0.25,
     "pitchLossPctPointsPerSecond": 20,
     "silenceLossPctPointsPerSecond": 65,
     "dragonHp": 100,
     "enemySpeedMultiplier": 1,
     "blueRateHz": [4, 7.5],
     "blueCenterToleranceCents": 40,
     "blueMinCycles": 5,
     "blueChargeSecondsAfterDetection": 2,
     "blueAmplitudeCentsHalfPeakToPeak": [20, 90],
     "blueMinQuality": 70
    },
    "hard": {
     "goldChargeSeconds": 12,
     "goldToleranceCents": 25,
     "silenceGraceSeconds": 0.15,
     "pitchLossPctPointsPerSecond": 30,
     "silenceLossPctPointsPerSecond": 90,
     "dragonHp": 100,
     "enemySpeedMultiplier": 1.3,
     "blueRateHz": [5, 7],
     "blueCenterToleranceCents": 25,
     "blueMinCycles": 6,
     "blueChargeSecondsAfterDetection": 3,
     "blueAmplitudeCentsHalfPeakToPeak": [25, 80],
     "blueMinQuality": 80
    }
   },
   "attack": {
    "goldDamageKnots": [
     [20, 37],
     [49, 79],
     [50, 81],
     [74, 125],
     [75, 127],
     [99, 178],
     [100, 180]
    ],
    "blueDamageMultiplier": 0.55,
    "blueSmallEnemyMinDamage": 25,
    "tiers": [
     { "minEnergy": 20, "range": 0.65, "blueHits": 3 },
     { "minEnergy": 50, "range": 0.85, "blueHits": 5 },
     { "minEnergy": 75, "range": 1, "blueHits": 7 },
     { "minEnergy": 100, "range": 1, "blueHits": 9 }
    ]
   },
   "vibrato": {
    "weights": { "regularity": 35, "center": 30, "amplitudeStability": 20, "rate": 15 },
    "initialCenterGuideSeconds": 0.5,
    "analysisWindowSeconds": [1, 2.2],
    "scoreProposal": { "regularityCvZeroScore": 0.35, "amplitudeCvZeroScore": 0.6, "centerScoreZeroAtToleranceMultiple": 2, "rateScoreInsideRange": 100, "rateScoreOutsideRange": 0 }
   },
   "enemies": {
    "wisp": { "hp": 25, "contactDamage": 5, "speedMultiplier": 1, "baseTravelSeconds": 12 },
    "swift": { "hp": 20, "contactDamage": 8, "speedMultiplier": 1.6, "baseTravelSeconds": 12 },
    "armored": { "hp": 75, "contactDamage": 12, "speedMultiplier": 0.8, "baseTravelSeconds": 12 },
    "giant": { "hp": 140, "contactDamage": 20, "speedMultiplier": 0.6, "baseTravelSeconds": 12 },
    "boss": { "hp": 320, "contactDamage": 30, "speedMultiplier": 0.65, "baseTravelSeconds": 12 }
   },
   "waves": [
    {
     "wave": 1,
     "counts": { "wisp": 8, "swift": 0, "armored": 0, "giant": 0, "boss": 0 },
     "spawnIntervalSeconds": 1.6
    },
    {
     "wave": 2,
     "counts": { "wisp": 10, "swift": 4, "armored": 0, "giant": 0, "boss": 0 },
     "spawnIntervalSeconds": 1.4
    },
    {
     "wave": 3,
     "counts": { "wisp": 12, "swift": 5, "armored": 3, "giant": 0, "boss": 0 },
     "spawnIntervalSeconds": 1.25
    },
    {
     "wave": 4,
     "counts": { "wisp": 14, "swift": 6, "armored": 4, "giant": 2, "boss": 0 },
     "spawnIntervalSeconds": 1.1
    },
    {
     "wave": 5,
     "counts": { "wisp": 16, "swift": 8, "armored": 5, "giant": 3, "boss": 1 },
     "spawnIntervalSeconds": 1.0
    }
   ],
   "analysis": { "pitchRangeHz": [60, 1000], "confidenceThresholdProposal": 0.8, "frameMs": [40, 60], "hopMs": 10, "goldGraphWindowSeconds": 6, "blueGraphWindowSeconds": 2, "goldGraphRangeCents": 250, "blueGraphRangeCents": 200, "graphRefreshHz": [30, 60] },
   "red": {
    "enabled": true,
    "pulsesRequired": 3,
    "pulseSeconds": [0.15, 0.45],
    "minUsableVowelSeconds": 0.15,
    "trimBoundaryMsProposal": 30,
    "analysisWindowSeconds": [0.2, 0.35],
    "hopMs": 50,
    "pulseDamage": [25, 35, 0],
    "pulseRange": 0.65,
    "beamDamagePerSecondRange": [35, 70],
    "beamDamageTickSeconds": 0.2,
    "beamRange": 1,
    "qualityWeights": { "timbreSimilarity": 60, "periodicityConsistency": 25, "pitch": 15 },
    "intentionalSilencePenalty": false,
    "autoFire": true,
    "difficulty": {
     "easy": { "pitchToleranceCents": 50, "pulseGapSeconds": [0.1, 0.9], "connectGapSeconds": [0.1, 1.2], "beamMaxSeconds": 2 },
     "normal": { "pitchToleranceCents": 35, "pulseGapSeconds": [0.1, 0.7], "connectGapSeconds": [0.1, 0.9], "beamMaxSeconds": 3 },
     "hard": { "pitchToleranceCents": 25, "pulseGapSeconds": [0.1, 0.55], "connectGapSeconds": [0.1, 0.75], "beamMaxSeconds": 4 }
    }
   },
   "white": { "enabled": false, "status": "unapproved_draft" }
  };
  const tune = {
    analysis: { hopMs: 20, winMs: 43, gateOff: .55, minGate: .003, staleMs: 700, lagMs: 260, resumeIgnoreMs: 120 },   // hop 10ms 제안 → 20ms(폰 계산량, 비브라토 8Hz도 한 주기 6점)
    calib: { needVoicedSeconds: 1.2, maxSpreadSemitones: 1.2, timeoutSeconds: 20 },
    voice: { confirmMs: 80, goldSmoothMs: 120 },   // 무음 뒤 이만큼 이어져야 '다시 소리 냄'으로 봄(한 장면 잡음이 무음 유예를 되돌리지 않게)
    /* 청룡 (12/14 사용자) 제시음 두 개를 오감: 난이도마다 반음·2·3·4반음(width), 빨리 오갈수록 빨리 참(rateRef Hz일 때 1배, rateMul 범위) */
    blue: { width: { easy: 1, normal: 2, hard: 3, master: 4 }, rateHz: [1.5, 10], rateRef: 5, rateMul: [.3, 2], fitMul: [.4, 1.3], minCycles: 2, minQuality: { easy: 50, normal: 55, hard: 60, master: 60 }, ampRatio: [.4, 1.6], centerTol: [30, 35], reach: [35, 15],
      slowdownFloor: .75, maxGapRatio: .12, straightMaxCents: 12, centerSeconds: .6, detectHz: [1.5, 12] },
    red: { segmentCloseSeconds: .1, pulseSlackSeconds: [.07, .1], connectConfirmSeconds: .3, beamPitchOffMultiplier: .5, failsBeforeRest: 3, waitHintSeconds: 4,
      spreadFloor: { cpp: 2.2, hnr: 2.5, tilt: 4, h1h2: 4 }, zeroAtSpreads: 4, minFeatureSeconds: .09, minPulseSeconds: .1, minReliable: 2, clipRatio: .004, minSnr: 2.2, refSemitones: 2, warnBelow: 65,
      firmHnr: [9, 18], firmBand: [5, 18], firmPass: { easy: .3, normal: .4, hard: .5 }, firmWarn: .5, firmWeight: .7 },
    attack: { windup: .05, startDelay: .1, travel: .5, blueGap: .045, pulseDelay: .06, pulseTravel: .3 },
    boss: { knockbackTo: .5 },
    release: { auto: true, quietSeconds: .08, maxSeconds: .25, drop: .2, peakFade: .5 },   // (12/13 사용자 '유지하다 멈추면 자동 발사') 20% 이상이면 소리를 멈추면 발사 · (12/14 사용자 '지체 없이 바로') 조용해진 게 분명하면 0.08초, 음만 놓친 듯하면 0.25초까지 기다림
    range: { lift: [[45, 5], [50, 4], [57, 3], [62, 2]], down: 2, up: 7 },   // 편한 음(말하듯 낸 소리)은 대개 자기 음역의 아래쪽 → 낮을수록 조금 더 올려 제시. [이 음 이하, 올릴 반음]
    prompt: { toneSeconds: 1.8, againSeconds: 1.4, countStep: .45, jump: .15, jumpStop: .12 },
    records: { keep: 60 }
  };
  const freeze = (o) => { Object.values(o).forEach((v) => { if (v && typeof v === "object") freeze(v); }); return Object.freeze(o); };
  VD.config = freeze(Object.assign({}, balance, { tune, difficulty: Object.assign({}, balance.difficulty, { master: Object.assign({}, balance.difficulty.hard) }) }));   // 달인 = 청룡 4반음용(몬스터는 어려움과 같음)
  VD.VERSION = "1.1.0";
  VD.DIFFS = [["easy", "쉬움"], ["normal", "보통"], ["hard", "어려움"], ["master", "달인"]];
  VD.ENEMY_NAME = { wisp: "먹구름 요괴", swift: "질풍 요괴", armored: "흑갑 요괴", giant: "거대 마령", boss: "암흑룡" };
})(typeof window !== "undefined" ? window : this);
