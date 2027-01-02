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
     "counts": { "wisp": 10, "swift": 4, "armored": 2, "giant": 0, "boss": 0 },
     "spawnIntervalSeconds": 1.4
    },
    {
     "wave": 3,
     "counts": { "wisp": 12, "swift": 6, "armored": 4, "giant": 2, "boss": 1 },
     "spawnIntervalSeconds": 1.1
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
    analysis: { hopMs: 20, nowMs: 26, winMs: 43, gateOff: .55, minGate: .003, staleMs: 700, lagMs: 260, resumeIgnoreMs: 120 },   // hop 10ms 제안 → 20ms(폰 계산량, 비브라토 8Hz도 한 주기 6점)
    voice: { confirmMs: 80, goldSmoothMs: 120 },   // 무음 뒤 이만큼 이어져야 '다시 소리 냄'으로 봄(한 장면 잡음이 무음 유예를 되돌리지 않게)
    /* 청룡 (12/14 사용자) 제시음 두 개를 오감.
       (12/18 사용자 '기본 난이도는 금룡·적룡처럼, 음폭 차이는 적절히 녹여') 난이도의 뼈대 = 요괴 수·걸음·맷집·판정(tolMul, minQuality). 음폭(width, 반음 수)은 두 단계마다 한 칸쯤만 넓어지고, 새로 넓어진 만큼 충전을 거들어 줌(widthEase: 반음 하나에 +6%, 빠르기 기준도 폭만큼 낮춤) */
    blue: { width: { easy: 1, normal: 1, hard: 2, master: 4, legend: 2, myth: 3, beyond: 4 }, widthEase: .06, tough: { normal: 1.15, hard: 1.45, master: 1.45, legend: 1.95, myth: 2, beyond: 2.1 }, tolMul: { hard: .95, legend: .88, myth: .82, beyond: .76 }, rateHz: [1.2, 10], rateRef: 5, rateMul: [.75, 1.1], ratePow: .3, evenMul: [.2, 1.2], fitMul: [.4, 1.15], minCycles: 2, minQuality: { easy: 50, normal: 54, hard: 57, master: 60, legend: 59, myth: 61, beyond: 62 }, ampRatio: [.4, 1.6], centerTol: [30, 35], reach: [35, 15],
      slowdownFloor: .75, maxGapRatio: .12, straightMaxCents: 12, centerSeconds: .6, detectHz: [1.2, 12] },
    /* ↑ (12/18 사용자 '주기가 느려도 차오르게 · 속도보다 위 음과 아래 음을 균일하게 오가는 것이 더 중요') 예전엔 빠르기가 0.3~2배로 가장 컸음 → 고르기(evenMul: 한 번 한 번의 길이와 폭이 얼마나 같은가) 0.2~1.2배, 두 음에 정확히 닿기(fitMul) 0.4~1.15배, 빠르기는 0.75~1.1배로 거의 덤 */
    // 적룡 여섯 난이도의 일반 요괴·보스 체력만 이전의 1.5배로 조정. 발성 간격과 이동 속도는 유지.
    red: { segmentCloseSeconds: .1, pulseSlackSeconds: [.07, .1], connectConfirmSeconds: .3, beamPitchOffMultiplier: .8, waitHintSeconds: 4,
      spreadFloor: { hi: 2.5, band: 2.5, tilt: 4, h1h2: 4 }, zeroAtSpreads: 4, minFeatureSeconds: .09, minPulseSeconds: .1, minReliable: 2, clipRatio: .004, minSnr: 2.2, refSemitones: 2, warnBelow: 65,
      
      /* (12/14 사용자 '단단한 톤 감지를 올려야') 실제 가수가 숨 섞어 부른 모음 1,620개 ↔ 또렷·단단하게 부른 모음으로 맞춤. 예전 식은 숨 섞인 소리를 68~82% 통과시킴 → 배음 또렷함(CPP)을 주로 봄: 쉬움·보통·어려움에서 숨 섞인 소리 통과 약 37·28·18% */
      firmHi: [-2, 12],   // (12/18) 단단함 = 2~5kHz 띠의 또렷함(dB) 범위. 가수 모음 544개 × 방 다섯(조용·거실·욕실 울림·룸톤)으로 잰 값
      
      /* (12/18 사용자 '유저마다 기본적으로 가진 성대의 단단함 차이가 있으니 다른 방식으로 난이도를') 단단함은 남과 비교하지 않고 이 판에서 낸 자기 짧은 소리와 비교. 최근 firmKeep개 중 위쪽(firmTop) 값 = 내 단단함, 그 firmOwn배 아래면 공기가 샌 소리. 처음 firmLearn번은 배우기만 하고 안 거름. 모든 난이도가 같음.
         (12/18 사용자 '처음부터 숨 섞어 부르는 경우도 걸러줘') firmAir = 누구에게나 숨 섞인 소리로 보는 바닥선(최근 2~5소리의 평균). 길게 내는 불꽃은 firmBeam 사이에서 점점 약해짐(가장 약할 때 firmWeak배). 타고난 부드러운 목소리는 안 걸리게 낮게 잡음
         (12/18 사용자 '적룡 숨 섞인 소리도 더 잘 걸러줘') 방금 두 소리의 평균이 내 소리의 firmPair 아래로 내려가거나(한 번 흔들린 건 봐줌) 혼자 firmOwn 아래면 공기가 샌 소리. 가수 '아' 556개: 숨 섞인 소리 통과 48·65·40% → 16·47·6%, 또렷한 소리 97·93·99% → 92·88·94%(판정만 계산). 세 번째는 받아 주는 규칙까지 넣은 실제 흐름: 숨 84·74·61 → 42·60·31%, 또렷 100·95·98 → 95·91·96%
         (12/18 사용자 녹음) 바르게 낸 “아!” 15번도 자기 위쪽 값의 0.3배까지 흔들려서 firmOwn .6 → .25(숨 섞인 소리는 0.1배 안팎이라 그대로 걸러짐)
         난이도 = 길게 이을수록 세지는 불꽃(beamRamp초에 걸쳐 rampFrom→1) · 요괴 */
      firmOwn: .1, firmPair: .4, firmNear: 2, firmAir: .2, firmAirNow: .4, firmLate: [2, 5], firmBeam: [.1, .4], firmWeak: .35, firmWarn: .3, firmLearn: 3, firmKeep: 24, firmTop: .75, firmTip: .25, rampFrom: .5, walk: .9, tough: { easy: 1.5, normal: 1.8, hard: 2.1, legend: 2.7, myth: 3.3, beyond: 4.05 }, easeAfter: 2, easeCents: 250, loudOver: 1.7,   // walk 요괴 걸음(모든 난이도) · tough 요괴 맷집(높을수록 같은 톤으로 더 길게 이어야 이김) · easeAfter번 이어서 못 세면 다음은 넉넉히 세어 줌(크게 내려고 애쓰지 않게) · loudOver 자기 처음 크기의 이 배를 넘으면 '편한 크기로' 안내(세기에는 이득 없음)
      hissRatio: .35,
      ear: { hz: [50, 1000], conf: .6, near: .12, sub: 2.5, subKeep: 3, subUp: .75, sure: .6, hold: .25, fade: .5, back: .12, minVoiced: 2, holdMax: .3 } },   // 짧은 “아!”를 알아듣는 귀(voice.js shortEar). hold 방금 크기의 이 비율까지는 이어진 소리 · holdMax 음을 놓친 채 크기만으로 이어 줄 최대 시간(초)
    /* (12/15 사용자 '난이도 추천대로 몬스터 몰려오는 양으로') 난이도 = 한꺼번에 몰려오는 양. count 전체 수 배율 · by 여럿을 한 번에 맞히는 용(청룡·적룡)은 더 많이 · pack 한 떼의 수[첫 웨이브, 최대] · stagger 같은 떼 안의 간격(초) · most 청룡·적룡이 한 번에 맞히는 수(앞에 온 것부터. 화면 전체를 맞히면 몰려와도 어려워지지 않음)
       ease = 대신 음정 허용 폭·충전 시간·걸음 속도의 차이를 줄인 값(개발 패키지 balance 위에 덮음). 모의 선수 세 명(초보·보통·잘함)으로 맞춘 시작값 */
    swarm: { screen: 8, stagger: .35, most: { blue: 6, red: 4 }, easy: { count: .8, pack: [1, 2] }, normal: { count: 1.2, by: { blue: 1.3, red: 1.3 }, pack: [2, 4] }, hard: { count: 1.7, by: { blue: 1.5, red: 1.5 }, pack: [4, 6] }, master: { count: 1.7, by: { blue: 1.5, red: 1.5 }, pack: [4, 6] },
      legend: { count: 1.9, by: { blue: 1.5, red: 1.5 }, pack: [4, 7] }, myth: { count: 2.1, by: { blue: 1.5, red: 1.5 }, pack: [5, 7] }, beyond: { count: 2.3, by: { blue: 1.5, red: 1.5 }, pack: [5, 8] } },
    /* (12/18 사용자 '금룡 적룡의 난이도를 스페이스소닉처럼 분화') 쉬움·보통·어려움 위에 전설·신화·초월. 어려움을 바탕으로 더 빠르고(speed) 단단하고(hp) 판정이 좁아짐(금룡 음정 폭 · 적룡 단단함). 앞 단계를 이기면 다음이 열림. 실제로 불러 본 값이 아닌 시작값 */
    above: { legend: { blueChargeSecondsAfterDetection: 3.4, goldToleranceCents: 30, enemySpeedMultiplier: 1.22 }, myth: { blueChargeSecondsAfterDetection: 3.8, goldToleranceCents: 25, enemySpeedMultiplier: 1.29 }, beyond: { blueChargeSecondsAfterDetection: 4, goldToleranceCents: 20, enemySpeedMultiplier: 1.36 } }, tough: { legend: 1.1, myth: 1.2, beyond: 1.3 },
    /* (12/18 사용자 '한 판 더 다음에는 다음 스테이지') 이기면 다음 스테이지: 요괴 수 +12% · 걸음 +6% · 보스 체력 +20%씩, 끝없이 세지지는 않게 [더하는 비율, 최대 배율] */
    stage: { count: [.12, 1.8], speed: [.06, 1.5], bossHp: [.2, 3] },
    ease: { easy: {}, normal: { goldToleranceCents: 40 }, hard: { goldToleranceCents: 35, goldChargeSeconds: 9, enemySpeedMultiplier: 1.15 } },
    /* (12/18 사용자 '적룡 모드에서는 음정 위치는 어느 정도 봐주자 · 단단한 톤이 우선') 음정 폭을 반음 안팎으로 넓힘 */
    /* (12/18 사용자 '난이도 올라가니 인식이 잘 안돼') 소리를 알아듣는 기준은 모든 난이도가 같음.
       (12/18 사용자 '단속음을 빠르게 내는 건 역효과 · 짧은 음의 톤을 기억해 쭉 잇는 게 목적 · 목에 무리는 절대 피해야') ‘아’ 사이에는 2.5초까지 쉬어도 불씨가 안 꺼지고, 요괴 걸음은 모든 난이도가 같음(재촉하지 않음).
       난이도 = 처음 짧은 소리와 같은 톤(toneWeight 만큼 불꽃 세기에 반영)으로 길게 잇기(beamRamp·beamMax) + 요괴 수 */
    easeRed: { easy: { pitchToleranceCents: 100, pulseGapSeconds: [.1, 2.5], connectGapSeconds: [.1, 2.5], toneWeight: .15, beamRamp: 0 }, normal: { pitchToleranceCents: 100, pulseGapSeconds: [.1, 2.5], connectGapSeconds: [.1, 2.5], toneWeight: .25, beamRamp: .5 }, hard: { pitchToleranceCents: 100, pulseGapSeconds: [.1, 2.5], connectGapSeconds: [.1, 2.5], toneWeight: .35, beamRamp: 1 } },
    aboveRed: { legend: { beamMaxSeconds: 4.5, toneWeight: .45, beamRamp: 1.6 }, myth: { beamMaxSeconds: 5, toneWeight: .55, beamRamp: 2.2 }, beyond: { beamMaxSeconds: 5.5, toneWeight: .65, beamRamp: 2.8 } },
    attack: { windup: .03, startDelay: .05, travel: .42, blueGap: .045, pulseDelay: .06, pulseTravel: .3 },
    /* (12/24 사용자 '점수칸이 당연히 있어야지') 점수: 정화한 요괴마다 kill점 × 한 번에 여럿이면 +chain씩 × 난이도 배율, 이기면 win + 남은 체력 1%당 hp. 금룡은 100% 뒤 더 끌수록 그 발사의 점수 ×(최대 over.max, over.sec초) */
    score: { kill: { wisp: 100, swift: 120, armored: 200, giant: 400, boss: 1500 }, chain: .25, diff: { easy: 1, normal: 1.3, hard: 1.6, master: 1.8, legend: 2, myth: 2.5, beyond: 3 }, win: 2000, hp: 20, over: { sec: 4, max: 2 } },
    killHeal: { wisp: 1, swift: 1, armored: 2, giant: 3, boss: 0 },   // (12/24 사용자 '무찌를 때도 조금씩 체력') 두 배로 · 차는 순간 체력 막대가 초록으로 빛남   // (12/18 사용자 '몬스터를 죽일 때도 체력이 소폭 채워지게 기본으로') 물리칠 때마다 차는 체력(%)
    knock: { base: .05, perE: .1, beam: .002, stun: .3, by: { blue: .5, red: .3 } },   // (12/18 사용자 '화염을 맞고 죽지 않은 것들은 뒤로 밀려나게') 보스 말고 나머지: base + perE×(에너지/100)만큼 뒤로(화면 폭 비율), stun초 뒤 다시 전진. 적룡은 쉬지 않고, 청룡은 빨리 쏘므로 by배만
    boss: { knockbackTo: .5, push: .28, beamPush: .06, stun: 1.25, pushMax: .95, dying: 3.8 },
    goldFit: [1.4, .6],   // (12/18 사용자 '금룡도 음정 정확할수록 빨리 모이게') 딱 맞으면 1.4배, 허용 폭 끝이면 0.6배, 그 사이는 고르게
    goldHeal: 2,   // (12/18 사용자 '금룡이 여의주를 100 채우면 그 이후는 체력이 조금씩 회복') 가득 찬 채 맞는 음을 이어 가면 1초에 2%(goldFit 그대로: 딱 맞으면 2.8, 폭 끝이면 1.2)
    streak: { perSecond: .1, max: .8, grace: .15, fade: 3 },   // (12/18 사용자 '길게 유지할수록 모으는 속도에 가산점') 맞는 소리를 이어 가면 1초마다 +10%, 최대 1.8배. 0.15초 넘게 벗어나면 빠르게 줄고, 멈추면 처음부터
    release: { auto: true, fullGuard: .75, quietSeconds: .04, maxSeconds: .25, drop: .2, peakFade: .5, nowDrop: .3, nowBack: .42, nowFade: .6 },   // (12/13 사용자 '유지하다 멈추면 자동 발사') 20% 이상이면 소리를 멈추면 발사 · (12/14 사용자 '지체 없이 바로') 조용해진 게 분명하면 0.08초, 음만 놓친 듯하면 0.25초까지 기다림
    calib: { needVoicedSeconds: 1.2, maxSpreadSemitones: 1.2, timeoutSeconds: 20 },
    /* (12/14 사용자) 편한 음(말하듯 낸 소리) → 남녀 자동 판별(sexAt 이상이면 여자) → 제시음 범위. up = 편한 음에서 위로 [가장 낮은, 가장 높은] 반음, cap = 부르기 무리 없는 위쪽 끝, span = 최소 너비(편한 음이 높으면 아래로 넓힘) */
    notes: { sexAt: 54, span: 8, up: { easy: [1, 9], normal: [1, 12], hard: [0, 15], master: [0, 15], legend: [0, 15], myth: [0, 15], beyond: [0, 15] }, cap: { m: { easy: 57, normal: 60, hard: 63, master: 63, legend: 63, myth: 63, beyond: 63 }, f: { easy: 67, normal: 69, hard: 72, master: 72, legend: 72, myth: 72, beyond: 72 } } },
    prompt: { toneSeconds: 1.8, againSeconds: 1.4, jump: .15, jumpStop: .12 },
    /* (12/18 사용자가 고른 배경) 전투 배경 아홉 장. 난이도가 시작 자리(쉬움 = 첫째, 초월 = 여섯째)이고 스테이지를 이길 때마다 다음 장으로 */
    fields: ["night", "f4", "f2", "f3", "f11", "f10", "f1", "f5", "f9"],
    records: { keep: 60 }
  };
  const freeze = (o) => { Object.values(o).forEach((v) => { if (v && typeof v === "object") freeze(v); }); return Object.freeze(o); };
  const over = (o, e) => Object.fromEntries(Object.entries(o).map(([k, v]) => [k, Object.assign({}, v, e[k])])), diff = over(balance.difficulty, tune.ease), red = over(balance.red.difficulty, tune.easeRed); diff.master = Object.assign({}, diff.hard); Object.keys(tune.above).forEach((k) => { diff[k] = Object.assign({}, diff.hard, tune.above[k]); red[k] = Object.assign({}, red.hard, tune.aboveRed[k]); });   // 달인 = 청룡 4반음용(몬스터는 어려움과 같음)
  VD.config = freeze(Object.assign({}, balance, { tune, difficulty: diff, red: Object.assign({}, balance.red, { difficulty: red }) }));
  VD.VERSION = "1.3.0";
  VD.DIFFS = [["easy", "쉬움"], ["normal", "보통"], ["hard", "어려움"], ["master", "달인"], ["legend", "전설"], ["myth", "신화"], ["beyond", "초월"]];   // 순서 = 기록의 숫자(game-log.js VDIF와 같게)
  VD.diffsOf = (dg) => VD.DIFFS.filter(([k]) => k !== "master");   // (12/18 사용자) 세 용 모두 스페이스소닉처럼 여섯 단계. 달인은 예전 청룡 기록을 읽을 때만 씀
  VD.fieldOf = (diff, stage) => { const L = tune.fields, i = VD.DIFFS.filter(([k]) => k !== "master").findIndex(([k]) => k === diff); return L[(Math.max(0, i) + (stage || 1) - 1) % L.length]; };
  VD.ENEMY_NAME = { wisp: "먹구름 요괴", swift: "질풍 요괴", armored: "흑갑 요괴", giant: "거대 마령", boss: "암흑룡" };
})(typeof window !== "undefined" ? window : this);
