// Game constants
const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');
const scoreElement = document.getElementById('score');
const finalScoreElement = document.getElementById('finalScore');
const gameOverScreen = document.getElementById('gameOver');
const startScreen = document.getElementById('startScreen');
const restartBtn = document.getElementById('restartBtn');
const startBtn = document.getElementById('startBtn');
const muteBtn = document.getElementById('muteBtn');
const backgroundMusic = document.getElementById('backgroundMusic');
const eatSound = document.getElementById('eatSound');

const GRID_SIZE = 20;
const TILE_COUNT = canvas.width / GRID_SIZE;
const INITIAL_SPEED = 100; // milliseconds per frame

// Game state
let snake = [];
let snakeLength = 3;
let foodX = 0;
let foodY = 0;
let velocityX = 1;
let velocityY = 0;
let score = 0;
let gameRunning = false;
let gameInterval = null;
let isMuted = false;
let eatEffectActive = false;
let eatEffectFrames = 0;

// Initialize game
function init() {
    snake = [
        { x: Math.floor(TILE_COUNT / 2), y: Math.floor(TILE_COUNT / 2) }
    ];
    snakeLength = 3;
    velocityX = 1;
    velocityY = 0;
    score = 0;
    scoreElement.textContent = score;
    eatEffectActive = false;
    eatEffectFrames = 0;
    placeFood();
}

// Place food at random location
function placeFood() {
    foodX = Math.floor(Math.random() * TILE_COUNT);
    foodY = Math.floor(Math.random() * TILE_COUNT);
    
    // Make sure food doesn't spawn on snake
    for (let segment of snake) {
        if (segment.x === foodX && segment.y === foodY) {
            placeFood();
            return;
        }
    }
}

// Start the game
function startGame() {
    if (gameRunning) return;
    
    init();
    gameRunning = true;
    startScreen.classList.add('hidden');
    gameOverScreen.classList.add('hidden');
    
    // Try to play background music
    if (!isMuted) {
        playBackgroundMusic();
    }
    
    gameInterval = setInterval(gameLoop, INITIAL_SPEED);
}

// Play background music with error handling
function playBackgroundMusic() {
    backgroundMusic.play().catch(err => {
        console.log('Background music not available');
    });
}

// Play eat sound with error handling
function playEatSound() {
    if (isMuted) return;
    
    eatSound.currentTime = 0;
    eatSound.play().catch(err => {
        console.log('Eat sound not available');
    });
}

// Main game loop
function gameLoop() {
    update();
    draw();
}

// Update game state
function update() {
    // Move snake
    const head = { x: snake[0].x + velocityX, y: snake[0].y + velocityY };
    
    // Check wall collision
    if (head.x < 0 || head.x >= TILE_COUNT || head.y < 0 || head.y >= TILE_COUNT) {
        endGame();
        return;
    }
    
    // Check self collision
    for (let segment of snake) {
        if (segment.x === head.x && segment.y === head.y) {
            endGame();
            return;
        }
    }
    
    snake.unshift(head);
    
    // Check food collision
    if (head.x === foodX && head.y === foodY) {
        score += 10;
        scoreElement.textContent = score;
        snakeLength++;
        placeFood();
        playEatSound();
        
        // Trigger eat effect
        eatEffectActive = true;
        eatEffectFrames = 10;
        
        // Add pulse animation to score
        scoreElement.parentElement.classList.add('score-pulse');
        setTimeout(() => {
            scoreElement.parentElement.classList.remove('score-pulse');
        }, 300);
    }
    
    // Remove tail if snake hasn't grown
    while (snake.length > snakeLength) {
        snake.pop();
    }
    
    // Update eat effect
    if (eatEffectActive) {
        eatEffectFrames--;
        if (eatEffectFrames <= 0) {
            eatEffectActive = false;
        }
    }
}

