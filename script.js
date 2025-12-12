// Game Constants
const GRID_WIDTH = 200;
const GRID_HEIGHT = 200;
const TARGET_FPS = 60;

// Element IDs
const EL_EMPTY = 0;
const EL_SAND = 1;
const EL_WATER = 2;
const EL_WALL = 3;

// Colors
const COLORS = {
    [EL_EMPTY]: [0, 0, 0, 0], // Transparent (RGBA)
    [EL_SAND]: [217, 192, 116, 255], // #d9c074
    [EL_WATER]: [79, 166, 255, 255], // #4fa6ff
    [EL_WALL]: [85, 85, 85, 255]     // #555
};

// Simulation State
let grid = []; // Current grid state
let lastUpdated = []; // Frame number when cell was last updated
let frameCount = 0;
let isRunning = true;
let currentTool = EL_SAND;
let isMouseDown = false;
let isRightClick = false;

// Random Processing Order
// Pre-allocate array for indices to shuffle
const indices = new Int32Array(GRID_WIDTH * GRID_HEIGHT);
for (let i = 0; i < indices.length; i++) {
    indices[i] = i;
}

// DOM Elements
const canvas = document.getElementById('sandbox');
const ctx = canvas.getContext('2d', { alpha: true });
const tools = document.querySelectorAll('.tool');

// Initialize
function init() {
    // Set canvas internal resolution
    canvas.width = GRID_WIDTH;
    canvas.height = GRID_HEIGHT;

    // Initialize Grid
    grid = new Array(GRID_HEIGHT).fill(0).map(() => new Array(GRID_WIDTH).fill(EL_EMPTY));
    // Initialize Update Tracker
    lastUpdated = new Array(GRID_HEIGHT).fill(0).map(() => new Array(GRID_WIDTH).fill(0));

    // Setup Event Listeners
    setupInput();
    setupToolbar();

    // Start Loop
    requestAnimationFrame(gameLoop);
}

// Input Handling
function setupInput() {
    // Mouse Events
    canvas.addEventListener('mousedown', (e) => {
        e.preventDefault();
        isMouseDown = true;
        isRightClick = e.button === 2;
        handleInput(e);
    });

    window.addEventListener('mouseup', () => {
        isMouseDown = false;
        isRightClick = false;
    });

    canvas.addEventListener('mousemove', (e) => {
        if (isMouseDown) {
            handleInput(e);
        }
    });
    
    // Prevent context menu
    canvas.addEventListener('contextmenu', (e) => e.preventDefault());

    // Touch Events (basic support)
    canvas.addEventListener('touchstart', (e) => {
        e.preventDefault(); // Prevent scrolling
        isMouseDown = true;
        handleTouch(e);
    }, { passive: false });

    canvas.addEventListener('touchend', (e) => {
        e.preventDefault();
        isMouseDown = false;
    }, { passive: false });

    canvas.addEventListener('touchmove', (e) => {
        e.preventDefault();
        if (isMouseDown) {
            handleTouch(e);
        }
    }, { passive: false });
}

function getGridCoords(clientX, clientY) {
    const rect = canvas.getBoundingClientRect();
    const x = Math.floor((clientX - rect.left) / (rect.width / GRID_WIDTH));
    const y = Math.floor((clientY - rect.top) / (rect.height / GRID_HEIGHT));
    return { x, y };
}

function handleInput(e) {
    const { x, y } = getGridCoords(e.clientX, e.clientY);
    paint(x, y);
}

function handleTouch(e) {
    if (e.touches.length > 0) {
        const touch = e.touches[0];
        const { x, y } = getGridCoords(touch.clientX, touch.clientY);
        paint(x, y);
    }
}

function paint(x, y) {
    if (x >= 0 && x < GRID_WIDTH && y >= 0 && y < GRID_HEIGHT) {
        // Eraser (Right click or Eraser tool)
        if (isRightClick) {
            grid[y][x] = EL_EMPTY;
        } else {
            // Only overwrite if empty or explicitly allowed (usually we overwrite)
            // But if we want to avoid overwriting walls with sand easily? 
            // Standard paint behavior is overwrite.
            grid[y][x] = currentTool;
        }
        // Force update visual immediately? No, wait for loop.
        // But we mark it as "updated" this frame to prevent it from moving immediately?
        // Actually, if we paint a sand pixel, we want it to simulate in the next update.
        // If we set lastUpdated, it might skip one frame. Not a big deal.
        lastUpdated[y][x] = frameCount; 
    }
}

function setupToolbar() {
    tools.forEach(tool => {
        tool.addEventListener('click', () => {
            // Update UI
            tools.forEach(t => t.classList.remove('selected'));
            tool.classList.add('selected');
            
            // Update State
            currentTool = parseInt(tool.dataset.element);
        });
    });
}

