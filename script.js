const canvas = document.getElementById('pongCanvas');
const ctx = canvas.getContext('2d');

const WIDTH = canvas.width;
const HEIGHT = canvas.height;

// Paddle settings
const PADDLE_WIDTH = 12;
const PADDLE_HEIGHT = 90;
const PADDLE_MARGIN = 20;
const LEFT_PADDLE_COLOR = "#4caf50";   // Green for player
const RIGHT_PADDLE_COLOR = "#e91e63";  // Pink for AI

// Ball settings
const BALL_SIZE = 14;
const BALL_COLOR = "#fff";

// Trail settings
const TRAIL_LENGTH = 20;
let ballTrail = [];

// Speed acceleration settings
let speedLimit = 16; // User-adjustable speed limit (default 16)
const ACCELERATION = 1.015; // Acceleration per frame

// Drop prediction indicator settings
let showPrediction = true;
let predictionFlashState = true;
let predictionFlashFrame = 0;
const PREDICTION_FLASH_INTERVAL = 20; // frames per flash

// Game state
let leftPaddleY = (HEIGHT - PADDLE_HEIGHT) / 2;
let rightPaddleY = (HEIGHT - PADDLE_HEIGHT) / 2;
let ballX = WIDTH / 2 - BALL_SIZE / 2;
let ballY = HEIGHT / 2 - BALL_SIZE / 2;
let ballSpeedX = 6 * (Math.random() < 0.5 ? 1 : -1);
let ballSpeedY = 4 * (Math.random() * 2 - 1);

let leftScore = 0;
let rightScore = 0;

// Speed limit UI & Prediction switch UI
createSpeedLimitUI();
createPredictionSwitchUI();

// Mouse control for left paddle
canvas.addEventListener('mousemove', function(e) {
    const rect = canvas.getBoundingClientRect();
    const mouseY = e.clientY - rect.top;
    leftPaddleY = mouseY - PADDLE_HEIGHT / 2;
    if (leftPaddleY < 0) leftPaddleY = 0;
    if (leftPaddleY > HEIGHT - PADDLE_HEIGHT) leftPaddleY = HEIGHT - PADDLE_HEIGHT;
});

// Game loop
function gameLoop() {
    update();
    draw();
    requestAnimationFrame(gameLoop);
}

// Update game state
function update() {
    // Ball movement
    ballX += ballSpeedX;
    ballY += ballSpeedY;

    // Accelerate ball up to speed limit
    let speed = Math.sqrt(ballSpeedX * ballSpeedX + ballSpeedY * ballSpeedY);
    if (speed < speedLimit) {
        let newSpeed = Math.min(speed * ACCELERATION, speedLimit);
        let angle = Math.atan2(ballSpeedY, ballSpeedX);
        ballSpeedX = newSpeed * Math.cos(angle);
        ballSpeedY = newSpeed * Math.sin(angle);
    }

    // Add position to trail
    ballTrail.push({x: ballX, y: ballY});
    if (ballTrail.length > TRAIL_LENGTH) {
        ballTrail.shift();
    }

    // Top/bottom wall collision
    if (ballY < 0) {
        ballY = 0;
        ballSpeedY = -ballSpeedY;
    }
    if (ballY + BALL_SIZE > HEIGHT) {
        ballY = HEIGHT - BALL_SIZE;
        ballSpeedY = -ballSpeedY;
    }

    // Left paddle collision
    if (
        ballX < PADDLE_MARGIN + PADDLE_WIDTH &&
        ballY + BALL_SIZE > leftPaddleY &&
        ballY < leftPaddleY + PADDLE_HEIGHT
    ) {
        ballX = PADDLE_MARGIN + PADDLE_WIDTH;
        ballSpeedX = -ballSpeedX;

        // Add some "english"
        let collidePoint = (ballY + BALL_SIZE/2) - (leftPaddleY + PADDLE_HEIGHT/2);
        collidePoint = collidePoint / (PADDLE_HEIGHT / 2);
        ballSpeedY = collidePoint * 6;

        // Accelerate on paddle hit
        accelerateBall();
    }

    // Right paddle collision
    if (
        ballX + BALL_SIZE > WIDTH - PADDLE_MARGIN - PADDLE_WIDTH &&
        ballY + BALL_SIZE > rightPaddleY &&
        ballY < rightPaddleY + PADDLE_HEIGHT
    ) {
        ballX = WIDTH - PADDLE_MARGIN - PADDLE_WIDTH - BALL_SIZE;
        ballSpeedX = -ballSpeedX;

        // Add some "english"
        let collidePoint = (ballY + BALL_SIZE/2) - (rightPaddleY + PADDLE_HEIGHT/2);
        collidePoint = collidePoint / (PADDLE_HEIGHT / 2);
        ballSpeedY = collidePoint * 6;

        // Accelerate on paddle hit
        accelerateBall();
    }

    // Score
    if (ballX < 0) {
        rightScore++;
        resetBall();
    }
    if (ballX + BALL_SIZE > WIDTH) {
        leftScore++;
        resetBall();
    }

    // Basic AI for right paddle
    let aiSpeed = 4;
    if (rightPaddleY + PADDLE_HEIGHT/2 < ballY + BALL_SIZE/2 - 10) {
        rightPaddleY += aiSpeed;
    } else if (rightPaddleY + PADDLE_HEIGHT/2 > ballY + BALL_SIZE/2 + 10) {
        rightPaddleY -= aiSpeed;
    }

    if (rightPaddleY < 0) rightPaddleY = 0;
    if (rightPaddleY > HEIGHT - PADDLE_HEIGHT) rightPaddleY = HEIGHT - PADDLE_HEIGHT;

    // Prediction flash
    predictionFlashFrame++;
    if (predictionFlashFrame >= PREDICTION_FLASH_INTERVAL) {
        predictionFlashFrame = 0;
        predictionFlashState = !predictionFlashState;
    }
}

