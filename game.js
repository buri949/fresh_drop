const canvas = document.createElement('canvas');
const ctx = canvas.getContext('2d');
document.getElementById('game-area').appendChild(canvas);

// --- Game State ---
let currentState = 'START'; // START, PLAYING, END
let score = 0;
let currentMonth = 1;
let monthTimer = 0;
const MONTH_DURATION = 250;
let fruits = [];
let spawnTimer = 0;
let spawnRate = 60;
let gravity = 6;
let particles = [];

// --- Assets ---
const fruitData = {
    'kiwi': { name: '키위', src: 'image/kiwi.png', seasons: [10, 11, 12] },
    'tangerine': { name: '귤', src: 'image/tangerine.png', seasons: [1, 2, 3, 4] },
    'tomato': { name: '토마토', src: 'image/tomato.png', seasons: [5, 6, 7, 8, 9] },
    'peach': { name: '복숭아', src: 'image/peach.png', seasons: [6, 7, 8] },
    'plum': { name: '자두', src: 'image/plum.png', seasons: [7, 8] },
    'watermelon': { name: '수박', src: 'image/watermelon.png', seasons: [6, 7, 8] },
    'fig': { name: '무화과', src: 'image/fig.png', seasons: [9] },
    'grape': { name: '포도', src: 'image/grape.png', seasons: [9, 10] },
    'persimmon': { name: '감', src: 'image/persimmon.png', seasons: [10, 11, 12, 1] },
    'strawberry': { name: '딸기', src: 'image/strawberry.png', seasons: [12, 1, 2, 3, 4, 5] }
};
const fruitKeys = Object.keys(fruitData);

// --- Particles ---
const particleData = {
    'snow': { src: 'image/snow.png' },
    'flower': { src: 'image/flower.png' },
    'leaf': { src: 'image/leaf.png' },
    'autumn': { src: 'image/autumn_leaf.png' }
};
const particleKeys = Object.keys(particleData);

const loadedImages = {};
function preloadImages() {
    fruitKeys.forEach(key => {
        const img = new Image();
        img.src = fruitData[key].src;
        loadedImages[key] = img;
    });
    particleKeys.forEach(key => {
        const img = new Image();
        img.src = particleData[key].src;
        loadedImages[key] = img;
    });
}
preloadImages();

// --- Basket ---
const basket = {
    x: 0,
    y: 0,
    width: 240,
    height: 160,
    speed: 15,
    el: document.getElementById('basket')
};

// --- Input ---
const keys = {};
window.addEventListener('keydown', e => {
    // Only move basket if playing and not typing in name input
    if (document.activeElement.tagName === 'INPUT') return;

    // Prevent default scrolling for arrow keys
    if (e.code === 'ArrowLeft' || e.code === 'ArrowRight' || e.code === 'ArrowUp' || e.code === 'ArrowDown') {
        e.preventDefault();
    }

    keys[e.code] = true;
});
window.addEventListener('keyup', e => keys[e.code] = false);

// --- Initialization ---
function resizeCanvas() {
    canvas.width = document.getElementById('game-area').clientWidth;
    canvas.height = document.getElementById('game-area').clientHeight;
    basket.y = canvas.height - 100;
    updateBasketPos();
}
window.addEventListener('resize', resizeCanvas);
resizeCanvas();

const LEADERBOARD_KEY = 'fruitGameLeaderboard';

// --- Functions ---

function startGame() {
    currentState = 'PLAYING';
    score = 0;
    currentMonth = 1;
    monthTimer = 0;
    fruits = [];
    particles = [];
    gravity = 6;
    spawnRate = 60;

    // UI Reset
    updateUI();
    document.getElementById('score-display').innerText = 'score: 0';
    // UI Reset
    updateUI();
    document.getElementById('score-display').innerText = 'score: 0';
    plateBodies = []; // Clear plate physics
    document.getElementById('start-screen').classList.add('hidden');
    document.getElementById('end-screen').classList.add('hidden');
    document.getElementById('ui-layer').style.display = 'flex';

    // Controls
    document.getElementById('player-name').disabled = true;
    document.getElementById('record-btn').disabled = true;
    document.getElementById('restart-btn').classList.add('hidden');

    // Reset plate view
    document.getElementById('plate-canvas').classList.remove('hidden');
    // Hide snapshot if any (though we are removing the element, just in case)
    const snap = document.getElementById('plate-snapshot');
    if (snap) snap.classList.add('hidden');


    plateState = 'ACTIVE';

    basket.x = canvas.width / 2 - basket.width / 2;
    updateBasketPos();

    requestAnimationFrame(gameLoop);
}

