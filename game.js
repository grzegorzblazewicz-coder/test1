const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const scoreEl = document.getElementById('score');
const bestEl = document.getElementById('best');
const messageEl = document.getElementById('message');
const restartBtn = document.getElementById('restart');
const jumpBtn = document.getElementById('jump');

const state = {
  started: false,
  gameOver: false,
  score: 0,
  best: Number(localStorage.getItem('skate-rush-best') || 0),
  speed: 6,
  gravity: 0.72,
  frame: 0,
  spawnAt: 90,
  skater: {
    x: 120,
    y: 0,
    width: 56,
    height: 26,
    vy: 0,
    jumpForce: -14,
    onGround: true,
  },
  obstacles: [],
};

bestEl.textContent = state.best;

function groundY() {
  return canvas.height * 0.65;
}

function reset() {
  state.started = false;
  state.gameOver = false;
  state.score = 0;
  state.speed = 6;
  state.frame = 0;
  state.spawnAt = 90;
  state.obstacles = [];
  state.skater.y = groundY() - state.skater.height;
  state.skater.vy = 0;
  state.skater.onGround = true;
  scoreEl.textContent = '0';
  messageEl.textContent = 'Press Space or tap Jump to start!';
  messageEl.classList.remove('game-over');
}

function start() {
  if (!state.started && !state.gameOver) {
    state.started = true;
    messageEl.textContent = 'Shred the street!';
  }
}

function jump() {
  if (state.gameOver) return;
  start();
  if (state.skater.onGround) {
    state.skater.vy = state.skater.jumpForce;
    state.skater.onGround = false;
  }
}

function spawnObstacle() {
  const height = 32 + Math.random() * 18;
  state.obstacles.push({
    x: canvas.width + 20,
    y: groundY() - height,
    width: 26,
    height,
  });
  const minGap = Math.max(46, 98 - Math.floor(state.speed * 3.5));
  const maxGap = minGap + 55;
  state.spawnAt = state.frame + minGap + Math.floor(Math.random() * (maxGap - minGap));
}

function update() {
  if (!state.started || state.gameOver) return;

  state.frame += 1;
  state.score += 1;
  if (state.score % 450 === 0) {
    state.speed += 0.55;
  }

  const s = state.skater;
  s.vy += state.gravity;
  s.y += s.vy;
  const floor = groundY() - s.height;
  if (s.y >= floor) {
    s.y = floor;
    s.vy = 0;
    s.onGround = true;
  }

  if (state.frame >= state.spawnAt) {
    spawnObstacle();
  }

  state.obstacles.forEach((cone) => {
    cone.x -= state.speed;
  });
  state.obstacles = state.obstacles.filter((cone) => cone.x + cone.width > -20);

  for (const cone of state.obstacles) {
    if (isColliding(s, cone)) {
      endGame();
      break;
    }
  }

  scoreEl.textContent = String(Math.floor(state.score / 8));
}

function endGame() {
  state.gameOver = true;
  const shownScore = Math.floor(state.score / 8);
  if (shownScore > state.best) {
    state.best = shownScore;
    localStorage.setItem('skate-rush-best', String(state.best));
    bestEl.textContent = String(state.best);
  }
  messageEl.textContent = 'Bail! Press Restart or Space to try again.';
  messageEl.classList.add('game-over');
}

function isColliding(skater, cone) {
  const pad = 6;
  return (
    skater.x + pad < cone.x + cone.width - pad &&
    skater.x + skater.width - pad > cone.x + pad &&
    skater.y + pad < cone.y + cone.height - pad &&
    skater.y + skater.height - pad > cone.y + pad
  );
}

function drawSkater() {
  const { x, y, width, height } = state.skater;

  ctx.fillStyle = '#1f2430';
  ctx.fillRect(x, y + height - 5, width, 5);

  ctx.fillStyle = '#57d4ff';
  ctx.fillRect(x + 5, y - 14, 22, 14);

  ctx.fillStyle = '#ffd166';
  ctx.beginPath();
  ctx.arc(x + 18, y - 18, 7, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#ef476f';
  ctx.fillRect(x + 27, y + height - 2, 18, 4);

  ctx.fillStyle = '#222';
  ctx.beginPath();
  ctx.arc(x + 11, y + height + 2, 5, 0, Math.PI * 2);
  ctx.arc(x + width - 11, y + height + 2, 5, 0, Math.PI * 2);
  ctx.fill();
}

function drawObstacles() {
  ctx.fillStyle = '#ff7f50';
  state.obstacles.forEach((cone) => {
    ctx.beginPath();
    ctx.moveTo(cone.x, cone.y + cone.height);
    ctx.lineTo(cone.x + cone.width / 2, cone.y);
    ctx.lineTo(cone.x + cone.width, cone.y + cone.height);
    ctx.closePath();
    ctx.fill();

    ctx.strokeStyle = '#fff';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(cone.x + 6, cone.y + cone.height - 9);
    ctx.lineTo(cone.x + cone.width - 6, cone.y + cone.height - 9);
    ctx.stroke();
  });
}

function drawBackground() {
  const horizon = groundY();
  const t = (state.frame * state.speed) % canvas.width;

  ctx.fillStyle = '#8fd4ff';
  ctx.fillRect(0, 0, canvas.width, horizon);

  ctx.fillStyle = '#a7ddff';
  for (let i = 0; i < 6; i += 1) {
    const x = ((i * 180) - t * 0.25 + canvas.width) % canvas.width;
    ctx.fillRect(x, 60 + (i % 3) * 20, 90, 22);
  }

  ctx.fillStyle = '#3f7f34';
  ctx.fillRect(0, horizon, canvas.width, canvas.height - horizon);

  ctx.fillStyle = '#2f5e27';
  for (let i = 0; i < 20; i += 1) {
    const x = ((i * 70) - t + canvas.width) % canvas.width;
    ctx.fillRect(x, horizon + 12, 22, 6);
  }
}

function draw() {
  drawBackground();
  drawObstacles();
  drawSkater();
}

function loop() {
  update();
  draw();
  requestAnimationFrame(loop);
}

document.addEventListener('keydown', (event) => {
  if (event.code === 'Space') {
    event.preventDefault();
    if (state.gameOver) {
      reset();
      start();
    }
    jump();
  }
});


jumpBtn.addEventListener('click', () => {
  if (state.gameOver) {
    reset();
  }
  jump();
});

restartBtn.addEventListener('click', () => {
  reset();
  draw();
});

reset();
draw();
loop();