// Gradually accelerate ball up to speed limit on paddle hit
function accelerateBall() {
    let speed = Math.sqrt(ballSpeedX * ballSpeedX + ballSpeedY * ballSpeedY);
    if (speed < speedLimit) {
        let newSpeed = Math.min(speed * 1.1, speedLimit);
        let angle = Math.atan2(ballSpeedY, ballSpeedX);
        ballSpeedX = newSpeed * Math.cos(angle);
        ballSpeedY = newSpeed * Math.sin(angle);
    }
}

// Draw everything
function draw() {
    ctx.clearRect(0, 0, WIDTH, HEIGHT);

    // Draw net
    ctx.strokeStyle = "#888";
    ctx.beginPath();
    for (let y = 0; y < HEIGHT; y += 22) {
        ctx.moveTo(WIDTH/2, y);
        ctx.lineTo(WIDTH/2, y + 12);
    }
    ctx.stroke();

    // Draw paddles
    ctx.fillStyle = LEFT_PADDLE_COLOR;
    ctx.fillRect(PADDLE_MARGIN, leftPaddleY, PADDLE_WIDTH, PADDLE_HEIGHT);
    ctx.fillStyle = RIGHT_PADDLE_COLOR;
    ctx.fillRect(WIDTH - PADDLE_MARGIN - PADDLE_WIDTH, rightPaddleY, PADDLE_WIDTH, PADDLE_HEIGHT);

    // Ball trail
    for (let i = 0; i < ballTrail.length; i++) {
        let t = i / ballTrail.length;
        ctx.globalAlpha = t * 0.8;
        ctx.fillStyle = BALL_COLOR;
        let size = BALL_SIZE * (0.7 + 0.3 * t);
        ctx.beginPath();
        ctx.arc(ballTrail[i].x + BALL_SIZE/2, ballTrail[i].y + BALL_SIZE/2, size/2, 0, Math.PI*2);
        ctx.fill();
    }
    ctx.globalAlpha = 1;

    // Draw prediction bar if enabled
    if (showPrediction && predictionFlashState) {
        const {side, y} = predictLanding();
        if (side && y !== null) {
            ctx.save();
            ctx.globalAlpha = 0.7;
            ctx.strokeStyle = "#ff2121";
            ctx.lineWidth = 8;
            ctx.beginPath();
            if (side === 'left') {
                ctx.moveTo(PADDLE_MARGIN + PADDLE_WIDTH + 2, y);
                ctx.lineTo(PADDLE_MARGIN + PADDLE_WIDTH + 36, y);
            } else if (side === 'right') {
                ctx.moveTo(WIDTH - PADDLE_MARGIN - PADDLE_WIDTH - 2, y);
                ctx.lineTo(WIDTH - PADDLE_MARGIN - PADDLE_WIDTH - 36, y);
            }
            ctx.stroke();
            ctx.restore();
        }
    }

    // Draw main ball
    ctx.fillStyle = BALL_COLOR;
    ctx.beginPath();
    ctx.arc(ballX + BALL_SIZE/2, ballY + BALL_SIZE/2, BALL_SIZE/2, 0, Math.PI*2);
    ctx.fill();

    // Draw scores
    ctx.font = "36px monospace";
    ctx.fillStyle = "#fff";
    ctx.fillText(leftScore, WIDTH/2 - 60, 50);
    ctx.fillText(rightScore, WIDTH/2 + 30, 50);

    // Draw speed info
    ctx.font = "18px monospace";
    ctx.fillStyle = "#fff";
    let speed = Math.sqrt(ballSpeedX * ballSpeedX + ballSpeedY * ballSpeedY);
    ctx.fillText(`Ball Speed: ${speed.toFixed(2)} / Limit: ${speedLimit}`, WIDTH/2 - 125, HEIGHT - 18);
}

