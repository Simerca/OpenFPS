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
            { pos: [0, 10, 0], size: [25, 1, 25] },
            { pos: [0, 16, 0], size: [15, 1, 15] },
            // Peripheral High Grounds
            { pos: [60, 8, 60], size: [20, 1, 20] },
            { pos: [-60, 8, 60], size: [20, 1, 20] },
            { pos: [60, 8, -60], size: [20, 1, 20] },
            { pos: [-60, 8, -60], size: [20, 1, 20] },
            // Sniping Perches
            { pos: [110, 12, 110], size: [10, 1, 10] },
            { pos: [-110, 12, 110], size: [10, 1, 10] },
            { pos: [110, 12, -110], size: [10, 1, 10] },
            { pos: [-110, 12, -110], size: [10, 1, 10] },
            // Intermediate steps
            { pos: [30, 4, 30], size: [10, 1, 10] },
            { pos: [-30, 4, 30], size: [10, 1, 10] },
            { pos: [30, 4, -30], size: [10, 1, 10] },
            { pos: [-30, 4, -30], size: [10, 1, 10] },
        ],
        walls: [
            // Outer Perimeter
            { pos: [125, 6, 0], size: [4, 12, 250] },
            { pos: [-125, 6, 0], size: [4, 12, 250] },
            { pos: [0, 6, 125], size: [250, 12, 4] },
            { pos: [0, 6, -125], size: [250, 12, 4] },
            // Inner Dividers - Sector A
            { pos: [45, 2, 0], size: [2, 4, 40] },
            { pos: [0, 2, 45], size: [40, 4, 2] },
            // Inner Dividers - Sector B
            { pos: [-45, 2, 0], size: [2, 4, 40] },
            { pos: [0, 2, -45], size: [40, 4, 2] },
        ],
        towers: [
            { pos: [0, 10, 0], size: [8, 20, 8] }, // Central Obelisk
            { pos: [90, 8, 90], size: [12, 16, 12] },
            { pos: [-90, 8, 90], size: [12, 16, 12] },
            { pos: [90, 8, -90], size: [12, 16, 12] },
            { pos: [-90, 8, -90], size: [12, 16, 12] },
            // Gate Towers
            { pos: [0, 8, 110], size: [15, 16, 10] },
            { pos: [0, 8, -110], size: [15, 16, 10] },
        ],
        ramps: [], // Removed slanted ramps
        wallrides: [
            // Spire spiral
            { pos: [10, 10, 10], size: [1, 20, 12], stripe: true },
            { pos: [-10, 10, -10], size: [1, 20, 12], stripe: true },
            // Perimeter challenge
            { pos: [115, 6, 60], size: [2, 12, 80], multiStripe: true },
            { pos: [-115, 6, -60], size: [2, 12, 80], multiStripe: true },
        ],
        wallridePlatforms: [
            { pos: [0, 21, 0], size: [15, 1, 15] }, // Spire Crown
            { pos: [110, 14, 100], size: [12, 1, 10] },
            { pos: [-110, 14, -100], size: [12, 1, 10] },
        ],
        pillars: [
            { pos: [80, 8, 0], size: [5, 16, 5], top: true, rings: 3 },
            { pos: [-80, 8, 0], size: [5, 16, 5], top: true, rings: 3 },
            { pos: [0, 8, 80], size: [5, 16, 5], top: true, rings: 3 },
            { pos: [0, 8, -80], size: [5, 16, 5], top: true, rings: 3 },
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
        ground: { size: [420, 1, 200], color: 0x1a1a2e },
        platforms: [
            // Red spawn area
            { pos: [180, 5, 0], size: [40, 1, 60] },
            { pos: [160, 8, 40], size: [20, 1, 20] },
            { pos: [160, 8, -40], size: [20, 1, 20] },
            // Blue spawn area
            { pos: [-180, 5, 0], size: [40, 1, 60] },
            { pos: [-160, 8, 40], size: [20, 1, 20] },
            { pos: [-160, 8, -40], size: [20, 1, 20] },
            // Mid platforms along payload path
            { pos: [130, 4, 30], size: [25, 1, 20] },
            { pos: [-130, 4, -30], size: [25, 1, 20] },
            { pos: [90, 6, 25], size: [20, 1, 15] },
            { pos: [-90, 6, -25], size: [20, 1, 15] },
            { pos: [50, 8, -10], size: [20, 1, 20] },
            { pos: [-50, 8, 10], size: [20, 1, 20] },
            // Center control point
            { pos: [0, 10, 0], size: [30, 1, 30] },
            { pos: [0, 14, 0], size: [15, 1, 15] },
            // High ground flanks
            { pos: [100, 12, -50], size: [18, 1, 15] },
            { pos: [-100, 12, 50], size: [18, 1, 15] },
            { pos: [60, 10, 50], size: [15, 1, 12] },
            { pos: [-60, 10, -50], size: [15, 1, 12] },
            // Sniper perches
            { pos: [140, 15, 60], size: [12, 1, 10] },
            { pos: [-140, 15, -60], size: [12, 1, 10] },
            { pos: [0, 18, 60], size: [15, 1, 10] },
            { pos: [0, 18, -60], size: [15, 1, 10] },
        ],
        walls: [
            // Outer boundaries
            { pos: [210, 12, 0], size: [2, 24, 200] },
            { pos: [-210, 12, 0], size: [2, 24, 200] },
            { pos: [0, 12, 100], size: [420, 24, 2] },
            { pos: [0, 12, -100], size: [420, 24, 2] },
            // Cover walls along path - Red side
            { pos: [150, 4, 20], size: [2, 8, 25] },
            { pos: [150, 4, -20], size: [2, 8, 25] },
            { pos: [110, 5, 40], size: [30, 10, 2] },
            { pos: [110, 5, -10], size: [20, 10, 2] },
            // Cover walls along path - Blue side
            { pos: [-150, 4, -20], size: [2, 8, 25] },
            { pos: [-150, 4, 20], size: [2, 8, 25] },
            { pos: [-110, 5, -40], size: [30, 10, 2] },
            { pos: [-110, 5, 10], size: [20, 10, 2] },
            // Mid barriers
            { pos: [70, 4, 0], size: [2, 8, 30] },
            { pos: [-70, 4, 0], size: [2, 8, 30] },
            { pos: [30, 6, 25], size: [25, 12, 2] },
            { pos: [-30, 6, -25], size: [25, 12, 2] },
            // Center cover
            { pos: [15, 6, 15], size: [2, 12, 15] },
            { pos: [-15, 6, -15], size: [2, 12, 15] },
        ],
        towers: [
            // Corner towers
            { pos: [180, 15, 80], size: [10, 30, 10] },
            { pos: [-180, 15, -80], size: [10, 30, 10] },
            { pos: [180, 15, -80], size: [10, 30, 10] },
            { pos: [-180, 15, 80], size: [10, 30, 10] },
            // Mid towers
            { pos: [100, 12, 60], size: [8, 24, 8] },
            { pos: [-100, 12, -60], size: [8, 24, 8] },
            { pos: [50, 10, 45], size: [6, 20, 6] },
            { pos: [-50, 10, -45], size: [6, 20, 6] },
            // Center obelisks
            { pos: [25, 8, 0], size: [5, 16, 5] },
            { pos: [-25, 8, 0], size: [5, 16, 5] },
        ],
        ramps: [
            // Red side access
            { pos: [165, 4, 0], rot: [0, 0, -0.25], size: [15, 0.5, 12] },
            { pos: [145, 6, 50], rot: [0.3, 0, 0], size: [12, 0.5, 10] },
            // Blue side access
            { pos: [-165, 4, 0], rot: [0, 0, 0.25], size: [15, 0.5, 12] },
            { pos: [-145, 6, -50], rot: [-0.3, 0, 0], size: [12, 0.5, 10] },
            // Mid access ramps
            { pos: [75, 5, 30], rot: [0.25, 0.5, 0], size: [10, 0.5, 8] },
            { pos: [-75, 5, -30], rot: [-0.25, -0.5, 0], size: [10, 0.5, 8] },
            // Center ramps
            { pos: [12, 5, 0], rot: [0, 0, -0.35], size: [10, 0.5, 8] },
            { pos: [-12, 5, 0], rot: [0, 0, 0.35], size: [10, 0.5, 8] },
            { pos: [0, 12, 12], rot: [0.4, 0, 0], size: [8, 0.5, 8] },
            { pos: [0, 12, -12], rot: [-0.4, 0, 0], size: [8, 0.5, 8] },
        ],
        wallrides: [
            // Long flanking walls
            { pos: [120, 10, 70], size: [80, 20, 2], stripe: true },
            { pos: [-120, 10, -70], size: [80, 20, 2], stripe: true },
            // Mid corridor walls
            { pos: [60, 8, 30], size: [2, 16, 40], multiStripe: true },
            { pos: [-60, 8, -30], size: [2, 16, 40], multiStripe: true },
            // Center arena walls
            { pos: [0, 12, 40], size: [50, 24, 2], stripe: true },
            { pos: [0, 12, -40], size: [50, 24, 2], stripe: true },
            // Spawn connectors
            { pos: [170, 8, 55], size: [2, 16, 30], arrow: true },
            { pos: [-170, 8, -55], size: [2, 16, 30], arrow: true },
        ],
        wallridePlatforms: [
            { pos: [120, 18, 70], size: [15, 1, 8] },
            { pos: [-120, 18, -70], size: [15, 1, 8] },
            { pos: [60, 14, 50], size: [10, 1, 8] },
            { pos: [-60, 14, -50], size: [10, 1, 8] },
            { pos: [0, 22, 40], size: [12, 1, 6] },
            { pos: [0, 22, -40], size: [12, 1, 6] },
        ],
        pillars: [
            { pos: [130, 8, 0], size: [4, 16, 4], top: true, rings: 2 },
            { pos: [-130, 8, 0], size: [4, 16, 4], top: true, rings: 2 },
            { pos: [80, 10, 45], size: [3, 20, 3], top: true, rings: 3 },
            { pos: [-80, 10, -45], size: [3, 20, 3], top: true, rings: 3 },
            { pos: [40, 8, 30], size: [3, 16, 3], top: true },
            { pos: [-40, 8, -30], size: [3, 16, 3], top: true },
        ],
        decorations: {
            positions: [
                [170, 0.25, 30], [-170, 0.25, -30],
                [130, 0.25, 50], [-130, 0.25, -50],
                [90, 0.25, 40], [-90, 0.25, -40],
                [50, 0.25, 30], [-50, 0.25, -30],
                [20, 0.25, 20], [-20, 0.25, -20],
                [100, 0.25, -30], [-100, 0.25, 30],
                [60, 0.25, -45], [-60, 0.25, 45],
            ],
            lights: [
                { pos: [0, 50, 0], color: 0xffffff, intensity: 60, distance: 400 },
                { pos: [180, 25, 0], color: 0xff3333, intensity: 40, distance: 180 },
                { pos: [-180, 25, 0], color: 0x3366ff, intensity: 40, distance: 180 },
                { pos: [100, 20, 50], color: 0xff6644, intensity: 25, distance: 100 },
                { pos: [-100, 20, -50], color: 0x4466ff, intensity: 25, distance: 100 },
                { pos: [0, 30, 60], color: 0x00ffcc, intensity: 30, distance: 120 },
                { pos: [0, 30, -60], color: 0xff00cc, intensity: 30, distance: 120 },
            ]
        }
    },
    arena_new: {
        "name": "New Arena",
        "ground": {
          "size": [
            160,
            1,
            160
          ],
          "color": 3816010
        },
        "platforms": [
          {
            "pos": [
              0,
              5,
              0
            ],
            "size": [
              10,
              1,
              10
            ]
          }
        ],
        "walls": [
          {
            "pos": [
              0,
              2,
              10
            ],
            "size": [
              1,
              4,
              6
            ]
          }
        ],
        "towers": [
          {
            "pos": [
              20,
              4,
              20
            ],
            "size": [
              4,
              8,
              4
            ]
          }
        ],
        "ramps": [
          {
            "pos": [
              10,
              2.5,
              0
            ],
            "size": [
              8,
              0.5,
              4
            ],
            "rot": [
              0,
              0,
              -0.4
            ]
          }
        ],
        "wallrides": [
          {
            "pos": [
              30,
              5,
              15
            ],
            "size": [
              1,
              10,
              20
            ],
            "stripe": true
          }
        ],
        "wallridePlatforms": [
          {
            "pos": [
              30,
              9,
              28
            ],
            "size": [
              8,
              1,
              6
            ]
          }
        ],
        "pillars": [
          {
            "pos": [
              15,
              7,
              40
            ],
            "size": [
              3,
              14,
              3
            ],
            "top": true,
            "rings": 3
          }
        ],
        "decorations": {
          "positions": [
            [
              15,
              0.25,
              15
            ]
          ],
          "lights": [
            {
              "pos": [
                0,
                20,
                0
              ],
              "color": 16777215,
              "intensity": 20,
              "distance": 80
            }
          ]
        }
      }
};