document.getElementById('start-btn').addEventListener('click', startGame);
document.getElementById('restart-btn').addEventListener('click', startGame);

function updateBasketPos() {
    basket.el.style.left = (basket.x + basket.width / 2) + 'px';
}

function gameLoop() {
    if (currentState !== 'PLAYING') return;

    ctx.clearRect(0, 0, canvas.width, canvas.height);

    // Initial Basket Position safeguard
    if (basket.x === 0 && canvas.width > 0) {
        // basket.x = canvas.width / 2 - basket.width / 2; 
        // Logic handles this in startGame, but resize might affect it.
    }

    if (keys['ArrowLeft']) basket.x -= basket.speed;
    if (keys['ArrowRight']) basket.x += basket.speed;

    if (basket.x < 0) basket.x = 0;
    if (basket.x > canvas.width - basket.width) basket.x = canvas.width - basket.width;

    updateBasketPos();

    // Update & Draw Particles
    spawnParticle();
    updateAndDrawParticles();

    monthTimer++;
    if (monthTimer > MONTH_DURATION) {
        monthTimer = 0;
        currentMonth++;
        if (currentMonth > 12) {
            endGame();
            return;
        }
        updateUI();
        gravity += 0.5;
        spawnRate = Math.max(20, spawnRate - 5);
    }

    spawnTimer++;
    if (spawnTimer > spawnRate) {
        spawnFruit();
        spawnTimer = 0;
    }

    for (let i = fruits.length - 1; i >= 0; i--) {
        const f = fruits[i];
        f.y += f.speed;

        if (loadedImages[f.type]) {
            ctx.drawImage(loadedImages[f.type], f.x, f.y, f.size, f.size);
        }

        if (
            f.x < basket.x + basket.width &&
            f.x + f.size > basket.x &&
            f.y < basket.y + basket.height &&
            f.y + f.size > basket.y
        ) {
            handleCatch(f);
            fruits.splice(i, 1);
            continue;
        }

        if (f.y > canvas.height) {
            fruits.splice(i, 1);
        }
    }

    requestAnimationFrame(gameLoop);
}

function spawnFruit() {
    const seasonalFruits = fruitKeys.filter(k => fruitData[k].seasons.includes(currentMonth));
    let type;
    if (seasonalFruits.length > 0 && Math.random() < 0.7) {
        type = seasonalFruits[Math.floor(Math.random() * seasonalFruits.length)];
    } else {
        type = fruitKeys[Math.floor(Math.random() * fruitKeys.length)];
    }

    const size = 60;
    const x = Math.random() * (canvas.width - size);

    fruits.push({
        type: type,
        x: x,
        y: -100,
        size: size,
        speed: gravity + Math.random() * 2
    });
}

function handleCatch(fruit) {
    const data = fruitData[fruit.type];
    const isSeasonal = data.seasons.includes(currentMonth);

    // Seasonal Scoring: fewer months = higher score
    // 1 month -> 100, 6 months -> ~16
    const seasonLength = data.seasons.length;
    let point = Math.round(100 / seasonLength);

    if (isSeasonal) {
        score += point;
    } else {
        score += 10; // Basic score for non-seasonal
    }
    document.getElementById('score-display').innerText = `score: ${score}`;

    // Add to Plate visually via Physics
    addToPlate(fruit.type);
}

// --- Plate Physics Engine ---
const plateCanvas = document.getElementById('plate-canvas');
const plateCtx = plateCanvas.getContext('2d');
let plateBodies = [];
const PLATE_RADIUS = 280; // Assuming 600x600 canvas space, 280 radius usable
const PLATE_CENTER_X = 300;
const PLATE_CENTER_Y = 300;
const GRAVITY = 0.5;
const FRICTION = 0.9;
const BOUNCE = 0.4;
let plateState = 'ACTIVE'; // ACTIVE, SETTLING, FROZEN

function initPlatePhysics() {
    // Canvas sizing matches container by CSS, but internal resolution needs setting
    // We'll set it to 600x600 for consistent calculations
    plateCanvas.width = 600;
    plateCanvas.height = 600;
    requestAnimationFrame(plateLoop);
}