// 预测球的落点（到达左右墙的Y坐标）
function predictLanding() {
    let x = ballX + BALL_SIZE/2;
    let y = ballY + BALL_SIZE/2;
    let vx = ballSpeedX;
    let vy = ballSpeedY;
    let maxIterations = 2000;
    let side = null;
    let wallX = null;
    // Determine which side the ball is heading to
    if (vx < 0) {
        side = 'left';
        wallX = PADDLE_MARGIN + PADDLE_WIDTH + BALL_SIZE/2;
    } else if (vx > 0) {
        side = 'right';
        wallX = WIDTH - PADDLE_MARGIN - PADDLE_WIDTH - BALL_SIZE/2;
    } else {
        return {side: null, y: null};
    }
    let iterations = 0;
    while (iterations++ < maxIterations) {
        // Time to next wall
        let t;
        if (vx > 0) {
            t = (wallX - x) / vx;
        } else {
            t = (wallX - x) / vx;
        }
        // Time to next top or bottom
        let tTop = (BALL_SIZE/2 - y) / vy;
        let tBottom = (HEIGHT - BALL_SIZE/2 - y) / vy;
        let tWallY;
        if (vy > 0) {
            tWallY = tBottom;
        } else {
            tWallY = tTop;
        }
        if (Math.abs(tWallY) < Math.abs(t)) {
            // Will hit top/bottom before wall
            y += vy * tWallY;
            x += vx * tWallY;
            vy = -vy;
        } else {
            // Will hit side
            y += vy * t;
            x = wallX;
            // Return y clamped in bounds
            y = Math.max(BALL_SIZE/2, Math.min(HEIGHT - BALL_SIZE/2, y));
            return {side, y: y};
        }
    }
    return {side: null, y: null};
}

// Reset ball and clear trail
function resetBall() {
    ballX = WIDTH / 2 - BALL_SIZE / 2;
    ballY = HEIGHT / 2 - BALL_SIZE / 2;
    ballSpeedX = 6 * (Math.random() < 0.5 ? 1 : -1);
    ballSpeedY = 4 * (Math.random() * 2 - 1);
    ballTrail = [];
}

// UI to set speed limit
function createSpeedLimitUI() {
    const container = document.createElement("div");
    container.style.margin = "10px";
    container.style.textAlign = "center";
    container.style.color = "#fff";

    const label = document.createElement("label");
    label.innerText = "球速上限：";
    label.style.marginRight = "8px";
    label.htmlFor = "speedLimitInput";
    container.appendChild(label);

    const input = document.createElement("input");
    input.type = "number";
    input.min = "6";
    input.max = "40";
    input.value = speedLimit;
    input.id = "speedLimitInput";
    input.style.width = "50px";
    input.style.marginRight = "8px";
    container.appendChild(input);

    const unit = document.createElement("span");
    unit.innerText = "(6~40)";
    container.appendChild(unit);

    input.addEventListener("change", function() {
        let val = parseFloat(this.value);
        if (isNaN(val) || val < 6) val = 6;
        if (val > 40) val = 40;
        speedLimit = val;
        this.value = speedLimit;
    });

    document.body.insertBefore(container, document.getElementById('gameContainer'));
}

// UI to toggle prediction indicator
function createPredictionSwitchUI() {
    const container = document.createElement("div");
    container.style.margin = "4px 0 0 0";
    container.style.textAlign = "center";
    container.style.color = "#fff";

    const label = document.createElement("label");
    label.innerText = "落点预判：";
    label.style.marginRight = "8px";
    label.htmlFor = "predictionSwitch";
    container.appendChild(label);

    const input = document.createElement("input");
    input.type = "checkbox";
    input.checked = showPrediction;
    input.id = "predictionSwitch";
    input.style.marginRight = "8px";
    container.appendChild(input);

    const desc = document.createElement("span");
    desc.innerText = "显示/隐藏红色落点条";
    container.appendChild(desc);

    input.addEventListener("change", function() {
        showPrediction = this.checked;
    });

    // Insert after speed limit UI
    document.body.insertBefore(container, document.getElementById('gameContainer'));
}

gameLoop();