// Draw game
function draw() {
    // Clear canvas
    ctx.fillStyle = '#1a1a2e';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    
    // Draw grid (subtle)
    ctx.strokeStyle = '#252547';
    ctx.lineWidth = 1;
    for (let i = 0; i <= TILE_COUNT; i++) {
        ctx.beginPath();
        ctx.moveTo(i * GRID_SIZE, 0);
        ctx.lineTo(i * GRID_SIZE, canvas.height);
        ctx.stroke();
        
        ctx.beginPath();
        ctx.moveTo(0, i * GRID_SIZE);
        ctx.lineTo(canvas.width, i * GRID_SIZE);
        ctx.stroke();
    }
    
    // Draw snake with gradient and smooth edges
    snake.forEach((segment, index) => {
        const isHead = index === 0;
        
        if (isHead) {
            // Draw head with special styling
            const gradient = ctx.createLinearGradient(
                segment.x * GRID_SIZE,
                segment.y * GRID_SIZE,
                (segment.x + 1) * GRID_SIZE,
                (segment.y + 1) * GRID_SIZE
            );
            gradient.addColorStop(0, '#4ecca3');
            gradient.addColorStop(1, '#3dbb8f');
            ctx.fillStyle = gradient;
        } else {
            // Body segments with gradient based on position
            const alpha = 1 - (index / snake.length) * 0.3;
            const gradient = ctx.createLinearGradient(
                segment.x * GRID_SIZE,
                segment.y * GRID_SIZE,
                (segment.x + 1) * GRID_SIZE,
                (segment.y + 1) * GRID_SIZE
            );
            gradient.addColorStop(0, `rgba(78, 204, 163, ${alpha})`);
            gradient.addColorStop(1, `rgba(61, 187, 143, ${alpha})`);
            ctx.fillStyle = gradient;
        }
        
        // Draw rounded rectangle for snake segment
        drawRoundedRect(
            segment.x * GRID_SIZE + 1,
            segment.y * GRID_SIZE + 1,
            GRID_SIZE - 2,
            GRID_SIZE - 2,
            4
        );
        
        // Add eyes to head
        if (isHead) {
            ctx.fillStyle = '#1a1a2e';
            const eyeSize = 3;
            const eyeOffset = 6;
            
            // Determine eye position based on direction
            if (velocityX !== 0) {
                // Moving horizontally
                ctx.fillRect(
                    segment.x * GRID_SIZE + (velocityX > 0 ? GRID_SIZE - eyeOffset : eyeOffset - eyeSize),
                    segment.y * GRID_SIZE + eyeOffset - eyeSize,
                    eyeSize,
                    eyeSize
                );
                ctx.fillRect(
                    segment.x * GRID_SIZE + (velocityX > 0 ? GRID_SIZE - eyeOffset : eyeOffset - eyeSize),
                    segment.y * GRID_SIZE + GRID_SIZE - eyeOffset,
                    eyeSize,
                    eyeSize
                );
            } else {
                // Moving vertically
                ctx.fillRect(
                    segment.x * GRID_SIZE + eyeOffset - eyeSize,
                    segment.y * GRID_SIZE + (velocityY > 0 ? GRID_SIZE - eyeOffset : eyeOffset - eyeSize),
                    eyeSize,
                    eyeSize
                );
                ctx.fillRect(
                    segment.x * GRID_SIZE + GRID_SIZE - eyeOffset,
                    segment.y * GRID_SIZE + (velocityY > 0 ? GRID_SIZE - eyeOffset : eyeOffset - eyeSize),
                    eyeSize,
                    eyeSize
                );
            }
        }
    });
    
    // Draw food with animation
    const foodSize = GRID_SIZE - 4;
    const foodPadding = 2;
    
    if (eatEffectActive) {
        // Pulsing effect when food is eaten (on the new food)
        const scale = 1 + (eatEffectFrames / 20);
        const offset = (foodSize * (scale - 1)) / 2;
        
        ctx.save();
        ctx.shadowBlur = 20;
        ctx.shadowColor = '#ff6b6b';
        
        const gradient = ctx.createRadialGradient(
            foodX * GRID_SIZE + GRID_SIZE / 2,
            foodY * GRID_SIZE + GRID_SIZE / 2,
            0,
            foodX * GRID_SIZE + GRID_SIZE / 2,
            foodY * GRID_SIZE + GRID_SIZE / 2,
            (foodSize * scale) / 2
        );
        gradient.addColorStop(0, '#ff6b6b');
        gradient.addColorStop(1, '#ee5a6f');
        ctx.fillStyle = gradient;
        
        ctx.beginPath();
        ctx.arc(
            foodX * GRID_SIZE + GRID_SIZE / 2,
            foodY * GRID_SIZE + GRID_SIZE / 2,
            (foodSize * scale) / 2,
            0,
            Math.PI * 2
        );
        ctx.fill();
        ctx.restore();
    } else {
        // Normal food with gentle pulse
        const time = Date.now() / 200;
        const pulse = Math.sin(time) * 0.1 + 1;
        
        ctx.save();
        ctx.shadowBlur = 15;
        ctx.shadowColor = '#ff6b6b';
        
        const gradient = ctx.createRadialGradient(
            foodX * GRID_SIZE + GRID_SIZE / 2,
            foodY * GRID_SIZE + GRID_SIZE / 2,
            0,
            foodX * GRID_SIZE + GRID_SIZE / 2,
            foodY * GRID_SIZE + GRID_SIZE / 2,
            (foodSize * pulse) / 2
        );
        gradient.addColorStop(0, '#ff6b6b');
        gradient.addColorStop(1, '#ee5a6f');
        ctx.fillStyle = gradient;
        
        ctx.beginPath();
        ctx.arc(
            foodX * GRID_SIZE + GRID_SIZE / 2,
            foodY * GRID_SIZE + GRID_SIZE / 2,
            (foodSize * pulse) / 2,
            0,
            Math.PI * 2
        );
        ctx.fill();
        ctx.restore();
    }
}

