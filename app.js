const canvas = document.getElementById("court-canvas");
const ctx = canvas.getContext("2d");

const powerFill = document.getElementById("power-fill");
const shootBtn = document.getElementById("shoot-btn");
const resetBtn = document.getElementById("reset-btn");

// ==============================
// 1. 遊戲模式系統
// ==============================

let currentMode = "time";
let gameStarted = false;

let remainingTime = 30;
let missCount = 0;
let gameTimer = null;

const modeName = document.getElementById("mode-name");
const gameTimerText = document.getElementById("game-timer");
const missCountText = document.getElementById("miss-count");
const startGameBtn = document.getElementById("start-game-btn");

const modes = {
  time: {
    name: "30 SEC",
    time: 30,
    maxMiss: Infinity
  },

  free: {
    name: "FREE PLAY",
    time: Infinity,
    maxMiss: Infinity
  },

  three: {
    name: "3 POINT",
    time: Infinity,
    maxMiss: 3
  },

  endless: {
    name: "ENDLESS",
    time: Infinity,
    maxMiss: 3
  }
};

// 選擇模式
document.querySelectorAll(".mode-card").forEach(card => {

  card.addEventListener("click", () => {

    if (gameStarted) return;

    document.querySelectorAll(".mode-card")
      .forEach(item => item.classList.remove("active"));

    card.classList.add("active");

    currentMode = card.dataset.mode;

    remainingTime = modes[currentMode].time;
    missCount = 0;

    updateGameStatus();

  });

});

// 更新模式資訊
function updateGameStatus() {

  modeName.textContent =
    "目前模式：" + modes[currentMode].name;

  if (currentMode === "time") {

    gameTimerText.textContent =
      "剩餘時間：" + remainingTime + " 秒";

  } else {

    gameTimerText.textContent = "不限時間";

  }

  if (
    currentMode === "endless" ||
    currentMode === "three"
  ) {

    missCountText.textContent =
      `失手次數：${missCount} / 3`;

  } else {

    missCountText.textContent =
      `失手次數：${missCount}`;

  }

}

// ==============================
// 2. 開始遊戲
// ==============================

startGameBtn.addEventListener("click", () => {

  if (gameStarted) {

    endGame("玩家手動結束遊戲");

    return;

  }

  startGame();

});

function startGame() {

  clearInterval(gameTimer);

  gameStarted = true;

  remainingTime = modes[currentMode].time;

  missCount = 0;

  // 重設本局資料
  resetGameData();

  // 清除舊球
  game.ball = null;

  game.charging = false;

  game.power = 0;

  powerFill.style.width = "0%";

  game.statusText = "遊戲開始！準備投籃！";

  // 鎖定模式按鈕
  document.querySelectorAll(".mode-card")
    .forEach(card => card.disabled = true);

  // 開放投籃
  shootBtn.disabled = false;

  startGameBtn.textContent = "⏹ 結束遊戲";

  updateGameStatus();

  pushEvent(
    `${getNickname()} 開始 ${modes[currentMode].name} 模式`
  );

  renderScoreAndLogs();

  // 30 秒倒數
  if (currentMode === "time") {

    gameTimer = setInterval(() => {

      remainingTime--;

      updateGameStatus();

      if (remainingTime <= 0) {

        remainingTime = 0;

        endGame("時間到！");

      }

    }, 1000);

  }

}

// ==============================
// 3. 重設遊戲資料
// ==============================

function resetGameData() {

  clearInterval(gameTimer);

  // 個人統計
  totalShots = 0;
  madeShots = 0;
  missedShots = 0;

  currentStreak = 0;
  bestStreak = 0;

  // 主客場比分
  state.homeScore = 0;
  state.guestScore = 0;

  // 事件紀錄
  state.events = [];

  // COMBO
  comboCountElement.textContent = "0 COMBO";

  comboMessageElement.textContent =
    "開始你的連續得分吧！";

  // 投籃評價
  shotResultElement.textContent = "等待投籃...";

  updateStats();

  updateGameStatus();

  renderScoreAndLogs();

}

