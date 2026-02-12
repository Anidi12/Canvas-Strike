const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');

// Set canvas size
canvas.width = 800; // Standard 4:3 aspect ratio
canvas.height = 600;

// Game State
const player = {
    x: canvas.width / 2,
    y: canvas.height / 2,
    size: 20,
    speed: 5,
    color: '#00ff00', // Green Cop
    angle: 0,
    hp: 100
};

let gameActive = true;
let gameWon = false;

const bullets = [];
const enemies = [];
const walls = [
    { x: 300, y: 100, w: 200, h: 50 },  // Top horizontal wall
    { x: 300, y: 450, w: 200, h: 50 },  // Bottom horizontal wall
    { x: 150, y: 200, w: 50, h: 200 },  // Left vertical wall
    { x: 600, y: 200, w: 50, h: 200 }   // Right vertical wall
];
const mouse = { x: 0, y: 0 }; // Track mouse position

// Spawn a dummy enemy
enemies.push({ x: 100, y: 100, size: 20, color: '#ff0000', hp: 3 });
enemies.push({ x: 700, y: 500, size: 20, color: '#ff0000', hp: 3 });
enemies.push({ x: 700, y: 100, size: 20, color: '#ff0000', hp: 3 });

const keys = {
    w: false,
    a: false,
    s: false,
    d: false
};

// Input Handling
window.addEventListener('keydown', (e) => {
    const key = e.key.toLowerCase();
    if (keys.hasOwnProperty(key)) keys[key] = true;
});

window.addEventListener('keyup', (e) => {
    const key = e.key.toLowerCase();
    if (keys.hasOwnProperty(key)) keys[key] = false;
});

// Mouse Handling
canvas.addEventListener('mousemove', (e) => {
    const rect = canvas.getBoundingClientRect();
    mouse.x = e.clientX - rect.left;
    mouse.y = e.clientY - rect.top;
});

canvas.addEventListener('mousedown', (e) => {
    const angle = Math.atan2(mouse.y - player.y, mouse.x - player.x);
    const speed = 10;
    bullets.push({
        x: player.x,
        y: player.y,
        dx: Math.cos(angle) * speed,
        dy: Math.sin(angle) * speed,
        radius: 5,
        color: '#ffff00' // Yellow bullets
    });
});

// Helper: Check if circle touches rectangle
function rectIntersect(x, y, r, rx, ry, rw, rh) {
    // Find closest point on rect to circle
    const closestX = Math.max(rx, Math.min(x, rx + rw));
    const closestY = Math.max(ry, Math.min(y, ry + rh));

    // Calculate distance
    const distanceX = x - closestX;
    const distanceY = y - closestY;

    return (distanceX * distanceX + distanceY * distanceY) < (r * r);
}

function checkGameOver() {
    if (player.hp <= 0) {
        gameActive = false;
    }
}

function restartGame() {
    player.x = 400;
    player.y = 300;
    player.hp = 100;
    enemies.length = 0; // Clear enemies
    bullets.length = 0; // Clear bullets


    // Respawn enemies
    enemies.push({ x: 100, y: 100, size: 20, color: '#ff0000', hp: 3 });
    enemies.push({ x: 700, y: 500, size: 20, color: '#ff0000', hp: 3 });
    enemies.push({ x: 700, y: 100, size: 20, color: '#ff0000', hp: 3 });

    gameActive = true;
    gameWon = false;
    requestAnimationFrame(gameLoop);
}

// Restart on R key
window.addEventListener('keydown', (e) => {
    if (!gameActive && e.key.toLowerCase() === 'r') {
        restartGame();
    }
});