function addToPlate(type) {
    if (plateBodies.length > 100) return; // Limit

    const size = 50; // Visual Size
    const radius = size / 2; // Physics Radius

    // Spawn at top, random X
    const x = PLATE_CENTER_X + (Math.random() - 0.5) * 100;
    const y = -50;

    plateBodies.push({
        type: type,
        x: x,
        y: y,
        vx: (Math.random() - 0.5) * 2,
        vy: 2 + Math.random() * 2,
        radius: radius,
        angle: Math.random() * Math.PI * 2,
        angularVelocity: (Math.random() - 0.5) * 0.1
    });
}

function plateLoop() {
    if (plateState !== 'FROZEN') {
        updatePlatePhysics();
    }
    drawPlate();
    requestAnimationFrame(plateLoop);
}

function updatePlatePhysics() {
    if (plateState === 'FROZEN') return; // Added

    // If Settling, apply higher damping and check for stop
    let maxVelSq = 0; // Added
    const isSettling = (plateState === 'SETTLING'); // Added

    for (let i = 0; i < plateBodies.length; i++) {
        const b = plateBodies[i];

        // Gravity
        b.vy += GRAVITY;
        b.x += b.vx;
        b.y += b.vy;
        b.angle += b.angularVelocity;

        // Drag/Friction (Air resistance)
        if (isSettling) { // Modified
            b.vx *= 0.85; // Heavy friction
            b.vy *= 0.85;
            b.angularVelocity *= 0.8;
        } else {
            b.vx *= 0.99;
            b.vy *= 0.99;
        }

        maxVelSq = Math.max(maxVelSq, b.vx * b.vx + b.vy * b.vy); // Added

        // Container Collision (Circle Bowl)
        const dx = b.x - PLATE_CENTER_X;
        const dy = b.y - PLATE_CENTER_Y;
        const dist = Math.sqrt(dx * dx + dy * dy);

        // Allow spawning above (dist check only if inside or strictly bounded?)
        // Let's model the plate as a "floor" + "walls" or just a big circle container.
        // User said "pile up".
        // A simple bowl: If dist + radius > ContainerRadius
        const containerRadius = 250; // Visible plate area

        if (dist + b.radius > containerRadius) {
            // Check if it's hitting the "bottom" or "sides" mostly
            // Since y is gravity, they will hit bottom.
            if (b.y > PLATE_CENTER_Y && dist > containerRadius - b.radius) {
                // Push back
                const nx = dx / dist;
                const ny = dy / dist;

                const overlap = (dist + b.radius) - containerRadius;

                // Move out
                b.x -= nx * overlap;
                b.y -= ny * overlap;

                // Reflect velocity (Bounce)
                // V_new = V - (1+e) * (V dot N) * N
                const dot = b.vx * nx + b.vy * ny;

                if (dot > 0) { // Only if moving towards wall
                    b.vx -= (1 + BOUNCE) * dot * nx;
                    b.vy -= (1 + BOUNCE) * dot * ny;

                    // Tangent friction (rotation) - simplified rolling
                    // b.angularVelocity += ...
                    const tx = -ny;
                    const ty = nx;
                    const tDot = b.vx * tx + b.vy * ty;
                    b.vx -= tDot * 0.1 * tx; // Friction
                    b.vy -= tDot * 0.1 * ty;
                    b.angularVelocity += tDot * 0.01;
                }
            }
        }
    }

    // Body - Body Collision
    for (let i = 0; i < plateBodies.length; i++) {
        const b1 = plateBodies[i];
        if (b1.dead) continue;

        for (let j = i + 1; j < plateBodies.length; j++) {
            const b2 = plateBodies[j];
            if (b2.dead) continue;

            const dx = b2.x - b1.x;
            const dy = b2.y - b1.y;
            const distSq = dx * dx + dy * dy;
            const minDist = b1.radius + b2.radius;

            if (distSq < minDist * minDist && distSq > 0) {
                // Collision detected

                // Merging Logic: Same type
                if (b1.type === b2.type) {
                    // Merge into b2 (arbitrary choice, or the one lower down?)
                    // Let's merge into b2 and kill b1

                    // Conservation of Mass (Area)
                    // m ~ r^2
                    const m1 = b1.radius * b1.radius;
                    const m2 = b2.radius * b2.radius;
                    const newMass = m1 + m2;
                    const newRadius = Math.sqrt(newMass);

                    // Position (Center of Mass)
                    b2.x = (b1.x * m1 + b2.x * m2) / newMass;
                    b2.y = (b1.y * m1 + b2.y * m2) / newMass;

                    // Velocity (Conservation of Momentum)
                    b2.vx = (b1.vx * m1 + b2.vx * m2) / newMass;
                    b2.vy = (b1.vy * m1 + b2.vy * m2) / newMass;

                    // Update Radius
                    b2.radius = newRadius;

                    // Mark b1 for deletion
                    b1.dead = true;

                    // Add a little "pop" velocity? or expand effect?
                    // b2.vy -= 1; 

                    // Break out of inner loop for b1?
                    // b1 is dead, so we shouldn't process it against others? 
                    // But we are in inner loop j.
                    // We should stop processing b1 in i loop.
                    break;
                } else {
                    // Standard Collision Response
                    const dist = Math.sqrt(distSq);
                    const overlap = minDist - dist;

                    // Normal
                    const nx = dx / dist;
                    const ny = dy / dist;

                    // Separate
                    const m1 = b1.radius * b1.radius; // Mass approx
                    const m2 = b2.radius * b2.radius;
                    const totalMass = m1 + m2;
                    const m1Ratio = m2 / totalMass; // Inverse mass share for movement
                    const m2Ratio = m1 / totalMass;

                    b1.x -= nx * overlap * m1Ratio;
                    b1.y -= ny * overlap * m1Ratio;
                    b2.x += nx * overlap * m2Ratio;
                    b2.y += ny * overlap * m2Ratio;

                    // Impulse Resolution
                    const dvx = b2.vx - b1.vx;
                    const dvy = b2.vy - b1.vy;
                    const velAlongNormal = dvx * nx + dvy * ny;

                    if (velAlongNormal < 0) {
                        const restitution = 0.3; // Low bounce between fruits
                        const jVal = -(1 + restitution) * velAlongNormal;
                        const impulse = jVal / totalMass; // 1/m1 + 1/m2 -> 2

                        b1.vx -= impulse * nx;
                        b1.vy -= impulse * ny;
                        b2.vx += impulse * nx;
                        b2.vy += impulse * ny;

                        // Random rotation on impact
                        b1.angularVelocity += (Math.random() - 0.5) * 0.1;
                        b2.angularVelocity += (Math.random() - 0.5) * 0.1;
                    }
                }
            }
        }
    }

    // Remove dead bodies
    plateBodies = plateBodies.filter(b => !b.dead);

    // Check for Freezing
    if (isSettling && maxVelSq < 0.05) { // Added
        plateState = 'FROZEN';
        // Force stop just in case? Visual freeze is enough.
    }

    // Damping
    plateBodies.forEach(b => {
        b.angularVelocity *= 0.95;
    });
}