// ==============================
// 4. 投籃命中與失手
// ==============================

// 投籃失手
function onShotMiss() {

  if (!gameStarted) return;

  missCount++;

  updateGameStatus();

  pushEvent(
    `${getNickname()} 投籃失手（${missCount} 次）`
  );

  renderScoreAndLogs();

  // 三分挑戰及無盡模式
  if (
    modes[currentMode].maxMiss !== Infinity &&
    missCount >= modes[currentMode].maxMiss
  ) {

    endGame("失手 3 次，挑戰結束！");

  }

}

// 投籃命中
function onShotMade() {

  if (!gameStarted) return;

  updateGameStatus();

}

// ==============================
// 5. 結束遊戲
// ==============================

function endGame(reason = "遊戲結束！") {

  if (!gameStarted) return;

  gameStarted = false;

  clearInterval(gameTimer);

  // 停止蓄力
  game.charging = false;

  game.power = 0;

  powerFill.style.width = "0%";

  // 清除還在移動的球
  game.ball = null;

  // 解鎖模式
  document.querySelectorAll(".mode-card")
    .forEach(card => card.disabled = false);

  // 停止投籃
  shootBtn.disabled = true;

  startGameBtn.textContent = "🔄 重新開始";

  game.statusText = "遊戲結束！";

  updateGameStatus();

  // 計算玩家得分
  const score =
    getTeam() === "home"
      ? state.homeScore
      : state.guestScore;

  const rate = totalShots === 0
    ? 0
    : (madeShots / totalShots * 100).toFixed(1);

  const result =
    `🏀 ${reason}\n\n` +
    `玩家：${getNickname()}\n` +
    `遊戲模式：${modes[currentMode].name}\n` +
    `本隊得分：${score}\n\n` +
    `總投籃數：${totalShots}\n` +
    `命中數：${madeShots}\n` +
    `失手數：${missedShots}\n` +
    `命中率：${rate}%\n` +
    `最高連續命中：${bestStreak}`;

  pushEvent(`${getNickname()} 結束遊戲：${reason}`);

  renderScoreAndLogs();

  alert(result);

}

// ==============================
// 6. 個人數據統計
// ==============================

let totalShots = 0;
let madeShots = 0;
let missedShots = 0;

let currentStreak = 0;
let bestStreak = 0;

// COMBO 元素
const comboCountElement =
  document.getElementById("combo-count");

const comboMessageElement =
  document.getElementById("combo-message");

const comboCard =
  document.querySelector(".combo-card");

// 投籃評價
const shotResultElement =
  document.getElementById("shot-result");

// ==============================
// 7. 遊戲基本資料
// ==============================

const state = {
  homeScore: 0,
  guestScore: 0,
  events: []
};

const game = {
  charging: false,
  power: 0,
  chargeDir: 1,
  ball: null,
  statusText: "請先開始遊戲！"
};

const hoop = {
  x: 425,
  y: 125,
  rimWidth: 44
};

// 玩家暱稱
function getNickname() {

  const val =
    document.getElementById("nickname").value.trim();

  return val || "小籃球手";

}

// 玩家陣營
function getTeam() {

  return document.getElementById("team-select").value;

}

function getTeamLabel(team) {

  return team === "home"
    ? "主場 Q-TEAM"
    : "客場 HOOP-STAR";

}

// ==============================
// 8. 事件紀錄與比分
// ==============================

function pushEvent(text) {

  const time = new Date().toLocaleTimeString("zh-TW", {
    hour12: false
  });

  state.events.unshift(`[${time}] ${text}`);

  state.events = state.events.slice(0, 30);

}

function applyScore(team, points, playerName, note) {

  if (team === "home") {

    state.homeScore += points;

  } else {

    state.guestScore += points;

  }

  pushEvent(
    `${playerName} 幫【${getTeamLabel(team)}】${note}（+${points}分）`
  );

  renderScoreAndLogs();

}

function resetScores() {

  state.homeScore = 0;
  state.guestScore = 0;

  pushEvent(`${getNickname()} 重設了本場比分`);

  renderScoreAndLogs();

}