// Simulation Logic
function update() {
    frameCount++;

    // Fisher-Yates Shuffle for Random Processing Order
    for (let i = indices.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        const temp = indices[i];
        indices[i] = indices[j];
        indices[j] = temp;
    }

    // Process all cells
    for (let i = 0; i < indices.length; i++) {
        const idx = indices[i];
        const x = idx % GRID_WIDTH;
        const y = Math.floor(idx / GRID_WIDTH);
        
        const type = grid[y][x];

        // optimization: skip empty or already updated cells
        if (type === EL_EMPTY || type === EL_WALL) continue;
        if (lastUpdated[y][x] === frameCount) continue;

        if (type === EL_SAND) {
            updateSand(x, y);
        } else if (type === EL_WATER) {
            updateWater(x, y);
        }
    }
}

function moveElement(x1, y1, x2, y2) {
    const el = grid[y1][x1];
    const target = grid[y2][x2];
    
    grid[y2][x2] = el;
    grid[y1][x1] = target; // Swap (usually target is empty, but for water displacement it might not be)
    
    lastUpdated[y2][x2] = frameCount;
    // Note: If we swapped, we might want to mark the other one too if it was an active element.
    // If we swapped Sand with Empty, Empty doesn't need update.
    // If we swapped with Water, Water moved to (x1, y1). We should probably mark it updated so it doesn't move again.
    if (target !== EL_EMPTY) {
        lastUpdated[y1][x1] = frameCount;
    }
}

function updateSand(x, y) {
    // Try to move down
    if (y + 1 < GRID_HEIGHT) {
        const below = grid[y + 1][x];
        if (below === EL_EMPTY || below === EL_WATER) {
            moveElement(x, y, x, y + 1);
            return;
        }

        // Try to move diagonal down-left or down-right
        const moveLeft = Math.random() < 0.5;
        const dir1 = moveLeft ? -1 : 1;
        const dir2 = moveLeft ? 1 : -1;

        // Check first diagonal
        if (x + dir1 >= 0 && x + dir1 < GRID_WIDTH) {
            const diag1 = grid[y + 1][x + dir1];
            if (diag1 === EL_EMPTY || diag1 === EL_WATER) {
                moveElement(x, y, x + dir1, y + 1);
                return;
            }
        }
        
        // Check second diagonal
        if (x + dir2 >= 0 && x + dir2 < GRID_WIDTH) {
            const diag2 = grid[y + 1][x + dir2];
            if (diag2 === EL_EMPTY || diag2 === EL_WATER) {
                moveElement(x, y, x + dir2, y + 1);
                return;
            }
        }
    }
}

function updateWater(x, y) {
    // Try to move down
    if (y + 1 < GRID_HEIGHT) {
        const below = grid[y + 1][x];
        if (below === EL_EMPTY) {
            moveElement(x, y, x, y + 1);
            return;
        }
    }

    // Spread left/right
    const moveLeft = Math.random() < 0.5;
    const dir1 = moveLeft ? -1 : 1;
    const dir2 = moveLeft ? 1 : -1;

    // Check side 1
    if (x + dir1 >= 0 && x + dir1 < GRID_WIDTH) {
        const side1 = grid[y][x + dir1];
        if (side1 === EL_EMPTY) {
            moveElement(x, y, x + dir1, y);
            return;
        }
    }

    // Check side 2
    if (x + dir2 >= 0 && x + dir2 < GRID_WIDTH) {
        const side2 = grid[y][x + dir2];
        if (side2 === EL_EMPTY) {
            moveElement(x, y, x + dir2, y);
            return;
        }
    }
}


// Rendering Logic
// We manipulate ImageData for performance
const imageData = ctx.createImageData(GRID_WIDTH, GRID_HEIGHT);
const data = imageData.data; // Uint8ClampedArray

function draw() {
    // Clear buffer (optional if we overwrite everything, but transparency matters)
    // Actually we iterate all pixels.
    // If grid[y][x] is EMPTY, we should draw transparent or background color.
    // Canvas default is transparent black.
    
    // We can clear the data array
    // data.fill(0); // Clear to transparent

    for (let i = 0; i < indices.length; i++) {
        // We can just iterate linearly for drawing, order doesn't matter
        // Actually, linear iteration is better for cache locality in rendering
    }
    
    // Linear scan for rendering
    let pIdx = 0;
    for (let y = 0; y < GRID_HEIGHT; y++) {
        for (let x = 0; x < GRID_WIDTH; x++) {
            const type = grid[y][x];
            const color = COLORS[type];
            
            if (color) {
                data[pIdx] = color[0];     // R
                data[pIdx + 1] = color[1]; // G
                data[pIdx + 2] = color[2]; // B
                data[pIdx + 3] = color[3]; // A
            } else {
                // Empty - Transparent
                data[pIdx] = 0;
                data[pIdx + 1] = 0;
                data[pIdx + 2] = 0;
                data[pIdx + 3] = 0;
            }
            pIdx += 4;
        }
    }

    ctx.putImageData(imageData, 0, 0);
}

function gameLoop() {
    if (!isRunning) return;

    update();
    draw();

    requestAnimationFrame(gameLoop);
}

// Start the game
window.onload = init;