function drawPlate() {
    plateCtx.clearRect(0, 0, plateCanvas.width, plateCanvas.height);

    plateBodies.forEach(b => {
        if (loadedImages[b.type]) {
            plateCtx.save();
            plateCtx.translate(b.x, b.y);
            plateCtx.rotate(b.angle);
            // Draw centered
            const size = b.radius * 2;
            plateCtx.drawImage(loadedImages[b.type], -b.radius, -b.radius, size, size);
            plateCtx.restore();
        }
    });
}

// Init Physics
initPlatePhysics();

// Initial call to load
resizeCanvas();

function updateUI() {
    // document.getElementById('month').innerText = currentMonth; // Removed element
    document.getElementById('season-title').innerText = currentMonth;
    const seasonalFruits = fruitKeys.filter(k => fruitData[k].seasons.includes(currentMonth));
    const iconsHTML = seasonalFruits.map(key => `<img src="${fruitData[key].src}">`).join('');
    document.getElementById('seasonal-fruit-icons').innerHTML = iconsHTML;
}

function endGame() {
    currentState = 'END';
    plateState = 'SETTLING';
    document.getElementById('end-screen').classList.remove('hidden');

    // Enable controls
    document.getElementById('player-name').disabled = false;
    document.getElementById('record-btn').disabled = false;
    document.getElementById('restart-btn').classList.remove('hidden');

    // Reset animations
    const endScreen = document.getElementById('end-screen');
    const fallingItems = endScreen.querySelectorAll('.falling');
    fallingItems.forEach(item => {
        item.style.animation = 'none'; // reset
        void item.offsetWidth; // reflow
        item.style.animation = ''; // restart
    });
}