function renderScoreAndLogs() {

  document.getElementById("home-score").textContent =
    state.homeScore;

  document.getElementById("guest-score").textContent =
    state.guestScore;

  const list = document.getElementById("event-list");

  list.innerHTML = "";

  state.events.forEach(item => {

    const li = document.createElement("li");

    li.textContent = item;

    list.appendChild(li);

  });

}

// ==============================
// 9. 投籃評價系統
// ==============================

function getShotRating(power) {

  if (power >= 65 && power <= 75) {

    return {
      name: "PERFECT",
      chance: 1.0
    };

  }

  if (
    (power >= 55 && power < 65) ||
    (power > 75 && power <= 85)
  ) {

    return {
      name: "GOOD",
      chance: 0.7
    };

  }

  if (
    (power >= 35 && power < 55) ||
    (power > 85 && power <= 95)
  ) {

    return {
      name: "NORMAL",
      chance: 0.4
    };

  }

  return {
    name: "MISS",
    chance: 0
  };

}

function showShotResult(rating, isGoal) {

  if (isGoal) {

    shotResultElement.textContent =
      `🏀 ${rating}！投籃命中！`;

  } else {

    shotResultElement.textContent =
      `❌ ${rating}！投籃未命中！`;

  }

}

// ==============================
// 10. COMBO 連續命中
// ==============================

function updateCombo(isGoal) {

  if (isGoal) {

    currentStreak++;

    comboCountElement.textContent =
      currentStreak + " COMBO";

    if (currentStreak === 3) {

      comboMessageElement.textContent =
        "🔥 NICE SHOT！連續命中 3 球！";

    } else if (currentStreak === 5) {

      comboMessageElement.textContent =
        "🔥 ON FIRE！！連續命中 5 球！";

    } else if (currentStreak === 10) {

      comboMessageElement.textContent =
        "🏆 UNSTOPPABLE！！！連續命中 10 球！";

    } else if (currentStreak > 10) {

      comboMessageElement.textContent =
        `🔥 無人能擋！${currentStreak} 連擊！`;

    } else {

      comboMessageElement.textContent =
        "繼續保持！下一球再接再厲！";

    }

    if (comboCard) {

      comboCard.classList.remove("combo-active");

      void comboCard.offsetWidth;

      comboCard.classList.add("combo-active");

    }

  } else {

    currentStreak = 0;

    comboCountElement.textContent = "0 COMBO";

    comboMessageElement.textContent =
      "連續命中中斷，再接再厲！";

  }

  if (currentStreak > bestStreak) {

    bestStreak = currentStreak;

  }

}

// ==============================
// 11. 個人數據統計
// ==============================

function updateStats() {

  const rate = totalShots === 0
    ? 0
    : (madeShots / totalShots) * 100;

  document.getElementById("total-shots").textContent =
    totalShots;

  document.getElementById("made-shots").textContent =
    madeShots;

  document.getElementById("missed-shots").textContent =
    missedShots;

  document.getElementById("shooting-rate").textContent =
    rate.toFixed(1) + "%";

  document.getElementById("best-streak").textContent =
    bestStreak;

}

function recordShot(isGoal, rating) {

  totalShots++;

  if (isGoal) {

    madeShots++;

  } else {

    missedShots++;

  }

  updateCombo(isGoal);

  updateStats();

  showShotResult(rating, isGoal);

}

// ==============================
// 12. 蓄力投籃系統
// ==============================

function startCharge() {

  if (!gameStarted) return;

  if (game.ball && game.ball.active) return;

  if (game.charging) return;

  game.charging = true;

  game.power = 0;

  game.chargeDir = 1;

  game.statusText = "蓄力中...";

}

