(function() {
    // Game setup
    const canvas = document.getElementById('floor');
    const ctx = canvas.getContext('2d');
    const healthFill = document.getElementById('health-fill');
    const hotbarDiv = document.getElementById('hotbar');
    const inventoryModal = document.getElementById('inventory-modal');
    const inventoryDiv = document.getElementById('inventory');

    // Diablo inventory constants
    const INVENTORY_SIZE = 10;
    const HOTBAR_SIZE = 9; // 1-9

    // Game constants
    const TILE_WIDTH = 80;
    const TILE_HEIGHT = 40;
    const SCALE = 1;
    const VISIBLE_RADIUS = 7;
    const MOVE_SPEED = 4;

    // Asset loading
    let imageCount = 0;
    const assets = {
        floor: {
            372: '/tiles/floor/372.png',
            660: '/tiles/floor/660.png',
            756: '/tiles/floor/756.png',
            1140: '/tiles/floor/1140.png',
            1908: '/tiles/floor/1908.png',
        },
        wall: {
            372: '/tiles/wall/372.png',  // horizontal wall
            468: '/tiles/wall/468.png',  // vertical wall
            948: '/tiles/wall/948.png',  // outer corner (top-left)
            1140: '/tiles/wall/1140.png', // inner corner
            1428: '/tiles/wall/1428.png', // damaged wall
            1524: '/tiles/wall/1524.png', // wall with torch
            2004: '/tiles/wall/2004.png', // skull wall
            2100: '/tiles/wall/2100.png', // gargoyle corner
            door: '/tiles/wall/door.png',  // door (walkable)
        },
        object: {
            276: '/tiles/object/276.png',    // small barrel
            372: '/tiles/object/372.png',    // medium barrel
            1524: '/tiles/object/1524.png',  // bookshelf
            2484: '/tiles/object/2484.png',  // skeleton remains
            2580: '/tiles/object/2580.png',  // bone pile
            2676: '/tiles/object/2676.png',  // treasure chest
            2868: '/tiles/object/2868.png',  // stone statue
            3444: '/tiles/object/3444.png',  // cauldron
        }
    };

    // Wall type definitions for proper placement
    const WALL_TYPES = {
        NONE: 0,
        VERTICAL: 468,     // Vertical wall
        HORIZONTAL: 372,   // Horizontal wall
        OUTER_CORNER_TL: 948, // Top-left outer corner
        OUTER_CORNER_TR: 2100, // Top-right outer corner (gargoyle)
        OUTER_CORNER_BL: 2004, // Bottom-left outer corner (skull wall)
        OUTER_CORNER_BR: 1140, // Bottom-right outer corner
        INNER_CORNER_TL: 1140, // Top-left inner corner
        DOOR: "door"       // Door (walkable wall)
    };

    // Room template system - rooms are much easier to design than placing individual walls
    const ROOM_TEMPLATES = [
        {
            name: "entrance",
            width: 5,
            height: 5,
            floor: 756,
            walls: [
                // First row (top)
                [WALL_TYPES.OUTER_CORNER_TL, WALL_TYPES.HORIZONTAL, WALL_TYPES.DOOR, WALL_TYPES.HORIZONTAL, WALL_TYPES.OUTER_CORNER_TR],
                // Middle rows (sides)
                [WALL_TYPES.VERTICAL, 0, 0, 0, WALL_TYPES.VERTICAL],
                [WALL_TYPES.VERTICAL, 0, 0, 0, WALL_TYPES.VERTICAL],
                [WALL_TYPES.VERTICAL, 0, 0, 0, WALL_TYPES.VERTICAL],
                // Last row (bottom)
                [WALL_TYPES.OUTER_CORNER_BL, WALL_TYPES.HORIZONTAL, WALL_TYPES.HORIZONTAL, WALL_TYPES.HORIZONTAL, WALL_TYPES.OUTER_CORNER_BR]
            ],
            objects: [
                [0, 0, 0, 0, 0],
                [0, 0, 0, 0, 0],
                [0, 0, 0, 0, 0],
                [0, 0, 0, 0, 0],
                [0, 0, 0, 0, 0]
            ]
        },
        {
            name: "library",
            width: 7,
            height: 6,
            floor: 756,
            walls: [
                // First row (top)
                [WALL_TYPES.OUTER_CORNER_TL, WALL_TYPES.HORIZONTAL, WALL_TYPES.HORIZONTAL, WALL_TYPES.DOOR, WALL_TYPES.HORIZONTAL, WALL_TYPES.HORIZONTAL, WALL_TYPES.OUTER_CORNER_TR],
                // Middle rows (sides)
                [WALL_TYPES.VERTICAL, 0, 0, 0, 0, 0, WALL_TYPES.VERTICAL],
                [WALL_TYPES.VERTICAL, 0, 0, 0, 0, 0, WALL_TYPES.VERTICAL],
                [WALL_TYPES.VERTICAL, 0, 0, 0, 0, 0, WALL_TYPES.VERTICAL],
                [WALL_TYPES.VERTICAL, 0, 0, 0, 0, 0, WALL_TYPES.VERTICAL],
                // Last row (bottom)
                [WALL_TYPES.OUTER_CORNER_BL, WALL_TYPES.HORIZONTAL, WALL_TYPES.HORIZONTAL, WALL_TYPES.HORIZONTAL, WALL_TYPES.HORIZONTAL, WALL_TYPES.HORIZONTAL, WALL_TYPES.OUTER_CORNER_BR]
            ],
            objects: [
                [0, 0, 0, 0, 0, 0, 0],
                [0, 1524, 0, 0, 0, 1524, 0],
                [0, 0, 0, 0, 0, 0, 0],
                [0, 0, 0, 0, 0, 0, 0],
                [0, 1524, 0, 0, 0, 1524, 0],
                [0, 0, 0, 0, 0, 0, 0]
            ]
        },
        {
            name: "ritual",
            width: 6,
            height: 6,
            floor: 756,
            specialFloors: [[3, 3, 1908]],  // Place pentagram at center
            walls: [
                // First row (top)
                [WALL_TYPES.OUTER_CORNER_TL, WALL_TYPES.HORIZONTAL, WALL_TYPES.HORIZONTAL, WALL_TYPES.HORIZONTAL, WALL_TYPES.HORIZONTAL, WALL_TYPES.OUTER_CORNER_TR],
                // Middle rows (sides)
                [WALL_TYPES.VERTICAL, 0, 0, 0, 0, WALL_TYPES.VERTICAL],
                [WALL_TYPES.VERTICAL, 0, 0, 0, 0, WALL_TYPES.VERTICAL],
                [WALL_TYPES.DOOR, 0, 0, 0, 0, WALL_TYPES.VERTICAL],
                [WALL_TYPES.VERTICAL, 0, 0, 0, 0, WALL_TYPES.VERTICAL],
                // Last row (bottom)
                [WALL_TYPES.OUTER_CORNER_BL, WALL_TYPES.HORIZONTAL, WALL_TYPES.HORIZONTAL, WALL_TYPES.HORIZONTAL, WALL_TYPES.HORIZONTAL, WALL_TYPES.OUTER_CORNER_BR]
            ],
            objects: [
                [0, 0, 0, 0, 0, 0],
                [0, 0, 0, 0, 0, 0],
                [0, 0, 2580, 0, 0, 0],
                [0, 0, 0, 0, 0, 0],
                [0, 0, 3444, 0, 0, 0],
                [0, 0, 0, 0, 0, 0]
            ]
        },
        {
            name: "treasure",
            width: 5,
            height: 5,
            floor: 756,
            specialFloors: [[2, 2, 1140]],  // Place glowing floor in center
            walls: [
                // First row (top)
                [WALL_TYPES.OUTER_CORNER_TL, WALL_TYPES.HORIZONTAL, WALL_TYPES.HORIZONTAL, WALL_TYPES.HORIZONTAL, WALL_TYPES.OUTER_CORNER_TR],
                // Middle rows (sides)
                [WALL_TYPES.VERTICAL, 0, 0, 0, WALL_TYPES.VERTICAL],
                [WALL_TYPES.VERTICAL, 0, 0, 0, WALL_TYPES.VERTICAL],
                [WALL_TYPES.VERTICAL, 0, 0, 0, WALL_TYPES.DOOR],
                // Last row (bottom)
                [WALL_TYPES.OUTER_CORNER_BL, WALL_TYPES.HORIZONTAL, WALL_TYPES.HORIZONTAL, WALL_TYPES.HORIZONTAL, WALL_TYPES.OUTER_CORNER_BR]
            ],
            objects: [
                [0, 0, 0, 0, 0],
                [0, 0, 0, 0, 0],
                [0, 0, 2676, 0, 0],
                [0, 0, 0, 0, 0],
                [0, 0, 0, 0, 0]
            ]
        }
    ];

    // Generation function to build a complete dungeon from room templates
    function generateDungeon(width, height) {
        // Initialize empty level
        const level = {
            floor: Array(height).fill().map(() => Array(width).fill(0)),
            wall: Array(height).fill().map(() => Array(width).fill(0)),
            object: Array(height).fill().map(() => Array(width).fill(0))
        };
        
        // Place entrance room near center
        const entranceX = Math.floor(width / 2) - 2;
        const entranceY = Math.floor(height / 2) - 2;
        placeRoom(level, "entrance", entranceX, entranceY);
        
        // Place library room
        placeRoom(level, "library", entranceX - 8, entranceY);
        
        // Place ritual room 
        placeRoom(level, "ritual", entranceX + 7, entranceY - 3);
        
        // Place treasure room
        placeRoom(level, "treasure", entranceX, entranceY + 7);
        
        // Add connecting corridors between rooms
        createCorridor(level, entranceX + 2, entranceY, entranceX + 7, entranceY);  // Entrance to ritual
        createCorridor(level, entranceX, entranceY + 5, entranceX, entranceY + 7);  // Entrance to treasure
        createCorridor(level, entranceX - 1, entranceY + 2, entranceX - 8, entranceY + 3); // Entrance to library
        
        return level;
    }

    // Function to place a specific room template at x,y coordinates
    function placeRoom(level, roomName, startX, startY) {
        const template = ROOM_TEMPLATES.find(t => t.name === roomName);
        if (!template) return;
        
        // Place floors
        for (let y = 0; y < template.height; y++) {
            for (let x = 0; x < template.width; x++) {
                if (isValidPosition(level, startX + x, startY + y)) {
                    level.floor[startY + y][startX + x] = template.floor;
                }
            }
        }
        
        // Place special floors if any
        if (template.specialFloors) {
            template.specialFloors.forEach(([x, y, floorType]) => {
                if (isValidPosition(level, startX + x, startY + y)) {
                    level.floor[startY + y][startX + x] = floorType;
                }
            });
        }
        
        // Place walls
        for (let y = 0; y < template.height; y++) {
            for (let x = 0; x < template.width; x++) {
                if (template.walls[y][x] && isValidPosition(level, startX + x, startY + y)) {
                    level.wall[startY + y][startX + x] = template.walls[y][x];
                }
            }
        }
        
        // Place objects
        for (let y = 0; y < template.height; y++) {
            for (let x = 0; x < template.width; x++) {
                if (template.objects[y][x] && isValidPosition(level, startX + x, startY + y)) {
                    level.object[startY + y][startX + x] = template.objects[y][x];
                }
            }
        }
    }
    
    // Create a corridor between two points
    function createCorridor(level, x1, y1, x2, y2) {
        // First create horizontal corridor
        const horizontalDirection = x1 < x2 ? 1 : -1;
        for (let x = x1; x !== x2; x += horizontalDirection) {
            if (isValidPosition(level, x, y1)) {
                level.floor[y1][x] = 756; // Default floor
                
                // Add walls on each side of corridor
                if (isValidPosition(level, x, y1 - 1) && level.wall[y1 - 1][x] === 0) {
                    level.wall[y1 - 1][x] = WALL_TYPES.HORIZONTAL;
                }
                if (isValidPosition(level, x, y1 + 1) && level.wall[y1 + 1][x] === 0) {
                    level.wall[y1 + 1][x] = WALL_TYPES.HORIZONTAL;
                }
            }
        }
        
        // Then create vertical corridor
        const verticalDirection = y1 < y2 ? 1 : -1;
        for (let y = y1; y !== y2; y += verticalDirection) {
            if (isValidPosition(level, x2, y)) {
                level.floor[y][x2] = 756; // Default floor
                
                // Add walls on each side of corridor
                if (isValidPosition(level, x2 - 1, y) && level.wall[y][x2 - 1] === 0) {
                    level.wall[y][x2 - 1] = WALL_TYPES.VERTICAL;
                }
                if (isValidPosition(level, x2 + 1, y) && level.wall[y][x2 + 1] === 0) {
                    level.wall[y][x2 + 1] = WALL_TYPES.VERTICAL;
                }
            }
        }
        
        // Fix corridor corners
        fixCorridorCorners(level);
    }
    
    // Fix corridor corners by detecting wall intersections and adding appropriate corner pieces
    function fixCorridorCorners(level) {
        for (let y = 1; y < level.wall.length - 1; y++) {
            for (let x = 1; x < level.wall[0].length - 1; x++) {
                // Skip if not a valid position or if already has a wall
                if (!isValidPosition(level, x, y) || level.wall[y][x] !== 0) continue;
                
                // Check adjacent walls
                const hasWallAbove = isWallAt(level, x, y - 1);
                const hasWallBelow = isWallAt(level, x, y + 1);
                const hasWallLeft = isWallAt(level, x - 1, y);
                const hasWallRight = isWallAt(level, x + 1, y);
                
                // Bottom-right corner (when a horizontal wall meets a vertical wall)
                if (hasWallAbove && hasWallLeft && !hasWallBelow && !hasWallRight) {
                    level.wall[y][x] = WALL_TYPES.INNER_CORNER_TL;
                }
                // Top-right corner
                else if (hasWallBelow && hasWallLeft && !hasWallAbove && !hasWallRight) {
                    level.wall[y][x] = WALL_TYPES.OUTER_CORNER_BL;
                }
                // Bottom-left corner
                else if (hasWallAbove && hasWallRight && !hasWallBelow && !hasWallLeft) {
                    level.wall[y][x] = WALL_TYPES.OUTER_CORNER_TR;
                }
                // Top-left corner
                else if (hasWallBelow && hasWallRight && !hasWallAbove && !hasWallLeft) {
                    level.wall[y][x] = WALL_TYPES.OUTER_CORNER_TL;
                }
            }
        }
    }
    
    // Helper: check if there's a wall at the given coordinates
    function isWallAt(level, x, y) {
        return isValidPosition(level, x, y) && level.wall[y][x] !== 0 && level.wall[y][x] !== WALL_TYPES.DOOR;
    }
    
    // Helper: check if the position is within the level bounds
    function isValidPosition(level, x, y) {
        return x >= 0 && y >= 0 && y < level.floor.length && x < level.floor[0].length;
    }

    // Generate the dungeon level
    const level = generateDungeon(24, 20);

    // Helper: returns true if a tile is a door
    function isDoorTile(tile) {
        return tile === "door";
    }

    // Helper: checks if a tile is open (not blocked by a wall) -- objects do not block movement anymore
    function isTileOpen(tileX, tileY) {
        // Within bounds
        if (tileX < 0 || tileY < 0 || tileX >= level.floor[0].length || tileY >= level.floor.length) {
            return false;
        }
        // Floor exists and not void
        if (!level.floor[tileY][tileX] || level.floor[tileY][tileX] === 0) {
            return false;
        }
        // Wall is not blocking (unless it's a door which is walkable)
        const wall = level.wall[tileY] && level.wall[tileY][tileX];
        // Only check for *collidable* wall. Wall == 0, wall == "door" is passable, undefined is passable.
        if (wall && wall !== 0 && !isDoorTile(wall)) {
            return false;
        }
        // Object layer no longer blocks the player!
        return true;
    }

    // Helper: finds a valid player spawn
    function findValidPlayerSpawn() {
        const floor = level.floor;
        for (let y = 1; y < floor.length - 1; y++) {
            for (let x = 1; x < floor[0].length - 1; x++) {
                if (isTileOpen(x, y)) return {x, y};
            }
        }
        // fallback, any open floor
        for (let y = 0; y < floor.length; y++) {
            for (let x = 0; x < floor[0].length; x++) {
                if (isTileOpen(x, y)) return {x, y};
            }
        }
        return { x: Math.floor(floor[0].length / 2), y: Math.floor(floor.length / 2)};
    }

    // Helper: finds a spawn for any moving entity
    function findSpawnForEntity() {
        let spots = [];
        for (let y = 1; y < level.floor.length-1; y++) {
            for (let x = 1; x < level.floor[0].length-1; x++) {
                if (isTileOpen(x, y)) spots.push({x, y});
            }
        }
        if (spots.length === 0) return {x: 1, y: 1};
        return spots[Math.floor(Math.random() * spots.length)];
    }

    // Helper: checks if a position is walkable (for arbitrary pixel XY)
    function isWalkable(x, y) {
        const tileX = Math.floor(x / TILE_WIDTH);
        const tileY = Math.floor(y / TILE_HEIGHT);
        return isTileOpen(tileX, tileY);
    }

    // Helper: checks with circle radius (for player/enemy size)
    function isWalkableCircle(x, y, radius = 18) {
        const checks = [
            [0, 0],
            [radius, 0],
            [-radius, 0],
            [0, radius],
            [0, -radius],
            [radius * 0.7, radius * 0.7],
            [radius * 0.7, -radius * 0.7],
            [-radius * 0.7, radius * 0.7],
            [-radius * 0.7, -radius * 0.7]
        ];
        for (let [ox, oy] of checks) {
            if (!isWalkable(x + ox, y + oy)) {
                return false;
            }
        }
        return true;
    }

    // Helper: checks if player can move to a position
    function canMoveTo(fromX, fromY, toX, toY, radius = 18) {
        const dx = toX - fromX, dy = toY - fromY;
        const dist = Math.sqrt(dx * dx + dy * dy);
        const steps = Math.ceil(dist / 8);
        for (let i = 1; i <= steps; ++i) {
            const t = i / steps;
            const xx = fromX + dx * t, yy = fromY + dy * t;
            if (!isWalkableCircle(xx, yy, radius)) return false;
        }
        return true;
    }

    // Helper: calculates isometric position
    function isoPosition(x, y) {
        return {
            x: (x - y) * 0.5,
            y: (x + y) * 0.25
        };
    }

    // Helper: calculates screen position
    function screenPosition(x, y) {
        const iso = isoPosition(x, y);
        return {
            x: canvas.width / 2 + iso.x * SCALE,
            y: canvas.height / 2 + iso.y * SCALE - TILE_HEIGHT * SCALE
        };
    }

    // Helper: converts screen position to world position
    function worldPosition(screenX, screenY) {
        const x = (screenX - canvas.width / 2) / SCALE;
        const y = ((screenY - canvas.height / 2 + TILE_HEIGHT * SCALE) / SCALE);
        const worldX = (x + 2 * y) / 2;
        const worldY = (2 * y - x) / 2;
        return { x: worldX, y: worldY };
    }

    // Game state
    let showMap = false;
    let images = {};
    let entities = [];
    let items = [];
    let spawnTile = findValidPlayerSpawn();
    let player = {
        x: (spawnTile.x + 0.5) * TILE_WIDTH,
        y: (spawnTile.y + 0.5) * TILE_HEIGHT,
        targetX: (spawnTile.x + 0.5) * TILE_WIDTH,
        targetY: (spawnTile.y + 0.5) * TILE_HEIGHT,
        direction: 0,
        health: 100,
        maxHealth: 100,
        damage: 20,
        attacking: false,
        attackCooldown: 0,
        inventory: Array(INVENTORY_SIZE).fill(null),
        level: 5,
        strength: 25,
        dexterity: 18,
        vitality: 20
    };

    // Enemy types
    const enemyTypes = [
        { type: 'skeleton', health: 40, damage: 10, speed: 2 },
        { type: 'ghost', health: 30, damage: 15, speed: 3 }
    ];

    // Enemies
    let enemies = [];

    // Load images
    function loadImage(src) {
        imageCount++;
        const img = new Image();
        img.onload = function() {
            imageCount--;
        };
        img.src = src;
        return img;
    }

    // Initialize images
    function initializeImages() {
        for (const category in assets) {
            images[category] = {};
            for (const id in assets[category]) {
                images[category][id] = loadImage(assets[category][id]);
            }
        }
    }

    // Setup inventory grid data
    const invGrid = [
        [0, 1, 2, 3],
        [4, 5, 6, 7],
        [8, 9, null, null]
    ];

    // Track selected slot for "active" highlight
    let selectedInventory = null;
    let selectedHotbar = null;

    // Render the hotbar UI (1-9 quick use, horizontal, non-modal)
    function renderHotbar() {
        hotbarDiv.innerHTML = '';
        for (let i = 0; i < HOTBAR_SIZE; i++) {
            const slot = document.createElement('div');
            slot.className = 'hotbar-slot';
            slot.dataset.index = i;
            slot.tabIndex = -1;
            // Hotkey indicator
            const keyNumber = document.createElement('div');
            keyNumber.className = 'hotbar-key';
            keyNumber.textContent = (i + 1);
            slot.appendChild(keyNumber);

            // Visual selected state for hotbar slot
            if (selectedHotbar === i)
                slot.classList.add('selected');

            // ITEM in hotbar comes from inventory slot i
            const invItem = player.inventory[i];
            if (invItem) {
                const item = document.createElement('div');
                item.className = 'hotbar-item';
                if (selectedHotbar === i)
                    item.classList.add('selected');
                if (invItem.type === 'potion') {
                    item.classList.add('potion');
                    item.style.backgroundImage = "url('/tiles/object/2676.png')";
                    item.title = `Healing Potion (+${invItem.healing})`;
                }
                slot.appendChild(item);
            }

            slot.addEventListener('click', (e) => {
                selectedHotbar = i;
                useItem(i);
                renderHotbar();
                updateInventoryUI();
            });
            hotbarDiv.appendChild(slot);
        }
    }

    // Set up Diablo inventory modal (modal grid, larger)
    function renderInventoryModal() {
        inventoryDiv.innerHTML = '';
        for (let row = 0; row < invGrid.length; row++) {
            const rowDiv = document.createElement('div');
            rowDiv.className = 'diablo-inv-row';
            for (let col = 0; col < invGrid[row].length; col++) {
                const idx = invGrid[row][col];
                if (idx === null) {
                    // Empty for visual compactness
                    const blank = document.createElement('div');
                    blank.style.width = '48px';
                    blank.style.height = '48px';
                    blank.style.margin = '4px';
                    rowDiv.appendChild(blank);
                } else {
                    const slot = document.createElement('div');
                    slot.className = 'inventory-slot';
                    slot.dataset.index = idx;
                    slot.tabIndex = 0;
                    if (selectedInventory === idx)
                        slot.classList.add('selected');

                    slot.addEventListener('focus', () => {
                        selectedInventory = idx;
                        renderInventoryModal();
                    });
                    slot.addEventListener('click', () => {
                        selectedInventory = idx;
                        useItem(idx);
                        renderInventoryModal();
                        renderHotbar();
                    });

                    // Key hint
                    const keyNumber = document.createElement('div');
                    keyNumber.className = 'inv-key';
                    keyNumber.textContent = (idx < 9) ? (idx + 1) + "" : (idx + 1);
                    slot.appendChild(keyNumber);

                    // Add item in slot
                    if (player.inventory[idx]) {
                        const invObj = player.inventory[idx];
                        const item = document.createElement('div');
                        item.className = 'inventory-item';
                        if (selectedInventory === idx)
                            item.classList.add('selected');
                        if (invObj.type === 'potion') {
                            item.classList.add('potion');
                            item.style.backgroundImage = "url('/tiles/object/2676.png')";
                            item.title = `Healing Potion (+${invObj.healing})`;
                        }
                        slot.appendChild(item);
                    }

                    rowDiv.appendChild(slot);
                }
            }
            inventoryDiv.appendChild(rowDiv);
        }
    }

    // Update both Inventory Modal and Hotbar UI 
    function updateInventoryUI() {
        renderHotbar();
        if (!inventoryModal.classList.contains('closed')) {
            renderInventoryModal();
        }
    }

    // Use item from inventory
    function useItem(index) {
        if (player.inventory[index]) {
            if (player.inventory[index].type === 'potion') {
                player.health = Math.min(player.maxHealth, player.health + player.inventory[index].healing);
                player.inventory[index] = null;
                updateInventoryUI();
            }
        }
    }

    // Modal state
    function openInventoryModal() {
        inventoryModal.classList.remove('closed');
        renderInventoryModal();
        updateCharacterStats();
    }

    function closeInventoryModal() {
        inventoryModal.classList.add('closed');
        selectedInventory = null;
    }

    document.getElementById('inv-close-btn').onclick = () => { closeInventoryModal(); };

    // Open/close with I key
    document.addEventListener('keydown', (e) => {
        if (e.key === 'i' || e.key === 'I') {
            if (inventoryModal.classList.contains('closed')) {
                openInventoryModal();
            } else {
                closeInventoryModal();
            }
        }
    });

    // Allow Esc to close
    document.addEventListener('keydown', (e) => {
        if ((e.key === 'Escape' || e.key === 'Esc') && !inventoryModal.classList.contains('closed')) {
            closeInventoryModal();
        }
    });

    // Click outside modal to close
    inventoryModal.addEventListener('mousedown', (e) => {
        if (e.target === inventoryModal) {
            closeInventoryModal();
        }
    });

    // Keyboard Hotbar and Inventory slot usage 
    document.addEventListener('keydown', (e) => {
        // Only respond if inventory is closed
        if (!inventoryModal.classList.contains('closed')) return;
        if (/^[1-9]$/.test(e.key)) {
            const index = parseInt(e.key) - 1;
            useItem(index);
            selectedHotbar = index;
            updateInventoryUI();
        }
        if (e.key === '0' && INVENTORY_SIZE === 10) {
            useItem(9);
            selectedHotbar = 9;
            updateInventoryUI();
        }
    });

    // Modal slot click
    inventoryDiv.addEventListener('click', function(e) {
        const slot = e.target.closest('.inventory-slot');
        if (slot) {
            const idx = parseInt(slot.dataset.index);
            selectedInventory = idx;
            useItem(idx);
            renderInventoryModal();
            renderHotbar();
        }
    });

    function updateCharacterStats() {
        document.getElementById('player-level').textContent = player.level;
        document.getElementById('player-strength').textContent = player.strength;
        document.getElementById('player-dexterity').textContent = player.dexterity;
        document.getElementById('player-vitality').textContent = player.vitality;
        document.getElementById('player-damage').textContent = `${player.damage}-${player.damage + 5}`;
    }

    // Entities
    function initializeEntities() {
        for (let i = 0; i < 3; i++) {
            const type = enemyTypes[Math.floor(Math.random() * enemyTypes.length)];
            let xy, tries = 0;
            do {
                xy = findSpawnForEntity();
                tries++;
            } while (
                (Math.abs((xy.x - spawnTile.x)) < 3 && Math.abs((xy.y - spawnTile.y)) < 3)
            && tries < 25);

            enemies.push({
                x: (xy.x + 0.5) * TILE_WIDTH,
                y: (xy.y + 0.5) * TILE_HEIGHT,
                targetX: (xy.x + 0.5) * TILE_WIDTH,
                targetY: (xy.y + 0.5) * TILE_HEIGHT,
                type: type.type,
                health: type.health,
                maxHealth: type.health,
                damage: type.damage,
                speed: type.speed,
                direction: Math.floor(Math.random() * 8),
                aggroRange: 5 * TILE_WIDTH,
                attackRange: 1.2 * TILE_WIDTH,
                attackCooldown: 0
            });
        }

        for (let i = 0; i < 5; i++) {
            let xy, tries = 0;
            do {
                xy = findSpawnForEntity();
                tries++;
            } while ((xy.x === spawnTile.x && xy.y === spawnTile.y) && tries < 25);

            items.push({
                x: (xy.x + 0.5) * TILE_WIDTH,
                y: (xy.y + 0.5) * TILE_HEIGHT,
                type: 'potion',
                healing: 30
            });
        }
    }

    // Handle click/tap
    function handleClick(e) {
        e.preventDefault();
        const rect = canvas.getBoundingClientRect();
        const x = e.clientX - rect.left;
        const y = e.clientY - rect.top;

        const worldPos = worldPosition(x, y);

        const targetTileX = Math.floor(worldPos.x / TILE_WIDTH);
        const targetTileY = Math.floor(worldPos.y / TILE_HEIGHT);
        if (isTileOpen(targetTileX, targetTileY)) {
            player.targetX = (targetTileX + 0.5) * TILE_WIDTH;
            player.targetY = (targetTileY + 0.5) * TILE_HEIGHT;
        }

        for (let i = 0; i < items.length; i++) {
            const item = items[i];
            const screenPos = screenPosition(item.x, item.y);

            if (Math.abs(x - screenPos.x) < 20 && Math.abs(y - screenPos.y) < 20) {
                if (item.type === 'potion') {
                    for (let j = 0; j < player.inventory.length; j++) {
                        if (player.inventory[j] === null) {
                            player.inventory[j] = { type: 'potion', healing: item.healing };
                            items.splice(i, 1);
                            updateInventoryUI();
                            return;
                        }
                    }
                }
                return;
            }
        }
    }

    // Diagonal movement and camera control - character moves relative to isometric grid.
    let keyStates = { w: false, a: false, s: false, d: false };

    function handleKeyMovement(e) {
        keyStates[e.key.toLowerCase()] = true;
    }

    function handleKeyUp(e) {
        if (['w', 'a', 's', 'd'].includes(e.key.toLowerCase())) {
            keyStates[e.key.toLowerCase()] = false;

            // If no direction keys held, stop moving
            if (!keyStates.w && !keyStates.a && !keyStates.s && !keyStates.d) {
                player.targetX = player.x;
                player.targetY = player.y;
            }
        }
    }

    document.addEventListener('keyup', handleKeyUp);

    // Camera-based movement: WASD always means up-left, left, down, right on the *screen*
    function processMoveKeysAndUpdateTarget() {
        // Mapping: W = up screen, S = down screen, A = left screen, D = right screen
        // Since isometric X/Y axes are rotated 45deg, we need to translate camera-movement to world X/Y
        let moveScreenX = 0, moveScreenY = 0;
        if (keyStates.w) moveScreenY -= 1;
        if (keyStates.s) moveScreenY += 1;
        if (keyStates.a) moveScreenX -= 1;
        if (keyStates.d) moveScreenX += 1;

        if (moveScreenX !== 0 || moveScreenY !== 0) {
            let length = Math.sqrt(moveScreenX * moveScreenX + moveScreenY * moveScreenY);
            if (length === 0) length = 1;
            moveScreenX /= length;
            moveScreenY /= length;

            // Convert screen movement (moveScreenX/moveScreenY) into world coords
            // For 2D isometric tiles:
            // worldX = +moveScreenX * (TILE_WIDTH/2) + moveScreenY * (TILE_WIDTH/2)
            // worldY = -moveScreenX * (TILE_HEIGHT/2) + moveScreenY * (TILE_HEIGHT/2)
            // To preserve up=W as "go up in screen", we reverse the isometric projection:
            // x   y    = screen delta
            // X   Y    = world delta
            // screen.x = (world.x - world.y) / 2
            // screen.y = (world.x + world.y) / 4
            // Inverting for world dx/dy given screen dx/dy:
            // world.x = screen.x + 2*screen.y
            // world.y = -screen.x + 2*screen.y

            // Let's use pixels for movement (not tiles)
            // So, the actual delta to add to player.x, player.y (in pixels):
            // For a small move (dxScreen, dyScreen), world deltas:
            // worldDx = dxScreen + 2 * dyScreen
            // worldDy = -dxScreen + 2 * dyScreen

            let moveAmount = MOVE_SPEED * 2;

            let worldDx = moveScreenX * moveAmount + 2 * moveScreenY * moveAmount;
            let worldDy = -moveScreenX * moveAmount + 2 * moveScreenY * moveAmount;

            player.targetX = player.x + worldDx;
            player.targetY = player.y + worldDy;

            // Update direction: derive angle from screen movement (so W is always "up" visually)
            let angle = Math.atan2(moveScreenY, moveScreenX);
            // The player sprite direction (0 is right, increments counterclockwise in 8 sections)
            player.direction = Math.floor(((angle + Math.PI) / (Math.PI * 2) * 8 + 8) % 8);
        }
        // else, no keys held, do not update the target (player will have stopped if keyup was processed)
    }

    // Game state update
    function update() {
        processMoveKeysAndUpdateTarget();

        const dx = player.targetX - player.x;
        const dy = player.targetY - player.y;
        const dist = Math.sqrt(dx * dx + dy * dy);

        if (dist > 0.5) {
            let dirX = dx / dist;
            let dirY = dy / dist;
            let step = Math.min(MOVE_SPEED, dist);

            let nx = player.x + dirX * step;
            let ny = player.y + dirY * step;

            if (canMoveTo(player.x, player.y, nx, ny, 18)) {
                player.x = nx;
                player.y = ny;
            } else {
                if (canMoveTo(player.x, player.y, nx, player.y, 18)) {
                    player.x = nx;
                } else if (canMoveTo(player.x, player.y, player.x, ny, 18)) {
                    player.y = ny;
                } else {
                    player.targetX = player.x;
                    player.targetY = player.y;
                }
            }

            player.direction = Math.floor(((Math.atan2(dy, dx) + Math.PI) / (Math.PI * 2) * 8 + 8) % 8);
        }

        if (player.attackCooldown > 0) {
            player.attackCooldown--;
            if (player.attackCooldown === 0) {
                player.attacking = false;
            }
        }

        for (let i = 0; i < enemies.length; i++) {
            const enemy = enemies[i];
            const dx = player.x - enemy.x;
            const dy = player.y - enemy.y;
            const distanceToPlayer = Math.sqrt(dx * dx + dy * dy);

            if (distanceToPlayer < enemy.aggroRange) {
                enemy.targetX = player.x;
                enemy.targetY = player.y;
                enemy.direction = Math.floor(((Math.atan2(dy, dx) + Math.PI) / (Math.PI * 2) * 8 + 8) % 8);
                if (distanceToPlayer < enemy.attackRange && enemy.attackCooldown === 0) {
                    player.health -= enemy.damage;
                    enemy.attackCooldown = 60;
                    if (player.health <= 0) {
                        player.health = 0;
                    }
                }
            } else {
                if (Math.random() < 0.01) {
                    let found = false, tries = 0;
                    while (!found && tries < 8) {
                        const tx = enemy.x + (Math.random() * 2 - 1) * TILE_WIDTH * 2;
                        const ty = enemy.y + (Math.random() * 2 - 1) * TILE_HEIGHT * 2;
                        if (isWalkableCircle(tx, ty, 18)) {
                            enemy.targetX = tx; enemy.targetY = ty; found = true;
                        }
                        tries++;
                    }
                }
            }

            const edx = enemy.targetX - enemy.x;
            const edy = enemy.targetY - enemy.y;
            const edist = Math.sqrt(edx * edx + edy * edy);
            if (edist > 2 && distanceToPlayer > enemy.attackRange) {
                const ex = enemy.x, ey = enemy.y;
                const dirX = edx / edist, dirY = edy / edist;
                let nEx = ex + dirX * enemy.speed;
                let nEy = ey + dirY * enemy.speed;

                if (canMoveTo(ex, ey, nEx, ey, 16)) {
                    enemy.x = nEx;
                }
                if (canMoveTo(enemy.x, ey, enemy.x, nEy, 16)) {
                    enemy.y = nEy;
                }
                if (!isWalkableCircle(enemy.x, enemy.y, 16)) {
                    enemy.targetX = enemy.x;
                    enemy.targetY = enemy.y;
                }
            }

            if (enemy.attackCooldown > 0) enemy.attackCooldown--;
        }

        healthFill.style.width = (player.health / player.maxHealth * 100) + '%';
        // Always update hotbar (for quick highlighting and realtime use feedback)
        renderHotbar();
    }

    // Attack
    function attack() {
        if (player.attackCooldown > 0) return;

        player.attacking = true;
        player.attackCooldown = 20;

        for (let i = 0; i < enemies.length; i++) {
            const enemy = enemies[i];
            const dx = enemy.x - player.x;
            const dy = enemy.y - player.y;
            const distance = Math.sqrt(dx * dx + dy * dy);

            if (distance < TILE_WIDTH * 1.5) {
                enemy.health -= player.damage;

                if (enemy.health <= 0) {
                    enemies.splice(i, 1);
                    i--;

                    if (Math.random() < 0.5) {
                        items.push({
                            x: enemy.x,
                            y: enemy.y,
                            type: 'potion',
                            healing: 30
                        });
                    }
                }
            }
        }
    }

    // Render the game
    function render() {
        ctx.clearRect(0, 0, canvas.width, canvas.height);

        const centerTileX = Math.floor(player.x / TILE_WIDTH);
        const centerTileY = Math.floor(player.y / TILE_HEIGHT);
        const minTileX = Math.max(0, centerTileX - VISIBLE_RADIUS);
        const maxTileX = Math.min(level.floor[0].length - 1, centerTileX + VISIBLE_RADIUS);
        const minTileY = Math.max(0, centerTileY - VISIBLE_RADIUS);
        const maxTileY = Math.min(level.floor.length - 1, centerTileY + VISIBLE_RADIUS);

        for (let y = minTileY; y <= maxTileY; y++) {
            for (let x = minTileX; x <= maxTileX; x++) {
                if (level.floor[y] && level.floor[y][x]) {
                    const tileId = level.floor[y][x];
                    const pos = screenPosition(x * TILE_WIDTH, y * TILE_HEIGHT);
                    ctx.drawImage(images.floor[tileId], pos.x - TILE_WIDTH / 2, pos.y - TILE_HEIGHT / 2, TILE_WIDTH, TILE_HEIGHT);
                }
            }
        }

        const renderables = [];

        for (let y = minTileY; y <= maxTileY; y++) {
            for (let x = minTileX; x <= maxTileX; x++) {
                if (level.wall[y] && level.wall[y][x]) {
                    renderables.push({
                        x: x * TILE_WIDTH,
                        y: y * TILE_HEIGHT,
                        z: y * TILE_HEIGHT,
                        type: 'wall',
                        id: level.wall[y][x]
                    });
                }

                if (level.object[y] && level.object[y][x]) {
                    renderables.push({
                        x: x * TILE_WIDTH,
                        y: y * TILE_HEIGHT,
                        z: y * TILE_HEIGHT,
                        type: 'object',
                        id: level.object[y][x]
                    });
                }
            }
        }

        for (const item of items) {
            renderables.push({
                x: item.x,
                y: item.y,
                z: item.y,
                type: 'item',
                item: item
            });
        }

        for (const enemy of enemies) {
            renderables.push({
                x: enemy.x,
                y: enemy.y,
                z: enemy.y,
                type: 'enemy',
                enemy: enemy
            });
        }

        renderables.push({
            x: player.x,
            y: player.y,
            z: player.y,
            type: 'player'
        });

        renderables.sort((a, b) => a.z - b.z);

        for (const entity of renderables) {
            const pos = screenPosition(entity.x, entity.y);

            if (entity.type === 'wall') {
                if (isDoorTile(entity.id)) {
                    ctx.drawImage(images.wall.door, pos.x - TILE_WIDTH / 2, pos.y - TILE_HEIGHT, TILE_WIDTH, TILE_HEIGHT * 2);
                } else {
                    ctx.drawImage(images.wall[entity.id], pos.x - TILE_WIDTH / 2, pos.y - TILE_HEIGHT, TILE_WIDTH, TILE_HEIGHT * 2);
                }
            } else if (entity.type === 'object') {
                ctx.drawImage(images.object[entity.id], pos.x - TILE_WIDTH / 2, pos.y - TILE_HEIGHT, TILE_WIDTH, TILE_HEIGHT * 1.5);
            } else if (entity.type === 'item') {
                if (entity.item.type === 'potion') {
                    ctx.fillStyle = 'red';
                    ctx.beginPath();
                    ctx.arc(pos.x, pos.y, 10, 0, Math.PI * 2);
                    ctx.fill();
                }
            } else if (entity.type === 'enemy') {
                if (entity.enemy.type === 'skeleton') {
                    ctx.fillStyle = '#aaa';
                } else if (entity.enemy.type === 'ghost') {
                    ctx.fillStyle = 'rgba(200, 200, 255, 0.8)';
                }
                ctx.beginPath();
                ctx.arc(pos.x, pos.y - 10, 15, 0, Math.PI * 2);
                ctx.fill();
                const healthPercent = entity.enemy.health / entity.enemy.maxHealth;
                ctx.fillStyle = 'black';
                ctx.fillRect(pos.x - 15, pos.y - 30, 30, 5);
                ctx.fillStyle = 'red';
                ctx.fillRect(pos.x - 15, pos.y - 30, 30 * healthPercent, 5);
                const dirX = Math.cos((entity.enemy.direction / 8) * Math.PI * 2);
                const dirY = Math.sin((entity.enemy.direction / 8) * Math.PI * 2);
                ctx.beginPath();
                ctx.moveTo(pos.x, pos.y - 10);
                ctx.lineTo(pos.x + dirX * 15, pos.y - 10 + dirY * 15);
                ctx.strokeStyle = 'black';
                ctx.lineWidth = 3;
                ctx.stroke();
            } else if (entity.type === 'player') {
                ctx.fillStyle = '#0066ff';
                ctx.beginPath();
                ctx.arc(pos.x, pos.y - 10, 15, 0, Math.PI * 2);
                ctx.fill();
                const dirX = Math.cos((player.direction / 8) * Math.PI * 2);
                const dirY = Math.sin((player.direction / 8) * Math.PI * 2);
                ctx.beginPath();
                ctx.moveTo(pos.x, pos.y - 10);
                ctx.lineTo(pos.x + dirX * 15, pos.y - 10 + dirY * 15);
                ctx.strokeStyle = 'white';
                ctx.lineWidth = 3;
                ctx.stroke();

                if (player.attacking) {
                    ctx.beginPath();
                    ctx.arc(pos.x + dirX * 30, pos.y - 10 + dirY * 30, 20, 0, Math.PI * 2);
                    ctx.fillStyle = 'rgba(255, 255, 0, 0.5)';
                    ctx.fill();
                }
            }
        }

        if (showMap) {
            const mapSize = 150;
            const tileSize = mapSize / Math.max(level.floor.length, level.floor[0].length);
            ctx.fillStyle = 'rgba(0, 0, 0, 0.7)';
            ctx.fillRect(canvas.width - mapSize - 10, 10, mapSize, mapSize);

            for (let y = 0; y < level.floor.length; y++) {
                for (let x = 0; x < level.floor[0].length; x++) {
                    if (level.floor[y][x]) {
                        ctx.fillStyle = 'rgba(100, 100, 100, 0.5)';
                        ctx.fillRect(
                            canvas.width - mapSize - 10 + x * tileSize,
                            10 + y * tileSize,
                            tileSize,
                            tileSize
                        );
                    }
                }
            }
            for (let y = 0; y < level.wall.length; y++) {
                for (let x = 0; x < level.wall[0].length; x++) {
                    if (level.wall[y][x]) {
                        ctx.fillStyle = 'rgba(150, 150, 150, 0.7)';
                        ctx.fillRect(
                            canvas.width - mapSize - 10 + x * tileSize,
                            10 + y * tileSize,
                            tileSize,
                            tileSize
                        );
                    }
                }
            }
            for (let y = 0; y < level.object.length; y++) {
                for (let x = 0; x < level.object[0].length; x++) {
                    if (level.object[y][x]) {
                        ctx.fillStyle = 'rgba(120, 80, 40, 0.7)';
                        ctx.fillRect(
                            canvas.width - mapSize - 10 + x * tileSize,
                            10 + y * tileSize,
                            tileSize,
                            tileSize
                        );
                    }
                }
            }
            for (const enemy of enemies) {
                const enemyX = enemy.x / TILE_WIDTH;
                const enemyY = enemy.y / TILE_HEIGHT;
                ctx.fillStyle = 'rgba(255, 0, 0, 0.7)';
                ctx.fillRect(
                    canvas.width - mapSize - 10 + enemyX * tileSize - 1,
                    10 + enemyY * tileSize - 1,
                    3,
                    3
                );
            }
            const playerX = player.x / TILE_WIDTH;
            const playerY = player.y / TILE_HEIGHT;
            ctx.fillStyle = 'rgba(0, 100, 255, 1)';
            ctx.fillRect(
                canvas.width - mapSize - 10 + playerX * tileSize - 2,
                10 + playerY * tileSize - 2,
                4,
                4
            );
        }
    }

    // Game loop
    function gameLoop() {
        update();
        render();
        requestAnimationFrame(gameLoop);
    }

    // Initialize mobile controls
    function initializeMobileControls() {
        const attackButton = document.getElementById('attack-button');
        const mapButton = document.getElementById('map-button');
        const joystickArea = document.getElementById('joystick-area');
        const joystick = document.getElementById('joystick');

        attackButton.addEventListener('touchstart', function(e) {
            e.preventDefault();
            attack();
        });

        mapButton.addEventListener('touchstart', function(e) {
            e.preventDefault();
            showMap = !showMap;
        });

        let joystickActive = false;
        let joystickStartX = 0;
        let joystickStartY = 0;
        let joystickCenterX = joystickArea.offsetWidth / 2;
        let joystickCenterY = joystickArea.offsetHeight / 2;
        let lastJoystickX = 0;
        let lastJoystickY = 0;
        let joystickInterval = null;

        joystick.style.left = '50%';
        joystick.style.top = '50%';
        joystick.style.transform = 'translate(-50%, -50%)';

        joystickArea.addEventListener('touchstart', function(e) {
            e.preventDefault();
            const touch = e.touches[0];
            const rect = joystickArea.getBoundingClientRect();
            joystickCenterX = joystickArea.offsetWidth / 2;
            joystickCenterY = joystickArea.offsetHeight / 2;
            joystickStartX = touch.clientX - rect.left;
            joystickStartY = touch.clientY - rect.top;
            joystickActive = true;
            updateJoystickPosition(joystickStartX, joystickStartY);
            clearInterval(joystickInterval);
            joystickInterval = setInterval(function() {
                if (joystickActive) {
                    const dx = lastJoystickX - joystickCenterX;
                    const dy = lastJoystickY - joystickCenterY;
                    const distance = Math.sqrt(dx * dx + dy * dy);
                    if (distance > 10) {
                        const maxDistance = joystickArea.offsetWidth / 2 - joystick.offsetWidth / 2;
                        const speedFactor = Math.min(distance / maxDistance, 1);
                        const angle = Math.atan2(dy, dx);
                        const moveX = Math.cos(angle) * MOVE_SPEED * 5 * speedFactor;
                        const moveY = Math.sin(angle) * MOVE_SPEED * 5 * speedFactor;
                        player.targetX = player.x + moveX * 5;
                        player.targetY = player.y + moveY * 5;
                        player.direction = Math.floor(((Math.atan2(moveY, moveX) + Math.PI) / (Math.PI * 2) * 8 + 8) % 8);
                    }
                }
            }, 50);
        });

        joystickArea.addEventListener('touchmove', function(e) {
            e.preventDefault();
            if (!joystickActive) return;
            const touch = e.touches[0];
            const rect = joystickArea.getBoundingClientRect();
            const x = touch.clientX - rect.left;
            const y = touch.clientY - rect.top;
            updateJoystickPosition(x, y);
        });

        joystickArea.addEventListener('touchend', function(e) {
            e.preventDefault();
            joystickActive = false;
            joystick.style.left = '50%';
            joystick.style.top = '50%';
            joystick.style.transform = 'translate(-50%, -50%)';
            clearInterval(joystickInterval);
        });

        function updateJoystickPosition(x, y) {
            const centerX = joystickCenterX;
            const centerY = joystickCenterY;
            const dx = x - centerX;
            const dy = y - centerY;
            const distance = Math.sqrt(dx * dx + dy * dy);
            const maxDistance = joystickArea.offsetWidth / 2 - joystick.offsetWidth / 2;
            let finalX = x;
            let finalY = y;
            if (distance > maxDistance) {
                const angle = Math.atan2(dy, dx);
                finalX = centerX + Math.cos(angle) * maxDistance;
                finalY = centerY + Math.sin(angle) * maxDistance;
            }
            lastJoystickX = finalX;
            lastJoystickY = finalY;
            joystick.style.left = finalX + 'px';
            joystick.style.top = finalY + 'px';
            joystick.style.transform = 'translate(-50%, -50%)';
        }
    }

    // Event listeners
    canvas.addEventListener('click', handleClick);
    canvas.addEventListener('touchstart', function(e) {
        e.preventDefault();
        const touch = e.touches[0];
        const clickEvent = new MouseEvent('click', {
            clientX: touch.clientX,
            clientY: touch.clientY
        });
        canvas.dispatchEvent(clickEvent);
    });

    document.addEventListener('keydown', (e) => {
        if (e.key === 'm' || e.key === 'M') {
            showMap = !showMap;
        }
        if (e.key === ' ') {
            attack();
        }
        if (['w', 'a', 's', 'd'].includes(e.key.toLowerCase())) {
            handleKeyMovement(e);
        }
    });

    // Initialize game
    function init() {
        initializeImages();
        renderHotbar();
        renderInventoryModal();
        initializeEntities();
        initializeMobileControls();
        updateInventoryUI();
        gameLoop();
    }

    let checkImagesInterval = setInterval(() => {
        if (imageCount === 0) {
            clearInterval(checkImagesInterval);
            init();
        }
    }, 100);
    initializeImages();

    // Prevent scrolling on modal open
    document.body.addEventListener("keydown", function(e) {
        if (!inventoryModal.classList.contains("closed") && (e.key === "ArrowUp" || e.key === "ArrowDown")) {
            e.preventDefault();
        }
    }, { passive:false });

})();