// --- Leaderboard ---
function loadLeaderboard() {
    const list = document.getElementById('rank-list');
    list.innerHTML = '';
    const data = JSON.parse(localStorage.getItem(LEADERBOARD_KEY) || '[]');

    data.sort((a, b) => b.score - a.score);

    // Prepare click handler to show plate image
    data.forEach((item, index) => {
        const div = document.createElement('div');
        div.className = `rank-item ${index < 3 ? 'top' : ''}`;
        div.innerHTML = `<span>${index + 1}. ${item.name}</span> <span>${item.score}</span>`;

        // Add click listener
        div.addEventListener('click', () => {
            if (currentState === 'PLAYING') return; // Disable during game

            if (item.plateData) {
                // Restore Plate
                plateBodies = JSON.parse(JSON.stringify(item.plateData)); // Deep copy
                plateState = 'FROZEN'; // Stop physics
                drawPlate(); // Draw immediately

                // Ensure canvas is visible (in case we hid it before)
                document.getElementById('plate-canvas').classList.remove('hidden');
                const snap = document.getElementById('plate-snapshot');
                if (snap) snap.classList.add('hidden');
            } else if (item.plateImage) {
                // Fallback for old records if any (image based)
                const snap = document.getElementById('plate-snapshot');
                if (snap) {
                    snap.src = item.plateImage;
                    snap.classList.remove('hidden');
                    document.getElementById('plate-canvas').classList.add('hidden');
                }
            }
        });

        list.appendChild(div);
    });
}

document.getElementById('record-btn').addEventListener('click', () => {
    const nameInput = document.getElementById('player-name');
    const name = nameInput.value.trim() || 'Player';

    // Save Data instead of Image to avoid Tainted Canvas issues
    // We only need type, x, y, angle, radius
    const savedPlate = plateBodies.map(b => ({
        type: b.type,
        x: b.x,
        y: b.y,
        angle: b.angle,
        radius: b.radius
    }));

    const data = JSON.parse(localStorage.getItem(LEADERBOARD_KEY) || '[]');
    data.push({
        name: name,
        score: score,
        date: new Date().toISOString(),
        plateData: savedPlate
    });

    // Sort and keep top 20
    data.sort((a, b) => b.score - a.score);
    const topData = data.slice(0, 20);

    try {
        localStorage.setItem(LEADERBOARD_KEY, JSON.stringify(topData));
    } catch (e) {
        console.error('Storage failed:', e);
        alert('저장에 실패했습니다.');
    }

    loadLeaderboard();

    // Disable again to prevent double submit
    document.getElementById('record-btn').disabled = true;
    nameInput.disabled = true;
});

// Load on start
loadLeaderboard();
// Align basket initially
resizeCanvas();

// --- Particle System ---
function spawnParticle() {
    // Spawn chance (adjust for density)
    if (Math.random() > 0.2) return;

    let type = '';
    const m = currentMonth;
    // 12, 1, 2: Snow
    if (m === 12 || m <= 1) type = 'snow';
    else return; // No particles for other seasons

    // Size variation: two steps (smaller)
    const size = Math.random() < 0.5 ? 5 : 9;

    particles.push({
        type: type,
        x: Math.random() * canvas.width,
        y: -30,
        size: size,
        speed: 0.5 + Math.random() * 1.0,
        swayOffset: Math.random() * Math.PI * 2
    });
}

function updateAndDrawParticles() {
    for (let i = particles.length - 1; i >= 0; i--) {
        const p = particles[i];
        p.y += p.speed;
        // No swaying, just vertical fall

        // Disappear before hitting bottom (leave some fade out space or just cut off)
        // User requested: "disappear before touching ground"
        if (p.y > canvas.height - 80) {
            particles.splice(i, 1);
            continue;
        }

        if (loadedImages[p.type]) {
            ctx.globalAlpha = 0.7; // Slightly transparent for ambient feel
            ctx.drawImage(loadedImages[p.type], p.x, p.y, p.size, p.size);
            ctx.globalAlpha = 1.0;
        }
    }
}
