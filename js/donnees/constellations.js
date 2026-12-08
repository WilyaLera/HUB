// =====================================================
// Les constellations d'Astarée, à leur vraie forme
//   Calculées à partir des vraies positions des étoiles (ascension droite,
//   déclinaison), ramenées dans un carré de 0 à 100. Nord en haut.
//   etoiles : [x, y, magnitude] (plus la magnitude est petite, plus l'étoile brille)
//   traits : les lignes qui relient les étoiles ; noms : le nom de chaque étoile
//   L'ordre des étoiles est l'ordre dans lequel elles s'allument.
// =====================================================

const CONSTELLATIONS = [
 {
  "code": "triangle",
  "nom": "Le Triangle",
  "etoiles": [
   [
    89.5,
    92.0,
    3.4
   ],
   [
    35.9,
    8.0,
    3.0
   ],
   [
    10.5,
    25.7,
    4.0
   ]
  ],
  "noms": [
   "α",
   "β",
   "γ"
  ],
  "traits": [
   [
    0,
    1
   ],
   [
    1,
    2
   ],
   [
    2,
    0
   ]
  ]
 },
 {
  "code": "belier",
  "nom": "Le Bélier",
  "etoiles": [
   [
    82.1,
    92.0,
    3.9
   ],
   [
    76.8,
    61.4,
    2.6
   ],
   [
    17.9,
    8.0,
    2.0
   ]
  ],
  "noms": [
   "Mesarthim",
   "Sheratan",
   "Hamal"
  ],
  "traits": [
   [
    0,
    1
   ],
   [
    1,
    2
   ]
  ]
 },
 {
  "code": "orion",
  "nom": "La ceinture d'Orion",
  "etoiles": [
   [
    92.0,
    18.5,
    2.2
   ],
   [
    51.2,
    53.1,
    1.7
   ],
   [
    8.0,
    81.5,
    1.8
   ]
  ],
  "noms": [
   "Mintaka",
   "Alnilam",
   "Alnitak"
  ],
  "traits": [
   [
    0,
    1
   ],
   [
    1,
    2
   ]
  ]
 },
 {
  "code": "croix",
  "nom": "La Croix du Sud",
  "etoiles": [
   [
    50.5,
    8.0,
    1.6
   ],
   [
    58.6,
    92.0,
    0.8
   ],
   [
    21.2,
    44.2,
    1.3
   ],
   [
    78.8,
    31.0,
    2.8
   ]
  ],
  "noms": [
   "Gacrux",
   "Acrux",
   "Mimosa",
   "δ"
  ],
  "traits": [
   [
    0,
    1
   ],
   [
    2,
    3
   ]
  ]
 },
 {
  "code": "fleche",
  "nom": "La Flèche",
  "etoiles": [
   [
    87.7,
    69.1,
    4.4
   ],
   [
    92.0,
    59.0,
    4.4
   ],
   [
    59.0,
    49.1,
    3.8
   ],
   [
    8.0,
    30.9,
    3.5
   ]
  ],
  "noms": [
   "β",
   "α",
   "δ",
   "γ"
  ],
  "traits": [
   [
    0,
    2
   ],
   [
    1,
    2
   ],
   [
    2,
    3
   ]
  ]
 },
 {
  "code": "cassiopee",
  "nom": "Cassiopée",
  "etoiles": [
   [
    92.0,
    56.1,
    2.3
   ],
   [
    67.0,
    72.8,
    2.2
   ],
   [
    54.1,
    46.1,
    2.4
   ],
   [
    30.8,
    49.1,
    2.7
   ],
   [
    8.0,
    27.2,
    3.4
   ]
  ],
  "noms": [
   "Caph",
   "Schedar",
   "γ",
   "Ruchbah",
   "Segin"
  ],
  "traits": [
   [
    0,
    1
   ],
   [
    1,
    2
   ],
   [
    2,
    3
   ],
   [
    3,
    4
   ]
  ]
 },
 {
  "code": "dauphin",
  "nom": "Le Dauphin",
  "etoiles": [
   [
    78.2,
    92.0,
    4.0
   ],
   [
    60.0,
    34.5,
    3.6
   ],
   [
    51.1,
    11.7,
    3.8
   ],
   [
    21.8,
    8.0,
    3.9
   ],
   [
    35.2,
    26.3,
    4.4
   ]
  ],
  "noms": [
   "ε",
   "β",
   "α",
   "γ",
   "δ"
  ],
  "traits": [
   [
    0,
    1
   ],
   [
    1,
    2
   ],
   [
    2,
    3
   ],
   [
    3,
    4
   ],
   [
    4,
    1
   ]
  ]
 },
 {
  "code": "lyre",
  "nom": "La Lyre",
  "etoiles": [
   [
    76.8,
    18.1,
    0.0
   ],
   [
    58.8,
    8.0,
    4.7
   ],
   [
    57.8,
    32.4,
    4.3
   ],
   [
    34.0,
    40.9,
    4.3
   ],
   [
    23.2,
    92.0,
    3.2
   ],
   [
    44.7,
    83.9,
    3.5
   ]
  ],
  "noms": [
   "Véga",
   "ε",
   "ζ",
   "δ",
   "γ",
   "β"
  ],
  "traits": [
   [
    0,
    1
   ],
   [
    0,
    2
   ],
   [
    2,
    3
   ],
   [
    3,
    4
   ],
   [
    4,
    5
   ],
   [
    5,
    2
   ]
  ]
 },
 {
  "code": "grandeourse",
  "nom": "La Grande Ourse",
  "etoiles": [
   [
    8.0,
    72.3,
    1.9
   ],
   [
    20.0,
    52.2,
    2.2
   ],
   [
    35.1,
    48.5,
    1.8
   ],
   [
    54.7,
    44.6,
    3.3
   ],
   [
    65.7,
    56.6,
    2.4
   ],
   [
    92.0,
    47.0,
    2.4
   ],
   [
    91.1,
    27.7,
    1.8
   ]
  ],
  "noms": [
   "Alkaïd",
   "Mizar",
   "Alioth",
   "Megrez",
   "Phecda",
   "Merak",
   "Dubhe"
  ],
  "traits": [
   [
    0,
    1
   ],
   [
    1,
    2
   ],
   [
    2,
    3
   ],
   [
    3,
    4
   ],
   [
    4,
    5
   ],
   [
    5,
    6
   ],
   [
    6,
    3
   ]
  ]
 }
];
