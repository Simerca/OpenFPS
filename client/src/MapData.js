export const MAPS = {
    arena_1: {
        name: "Hyper-Arena",
        ground: { size: [160, 1, 160], color: 0x3a3a4a },
        platforms: [
            { pos: [0, 5, 0], size: [12, 1, 12] },
            { pos: [0, 10, 0], size: [6, 1, 6] },
            { pos: [25, 3, 25], size: [10, 1, 10] },
            { pos: [-25, 3, 25], size: [10, 1, 10] },
            { pos: [25, 3, -25], size: [10, 1, 10] },
            { pos: [-25, 3, -25], size: [10, 1, 10] },
            { pos: [25, 6, 25], size: [5, 1, 5] },
            { pos: [-25, 6, -25], size: [5, 1, 5] },
            { pos: [0, 3, 30], size: [8, 1, 8] },
            { pos: [0, 3, -30], size: [8, 1, 8] },
            { pos: [30, 3, 0], size: [8, 1, 8] },
            { pos: [-30, 3, 0], size: [8, 1, 8] },
            { pos: [50, 3, 50], size: [12, 1, 12] },
            { pos: [-50, 3, 50], size: [12, 1, 12] },
            { pos: [50, 3, -50], size: [12, 1, 12] },
            { pos: [-50, 3, -50], size: [12, 1, 12] },
            { pos: [60, 5, 0], size: [10, 1, 10] },
            { pos: [-60, 5, 0], size: [10, 1, 10] },
            { pos: [0, 5, 60], size: [10, 1, 10] },
            { pos: [0, 5, -55], size: [10, 1, 10] },
            { pos: [50, 7, 50], size: [6, 1, 6] },
            { pos: [-50, 7, -50], size: [6, 1, 6] },
        ],
        walls: [
            { pos: [10, 2, 10], size: [1, 4, 6] },
            { pos: [-10, 2, 10], size: [1, 4, 6] },
            { pos: [10, 2, -10], size: [1, 4, 6] },
            { pos: [-10, 2, -10], size: [1, 4, 6] },
            { pos: [20, 1.5, 0], size: [1, 3, 10] },
            { pos: [-20, 1.5, 0], size: [1, 3, 10] },
            { pos: [0, 1.5, 20], size: [10, 3, 1] },
            { pos: [0, 1.5, -20], size: [10, 3, 1] },
            { pos: [45, 2.5, 45], size: [1, 5, 8] },
            { pos: [-45, 2.5, 45], size: [1, 5, 8] },
            { pos: [45, 2.5, -45], size: [1, 5, 8] },
            { pos: [-45, 2.5, -45], size: [1, 5, 8] },
            { pos: [55, 1.5, 0], size: [1, 3, 12] },
            { pos: [-55, 1.5, 0], size: [1, 3, 12] },
            { pos: [0, 1.5, 55], size: [12, 3, 1] },
        ],
        towers: [
            { pos: [40, 4, 40], size: [4, 8, 4] },
            { pos: [-40, 4, 40], size: [4, 8, 4] },
            { pos: [40, 4, -40], size: [4, 8, 4] },
            { pos: [-40, 4, -40], size: [4, 8, 4] },
            { pos: [70, 5, 70], size: [5, 10, 5] },
            { pos: [-70, 5, 70], size: [5, 10, 5] },
            { pos: [70, 5, -70], size: [5, 10, 5] },
            { pos: [-70, 5, -70], size: [5, 10, 5] },
        ],
        ramps: [
            { pos: [6, 2.5, 0], rot: [0, 0, -0.4], size: [8, 0.5, 4] },
            { pos: [-6, 2.5, 0], rot: [0, 0, 0.4], size: [8, 0.5, 4] },
            { pos: [0, 2.5, 6], rot: [0.4, 0, 0], size: [4, 0.5, 8] },
            { pos: [0, 2.5, -6], rot: [-0.4, 0, 0], size: [4, 0.5, 8] },
            { pos: [50, 1.5, 44], rot: [0.3, 0, 0], size: [6, 0.5, 6] },
            { pos: [-50, 1.5, 44], rot: [0.3, 0, 0], size: [6, 0.5, 6] },
            { pos: [50, 1.5, -44], rot: [-0.3, 0, 0], size: [6, 0.5, 6] },
            { pos: [-50, 1.5, -44], rot: [-0.3, 0, 0], size: [6, 0.5, 6] },
            { pos: [66, 2.5, 0], rot: [0, 0, -0.35], size: [6, 0.5, 4] },
            { pos: [-66, 2.5, 0], rot: [0, 0, 0.35], size: [6, 0.5, 4] },
        ],
        wallrides: [
            // Corridor 1
            { pos: [35, 5, 15], size: [1, 10, 20], stripe: true },
            { pos: [42, 5, 15], size: [1, 10, 20], stripe: true },
            // Corridor 2
            { pos: [-35, 5, -15], size: [1, 10, 20], stripe: true },
            { pos: [-42, 5, -15], size: [1, 10, 20], stripe: true },
            // Gap Challenge
            { pos: [0, 6, 45], size: [1, 12, 8], label: "1" },
            { pos: [6, 6, 45], size: [1, 12, 8], label: "2" },
            { pos: [12, 6, 45], size: [1, 12, 8], label: "3" },
            // Corner
            { pos: [-15, 5, 50], size: [1, 10, 15] },
            { pos: [-22, 5, 57], size: [15, 10, 1] },
            // Staircase
            { pos: [55, 3, -15], size: [1, 6, 8], arrow: true },
            { pos: [55, 5, -25], size: [1, 6, 8], arrow: true },
            { pos: [55, 7, -35], size: [1, 6, 8], arrow: true },
            { pos: [55, 9, -45], size: [1, 6, 8], arrow: true },
            // Arena Pillars
            { pos: [8, 4, 0], size: [2, 8, 2], topAccent: true },
            { pos: [-8, 4, 0], size: [2, 8, 2], topAccent: true },
            { pos: [0, 4, 8], size: [2, 8, 2], topAccent: true },
            { pos: [0, 4, -8], size: [2, 8, 2], topAccent: true },
            // Halfpipe
            { pos: [-55, 5, 20], size: [1, 10, 25], multiStripe: true },
            { pos: [-65, 5, 20], size: [1, 10, 25], multiStripe: true },
        ],
        wallridePlatforms: [
            { pos: [38.5, 9, 28], size: [8, 1, 6] },
            { pos: [-38.5, 9, -28], size: [8, 1, 6] },
            { pos: [18, 11, 45], size: [6, 1, 6] },
            { pos: [-28, 9, 57], size: [5, 1, 5] },
            { pos: [60, 13, -50], size: [8, 1, 8] },
            { pos: [-60, 9, 35], size: [12, 1, 6] },
        ],
        pillars: [
            { pos: [15, 7, 40], size: [3, 14, 3], top: true, rings: 3 },
            { pos: [-15, 7, -40], size: [3, 14, 3], top: true, rings: 3 },
            { pos: [60, 6, 30], size: [2.5, 12, 2.5], top: true, rings: 3 },
            { pos: [-60, 6, -30], size: [2.5, 12, 2.5], top: true, rings: 3 },
        ],
        decorations: {
            positions: [
                [15, 0.25, 15], [-15, 0.25, 15], [15, 0.25, -15], [-15, 0.25, -15],
                [35, 0.25, 0], [-35, 0.25, 0], [0, 0.25, 35], [0, 0.25, -35],
                [55, 0.25, 55], [-55, 0.25, 55], [55, 0.25, -55], [-55, 0.25, -55],
                [70, 0.25, 0], [-70, 0.25, 0], [0, 0.25, 70], [0, 0.25, -55]
            ],
            lights: [
                { pos: [0, 18, 0], color: 0xffffff, intensity: 20, distance: 80 },
                { pos: [50, 15, 50], color: 0x88aaff, intensity: 15, distance: 60 },
                { pos: [-50, 15, -50], color: 0xffaa88, intensity: 15, distance: 60 },
            ]
        }
    },
    arena_2: {
        name: "Neo-Citadel",
        ground: { size: [250, 1, 250], color: 0x1a1a2e },
        platforms: [
            // Central Hub
            { pos: [0, 15, 0], size: [25, 1, 25] },
            { pos: [0, 25, 0], size: [15, 1, 15] },
            // Peripheral High Grounds
            { pos: [60, 12, 60], size: [20, 1, 20] },
            { pos: [-60, 12, 60], size: [20, 1, 20] },
            { pos: [60, 12, -60], size: [20, 1, 20] },
            { pos: [-60, 12, -60], size: [20, 1, 20] },
            // Sniping Perches
            { pos: [110, 20, 110], size: [10, 1, 10] },
            { pos: [-110, 20, 110], size: [10, 1, 10] },
            { pos: [110, 20, -110], size: [10, 1, 10] },
            { pos: [-110, 20, -110], size: [10, 1, 10] },
            // Intermediate steps
            { pos: [30, 8, 30], size: [10, 1, 10] },
            { pos: [-30, 8, 30], size: [10, 1, 10] },
            { pos: [30, 8, -30], size: [10, 1, 10] },
            { pos: [-30, 8, -30], size: [10, 1, 10] },
        ],
        walls: [
            // Outer Perimeter
            { pos: [125, 10, 0], size: [4, 20, 250] },
            { pos: [-125, 10, 0], size: [4, 20, 250] },
            { pos: [0, 10, 125], size: [250, 20, 4] },
            { pos: [0, 10, -125], size: [250, 20, 4] },
            // Inner Dividers - Sector A
            { pos: [45, 3, 0], size: [2, 6, 40] },
            { pos: [0, 3, 45], size: [40, 6, 2] },
            // Inner Dividers - Sector B
            { pos: [-45, 3, 0], size: [2, 6, 40] },
            { pos: [0, 3, -45], size: [40, 6, 2] },
        ],
        towers: [
            { pos: [0, 20, 0], size: [8, 40, 8] }, // Central Obelisk
            { pos: [90, 15, 90], size: [12, 30, 12] },
            { pos: [-90, 15, 90], size: [12, 30, 12] },
            { pos: [90, 15, -90], size: [12, 30, 12] },
            { pos: [-90, 15, -90], size: [12, 30, 12] },
            // Gate Towers
            { pos: [0, 15, 110], size: [15, 30, 10] },
            { pos: [0, 15, -110], size: [15, 30, 10] },
        ],
        ramps: [
            { pos: [18, 4, 18], rot: [0.4, 0, -0.4], size: [12, 0.5, 6] },
            { pos: [-18, 4, 18], rot: [0.4, 0, 0.4], size: [12, 0.5, 6] },
            { pos: [18, 4, -18], rot: [-0.4, 0, -0.4], size: [12, 0.5, 6] },
            { pos: [-18, 4, -18], rot: [-0.4, 0, 0.4], size: [12, 0.5, 6] },
        ],
        wallrides: [
            // Spire spiral
            { pos: [10, 15, 10], size: [1, 30, 12], stripe: true },
            { pos: [-10, 15, -10], size: [1, 30, 12], stripe: true },
            // Perimeter challenge
            { pos: [115, 10, 60], size: [2, 20, 80], multiStripe: true },
            { pos: [-115, 10, -60], size: [2, 20, 80], multiStripe: true },
        ],
        wallridePlatforms: [
            { pos: [0, 41, 0], size: [15, 1, 15] }, // Spire Crown
            { pos: [110, 21, 100], size: [12, 1, 10] },
            { pos: [-110, 21, -100], size: [12, 1, 10] },
        ],
        pillars: [
            { pos: [80, 15, 0], size: [5, 30, 5], top: true, rings: 5 },
            { pos: [-80, 15, 0], size: [5, 30, 5], top: true, rings: 5 },
            { pos: [0, 15, 80], size: [5, 30, 5], top: true, rings: 5 },
            { pos: [0, 15, -80], size: [5, 30, 5], top: true, rings: 5 },
        ],
        decorations: {
            positions: [
                [35, 0.25, 35], [-35, 0.25, 35], [35, 0.25, -35], [-35, 0.25, -35],
                [70, 0.25, 70], [-70, 0.25, 70], [70, 0.25, -70], [-70, 0.25, -70],
                [100, 0.25, 100], [-100, 0.25, 100], [100, 0.25, -100], [-100, 0.25, -100],
            ],
            lights: [
                { pos: [0, 60, 0], color: 0x00ccff, intensity: 40, distance: 200 },
                { pos: [100, 30, 100], color: 0xff00ff, intensity: 25, distance: 120 },
                { pos: [-100, 30, -100], color: 0x00ff00, intensity: 25, distance: 120 },
                { pos: [100, 30, -100], color: 0xffff00, intensity: 25, distance: 120 },
                { pos: [-100, 30, 100], color: 0xff4400, intensity: 25, distance: 120 },
            ]
        }
    },
    arena_3: {
        name: "Nexus-Crossing",
        mode: "payload",
        ground: { size: [300, 1, 150], color: 0x24243e },
        platforms: [
            { pos: [120, 5, 0], size: [30, 1, 40] },
            { pos: [-120, 5, 0], size: [30, 1, 40] },
            { pos: [0, 8, 0], size: [40, 1, 20] },
            { pos: [60, 12, 30], size: [15, 1, 15] },
            { pos: [-60, 12, 30], size: [15, 1, 15] },
            { pos: [60, 12, -30], size: [15, 1, 15] },
            { pos: [-60, 12, -30], size: [15, 1, 15] },
        ],
        walls: [
            { pos: [150, 10, 0], size: [2, 20, 150] },
            { pos: [-150, 10, 0], size: [2, 20, 150] },
            { pos: [0, 10, 75], size: [300, 20, 2] },
            { pos: [0, 10, -75], size: [300, 20, 2] },
            { pos: [80, 5, 20], size: [60, 10, 2] },
            { pos: [-80, 5, 20], size: [60, 10, 2] },
            { pos: [80, 5, -20], size: [60, 10, 2] },
            { pos: [-80, 5, -20], size: [60, 10, 2] },
        ],
        towers: [
            { pos: [40, 15, 40], size: [8, 30, 8] },
            { pos: [-40, 15, 40], size: [8, 30, 8] },
            { pos: [40, 15, -40], size: [8, 30, 8] },
            { pos: [-40, 15, -40], size: [8, 30, 8] },
        ],
        ramps: [
            { pos: [30, 4, 0], rot: [0.26, 0, 0], size: [20, 0.5, 10] },
            { pos: [-30, 4, 0], rot: [0.26, 0, 0], size: [20, 0.5, 10] },
        ],
        wallrides: [
            { pos: [0, 15, 50], size: [100, 20, 1], stripe: true },
            { pos: [0, 15, -50], size: [100, 20, 1], stripe: true },
        ],
        wallridePlatforms: [
            { pos: [40, 25, 40], size: [10, 1, 10] },
            { pos: [-40, 25, 40], size: [10, 1, 10] },
        ],
        pillars: [
            { pos: [100, 10, 50], size: [4, 20, 4], top: true },
            { pos: [-100, 10, 50], size: [4, 20, 4], top: true },
        ],
        decorations: {
            positions: [
                [10, 0.25, 10], [-10, 0.25, 10], [140, 0.25, 0], [-140, 0.25, 0]
            ],
            lights: [
                { pos: [0, 40, 0], color: 0xffffff, intensity: 50, distance: 300 },
                { pos: [120, 20, 0], color: 0xff3333, intensity: 30, distance: 150 },
                { pos: [-120, 20, 0], color: 0x3333ff, intensity: 30, distance: 150 },
            ]
        }
    }
};