// Helper function to draw rounded rectangles
function drawRoundedRect(x, y, width, height, radius) {
    ctx.beginPath();
    ctx.moveTo(x + radius, y);
    ctx.lineTo(x + width - radius, y);
    ctx.quadraticCurveTo(x + width, y, x + width, y + radius);
    ctx.lineTo(x + width, y + height - radius);
    ctx.quadraticCurveTo(x + width, y + height, x + width - radius, y + height);
    ctx.lineTo(x + radius, y + height);
    ctx.quadraticCurveTo(x, y + height, x, y + height - radius);
    ctx.lineTo(x, y + radius);
    ctx.quadraticCurveTo(x, y, x + radius, y);
    ctx.closePath();
    ctx.fill();
}

// End game
function endGame() {
    gameRunning = false;
    clearInterval(gameInterval);
    finalScoreElement.textContent = score;
    gameOverScreen.classList.remove('hidden');
    backgroundMusic.pause();
    backgroundMusic.currentTime = 0;
}

// Keyboard controls
document.addEventListener('keydown', (e) => {
    if (!gameRunning) return;
    
    // Prevent default arrow key behavior (scrolling)
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.key)) {
        e.preventDefault();
    }
    
    // Arrow keys
    if (e.key === 'ArrowLeft' && velocityX !== 1) {
        velocityX = -1;
        velocityY = 0;
    } else if (e.key === 'ArrowRight' && velocityX !== -1) {
        velocityX = 1;
        velocityY = 0;
    } else if (e.key === 'ArrowUp' && velocityY !== 1) {
        velocityX = 0;
        velocityY = -1;
    } else if (e.key === 'ArrowDown' && velocityY !== -1) {
        velocityX = 0;
        velocityY = 1;
    }
    
    // WASD keys
    if ((e.key === 'a' || e.key === 'A') && velocityX !== 1) {
        velocityX = -1;
        velocityY = 0;
    } else if ((e.key === 'd' || e.key === 'D') && velocityX !== -1) {
        velocityX = 1;
        velocityY = 0;
    } else if ((e.key === 'w' || e.key === 'W') && velocityY !== 1) {
        velocityX = 0;
        velocityY = -1;
    } else if ((e.key === 's' || e.key === 'S') && velocityY !== -1) {
        velocityX = 0;
        velocityY = 1;
    }
});

// Button event listeners
startBtn.addEventListener('click', startGame);
restartBtn.addEventListener('click', startGame);

muteBtn.addEventListener('click', () => {
    isMuted = !isMuted;
    
    if (isMuted) {
        backgroundMusic.pause();
        muteBtn.textContent = '🔇 Unmute';
        muteBtn.classList.add('muted');
    } else {
        if (gameRunning) {
            playBackgroundMusic();
        }
        muteBtn.textContent = '🔊 Mute';
        muteBtn.classList.remove('muted');
    }
});

// Initialize the game (show start screen)
init();
draw();