function update() {
    if (!gameActive) return;

    // Check Victory
    if (enemies.length === 0) {
        gameActive = false;
        gameWon = true;
        return;
    }

    // Prediction: Where WILL the player be?
    let nextX = player.x;
    let nextY = player.y;

    if (keys.w) nextY -= player.speed;
    if (keys.s) nextY += player.speed;
    if (keys.a) nextX -= player.speed;
    if (keys.d) nextX += player.speed;

    // Check Wall Collisions for Player
    let hitWall = false;
    for (const w of walls) {
        if (rectIntersect(nextX, nextY, player.size, w.x, w.y, w.w, w.h)) {
            hitWall = true;
            break;
        }
    }

    // Only move if no wall hit
    if (!hitWall) {
        player.x = nextX;
        player.y = nextY;
    }

    // Keep player inside canvas
    if (player.x < player.size) player.x = player.size;
    if (player.x > canvas.width - player.size) player.x = canvas.width - player.size;
    if (player.y < player.size) player.y = player.size;
    if (player.y > canvas.height - player.size) player.y = canvas.height - player.size;

    // Rotate Player towards mouse
    player.angle = Math.atan2(mouse.y - player.y, mouse.x - player.x);

    // Update Bullets
    for (let i = bullets.length - 1; i >= 0; i--) {
        const b = bullets[i];
        b.x += b.dx;
        b.y += b.dy;

        // Check collision with walls
        let bulletHitWall = false;
        for (const w of walls) {
            if (rectIntersect(b.x, b.y, b.radius, w.x, w.y, w.w, w.h)) {
                bulletHitWall = true;
                break;
            }
        }

        if (bulletHitWall) {
            bullets.splice(i, 1);
            continue;
        }

        // Check collision with enemies
        for (let j = enemies.length - 1; j >= 0; j--) {
            const e = enemies[j];
            const dist = Math.hypot(b.x - e.x, b.y - e.y);

            // If bullet hits enemy
            if (dist < b.radius + e.size) {
                e.hp--; // Hurt enemy
                bullets.splice(i, 1); // Remove bullet

                // If enemy dies
                if (e.hp <= 0) {
                    enemies.splice(j, 1);
                }
                break; // Stop checking this bullet
            }
        }

        // Remove off-screen bullets (check if bullet exists first - it might have hit an enemy)
        if (bullets[i]) {
            if (b.x < 0 || b.x > canvas.width || b.y < 0 || b.y > canvas.height) {
                bullets.splice(i, 1);
            }
        }
    }

    // Update Enemies (Simple AI)
    enemies.forEach(e => {
        const angle = Math.atan2(player.y - e.y, player.x - e.x);
        const speed = 1; // Slower enemies (was 2)

        // Calculate next position
        const nextX = e.x + Math.cos(angle) * speed;
        const nextY = e.y + Math.sin(angle) * speed;

        // Check Wall Collisions for Enemy
        let hitWall = false;
        for (const w of walls) {
            if (rectIntersect(nextX, nextY, e.size, w.x, w.y, w.w, w.h)) {
                hitWall = true;
                break;
            }
        }

        if (!hitWall) {
            e.x = nextX;
            e.y = nextY;
        }

        // Check collision with Player (DAMAGE)
        const distToPlayer = Math.hypot(player.x - e.x, player.y - e.y);
        if (distToPlayer < player.size + e.size) {
            player.hp -= 1; // Take 1 damage per frame instead of instant death
            if (player.hp < 0) player.hp = 0;
            checkGameOver();
        }
    });
}

function draw() {
    // 1. Clear Screen
    ctx.fillStyle = '#000';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // 2. Draw Walls
    ctx.fillStyle = '#555'; // Grey walls
    walls.forEach(w => {
        ctx.fillRect(w.x, w.y, w.w, w.h);
    });

    // 3. Draw Bullets
    ctx.fillStyle = '#ffff00';
    bullets.forEach(b => {
        ctx.beginPath();
        ctx.arc(b.x, b.y, b.radius, 0, Math.PI * 2);
        ctx.fill();
    });

    // 3. Draw Enemies
    enemies.forEach(e => {
        ctx.fillStyle = e.color;
        ctx.beginPath();
        ctx.arc(e.x, e.y, e.size, 0, Math.PI * 2);
        ctx.fill();

        // HP Bar
        ctx.fillStyle = 'red';
        ctx.fillRect(e.x - 15, e.y - 30, 30, 5);
        ctx.fillStyle = '#0f0';
        ctx.fillRect(e.x - 15, e.y - 30, (e.hp / 3) * 30, 5);
    });

    // 4. Draw Player
    ctx.save(); // Save context to rotate only the player
    ctx.translate(player.x, player.y);
    ctx.rotate(player.angle);

    // Body
    ctx.fillStyle = player.color;
    ctx.beginPath();
    ctx.arc(0, 0, player.size, 0, Math.PI * 2);
    ctx.fill();

    // Gun/Arms (Little rectangle to show direction)
    ctx.fillStyle = '#fff';
    ctx.fillRect(0, -5, 35, 10); // Stick sticking out

    ctx.restore(); // Restore context for other drawings

    // 5. Draw UI
    ctx.fillStyle = '#fff';
    ctx.font = '20px Arial';
    ctx.fillText(`Health: ${player.hp}`, 10, 30);
    ctx.fillText(`Enemies: ${enemies.length}`, 10, 60);

    // 6. Game Over / Victory
    if (!gameActive) {
        ctx.fillStyle = 'rgba(0, 0, 0, 0.7)';
        ctx.fillRect(0, 0, canvas.width, canvas.height);

        if (gameWon) {
            ctx.fillStyle = '#00ff00';
            ctx.font = '50px Arial';
            ctx.fillText('MISSION ACCOMPLISHED', 150, 280);
        } else {
            ctx.fillStyle = '#ff0000';
            ctx.font = '50px Arial';
            ctx.fillText('GAME OVER', 250, 280);
        }

        ctx.fillStyle = '#fff';
        ctx.font = '30px Arial';
        ctx.fillText('Press R to Restart', 280, 330);
    }
}

function gameLoop() {
    update();
    draw();
    requestAnimationFrame(gameLoop);
}

gameLoop();