function releaseShot() {

  if (!gameStarted) return;

  if (!game.charging) return;

  game.charging = false;

  const team = getTeam();

  const player = getNickname();

  const powerRatio = game.power / 100;

  const rating = getShotRating(game.power);

  const willScore =
    Math.random() < rating.chance;

  const vx = 5.2 + powerRatio * 4.2;

  const vy = -(7.8 + powerRatio * 4.5);

  // 三分模式固定 3 分
  const points =
    currentMode === "three"
      ? 3
      : game.power >= 75 ? 3 : 2;

  game.ball = {

    x: 95,
    y: 235,

    vx,
    vy,

    active: true,
    resolved: false,
    scored: false,

    willScore,
    rating: rating.name,

    team,
    player,
    points

  };

  game.statusText = `${player} 出手！`;

  game.power = 0;

  powerFill.style.width = "0%";

}

// ==============================
// 13. 投籃結果判定
// ==============================

function finishShot(ball, isGoal) {

  if (ball.resolved) return;

  ball.resolved = true;

  // 個人統計與 COMBO
  recordShot(isGoal, ball.rating);

  if (isGoal) {

    ball.scored = true;

    game.statusText =
      `刷！${ball.player} 投進了！`;

    // 更新比分
    applyScore(
      ball.team,
      ball.points,
      ball.player,
      ball.points === 3
        ? "投進三分球"
        : "漂亮跳投命中"
    );

    onShotMade();

  } else {

    game.statusText = "框出！差一點就進了";

    pushEvent(
      `${ball.player} 幫【${getTeamLabel(ball.team)}】出手未中`
    );

    renderScoreAndLogs();

    onShotMiss();

  }

}

// ==============================
// 14. Q版球員
// ==============================

function drawMiniPlayer(x, y, team) {

  const jerseyColor =
    team === "home" ? "#ff7675" : "#74b9ff";

  ctx.save();

  ctx.translate(x, y);

  ctx.fillStyle = jerseyColor;

  ctx.strokeStyle = "#262b3d";

  ctx.lineWidth = 2.5;

  // 身體
  ctx.beginPath();

  ctx.roundRect(-12, 8, 24, 22, 8);

  ctx.fill();

  ctx.stroke();

  // 頭部
  ctx.fillStyle = "#ffeaa7";

  ctx.beginPath();

  ctx.arc(0, -4, 13, 0, Math.PI * 2);

  ctx.fill();

  ctx.stroke();

  // 眼睛
  ctx.fillStyle = "#262b3d";

  ctx.beginPath();

  ctx.arc(-4, -6, 2, 0, Math.PI * 2);

  ctx.arc(4, -6, 2, 0, Math.PI * 2);

  ctx.fill();

  // 微笑
  ctx.beginPath();

  ctx.arc(0, -2, 5, 0.15 * Math.PI, 0.85 * Math.PI);

  ctx.stroke();

  ctx.restore();

}

// ==============================
// 15. 籃球場與籃框
// ==============================

function drawCourtAndHoop() {

  ctx.clearRect(0, 0, canvas.width, canvas.height);

  ctx.strokeStyle = "rgba(38, 43, 61, 0.25)";

  ctx.lineWidth = 2;

  ctx.beginPath();

  ctx.moveTo(0, 275);

  ctx.lineTo(canvas.width, 275);

  ctx.stroke();

  // 籃板
  ctx.fillStyle = "#ffffff";

  ctx.strokeStyle = "#262b3d";

  ctx.lineWidth = 3;

  ctx.fillRect(
    hoop.x + 20,
    hoop.y - 52,
    10,
    62
  );

  ctx.strokeRect(
    hoop.x + 20,
    hoop.y - 52,
    10,
    62
  );

  // 籃網
  ctx.strokeStyle = "#636e72";

  ctx.lineWidth = 1.5;

  for (let i = -16; i <= 16; i += 8) {

    ctx.beginPath();

    ctx.moveTo(hoop.x + i, hoop.y + 2);

    ctx.lineTo(hoop.x + i * 0.65, hoop.y + 26);

    ctx.stroke();

  }

  // 籃框
  ctx.strokeStyle = "#e17055";

  ctx.lineWidth = 4;

  ctx.beginPath();

  ctx.moveTo(
    hoop.x - hoop.rimWidth / 2,
    hoop.y
  );

  ctx.lineTo(hoop.x + 20, hoop.y);

  ctx.stroke();

  // Q版球員
  drawMiniPlayer(75, 240, getTeam());

  // 提示文字
  ctx.fillStyle = "#262b3d";

  ctx.font = "bold 14px sans-serif";

  ctx.fillText(game.statusText, 16, 26);

}

// ==============================
// 16. 籃球繪製
// ==============================

function drawBall(x, y) {

  ctx.save();

  ctx.translate(x, y);

  ctx.fillStyle = "#ff9f43";

  ctx.strokeStyle = "#262b3d";

  ctx.lineWidth = 2.5;

  ctx.beginPath();

  ctx.arc(0, 0, 11, 0, Math.PI * 2);

  ctx.fill();

  ctx.stroke();

  ctx.beginPath();

  ctx.moveTo(-11, 0);

  ctx.lineTo(11, 0);

  ctx.stroke();

  ctx.restore();

}

// ==============================
// 17. 遊戲更新與動畫
// ==============================

function update() {

  // 蓄力條
  if (game.charging) {

    game.power += game.chargeDir * 2.4;

    if (game.power >= 100) {

      game.power = 100;

      game.chargeDir = -1;

    } else if (game.power <= 0) {

      game.power = 0;

      game.chargeDir = 1;

    }

    powerFill.style.width =
      `${game.power}%`;

  }

  drawCourtAndHoop();

  if (game.ball && game.ball.active) {

    const b = game.ball;

    b.x += b.vx;

    b.y += b.vy;

    b.vy += 0.34;

    // 籃板碰撞
    const backboard = {
      x: hoop.x + 20,
      y: hoop.y - 52,
      width: 10,
      height: 62
    };

    if (
      b.x + 11 >= backboard.x &&
      b.x - 11 <= backboard.x + backboard.width &&
      b.y + 11 >= backboard.y &&
      b.y - 11 <= backboard.y + backboard.height &&
      b.vx > 0
    ) {

      b.x = backboard.x - 11;

      b.vx = -Math.abs(b.vx) * 0.65;

      b.vy *= 0.8;

      game.statusText = "碰到籃板！反彈！";

    }

    // 籃框判定
    if (
      !b.resolved &&
      Math.abs(b.x - (hoop.x - 8)) < 18 &&
      Math.abs(b.y - hoop.y) < 16
    ) {

      if (b.willScore) {

        b.x = hoop.x - 8;

        b.vx = 0.4;

        b.vy = 2.5;

        finishShot(b, true);

      } else {

        b.vx = -Math.abs(b.vx) * 0.55;

        b.vy = -2.2;

        finishShot(b, false);

      }

    }

    drawBall(b.x, b.y);

    // 球離開畫面
    if (
      b.y > canvas.height + 20 ||
      b.x > canvas.width + 20 ||
      b.x < -20
    ) {

      if (!b.resolved) {

        finishShot(b, false);

      }

      b.active = false;

      game.statusText = "準備下一次出手！";

    }

  }

  requestAnimationFrame(update);

}

// ==============================
// 18. 操作控制
// ==============================

// 滑鼠與手機觸控
shootBtn.addEventListener("pointerdown", (e) => {

  e.preventDefault();

  startCharge();

});

window.addEventListener("pointerup", releaseShot);

window.addEventListener("pointercancel", releaseShot);

// 空白鍵蓄力
window.addEventListener("keydown", (e) => {

  const tag = document.activeElement.tagName;

  if (
    e.code === "Space" &&
    tag !== "INPUT" &&
    tag !== "SELECT" &&
    tag !== "TEXTAREA"
  ) {

    e.preventDefault();

    if (!e.repeat) {

      startCharge();

    }

  }

});

window.addEventListener("keyup", (e) => {

  if (e.code === "Space") {

    e.preventDefault();

    releaseShot();

  }

});

// 重設比分
resetBtn.addEventListener("click", resetScores);

// ==============================
// 19. 初始化
// ==============================

updateStats();

renderScoreAndLogs();

updateGameStatus();

shootBtn.disabled = true;

update();