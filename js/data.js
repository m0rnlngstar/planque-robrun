/* Données du jeu — informations communautaires, non officielles.
   Sources : wikis communautaires et vérifications en jeu (voir pages outils). */
window.DATA = (function () {
  const GAME = {
    appid: 4262460,
    steam: 'https://store.steampowered.com/app/4262460/ROB_RUN/',
    studio: 'Kefir',
    earlyAccess: Date.UTC(2026, 10, 4),
    // Fin de saison : 5 janv. 2027 02:00 JST
    seasonEnd: Date.UTC(2027, 0, 4, 17, 0),
    wipeDays: 7,
    lastUpdate: {
      date: Date.UTC(2026, 11, 10), version: '0.7.2.4074',
      title: 'Mode solo : nouvelle ville « SOLO »',
      text: 'La mise à jour ajoute une ville jouable en solo, séparée des serveurs EU / US-Est.',
    },
  };

  /* ---------- Table de collection ---------- */
  const REWARDS = {
    basic: { label: 'Basique', crate: 'Caisse de collection', value: 50000 },
    additional: { label: 'Additionnel', crate: 'Caisse de collection', value: 50000, unlock: true },
    special: { label: 'Spécial', crate: 'Caisse de collection rare', value: 150000, unlock: true },
    unique: { label: 'Unique', crate: 'Caisse de collection unique', value: 500000, unlock: true },
  };
  const s = (id, cat, name, items) => ({ id, cat, name, items: items.map(x => Array.isArray(x) ? { n: x[0], q: x[1] } : { n: x, q: 1 }) });
  const COLLECTION = [
    s('B1', 'basic', 'Alcools', ['Black Pirate Bottle', 'Severka Bottle', 'Happy Forester Bottle', ['Alcohol', 10]]),
    s('B2', 'basic', 'Pièces auto', ['Spark Plugs', 'Car Headlight', 'DW-04', ['Car Parts', 10]]),
    s('B3', 'basic', 'Plein air', ['Field Ration', 'Laser Rangefinder', 'Binoculars', ['Carabiner Set', 10]]),
    s('B4', 'basic', 'Entretien d’armes', ['Gun Cleaning Kit', 'Gun Grease', 'Basic Gunpowder Kit', ['Weapon Parts', 10]]),
    s('B5', 'basic', 'Bijoux', ['SUGI Earrings', 'PEGIUET Watch', 'CHIPARDI Necklace', ['Costume Jewelry', 10]]),
    s('B6', 'basic', 'Médical', ['Vial With Supplements', 'Vial With Vaccine', 'Ophthalmoscope', ['Medications', 10]]),
    s('B7', 'basic', 'Électronique', ['AIR-P Laptop', 'G-FLOW Smartphone', 'AIRHEADS Headphones', ['Electronics', 10]]),

    s('A1', 'additional', 'Grands crus', ['Fine Wine Bottle', 'Diamond Breeze Bottle', 'Omega Bottle', ['Alcohol', 10]]),
    s('A2', 'additional', 'Accessoires auto', ['Cheap Car Stereo', 'Affordable Dashcam', 'Hanging Dice', ['Car Parts', 10]]),
    s('A3', 'additional', 'Camping', ['Camping Stove', 'Snap-Snap Lighter', 'Steel Carabiner', ['Carabiner Set', 10]]),
    s('A4', 'additional', 'Navigation', ['Gyroscope', 'Modern Compass', 'Imperial Collectible Knife', ['Weapon Parts', 10]]),
    s('A5', 'additional', 'Joaillerie', ['MAFFI Earrings', 'ALON GIA Ring', 'ALON GIA Necklace', ['Costume Jewelry', 10]]),
    s('A6', 'additional', 'Pharmacie', ['Thermometer', 'Vial With Illegal Drug', 'Burex Condoms', ['Medications', 10]]),
    s('A7', 'additional', 'Gaming', ['Key-Ten-Do Console', 'MS MIC Headphones', 'D-MAX Smartphone', ['Electronics', 10]]),

    s('S1', 'special', 'Collectionneur', ['CollectiToy #3 Figure', 'Old Huba Cigars', 'Mystic Card Chronicles Deck']),
    s('S2', 'special', 'Soirée chic', ['Eclipse Bottle', 'PENARAI Watch', 'REFIER Necklace']),
    s('S3', 'special', 'Arsenal', ['Cyber Collectible Knife', 'Standard Gunpowder Kit', 'Reinforced Carabiner']),
    s('S4', 'special', 'Cockpit', ['Steering Wheel', 'Dashcam', 'HUBRID Laptop']),
    s('S5', 'special', 'Laboratoire', ['Deity Statue', 'Vial With Liquid', 'Glucometer']),
    s('S6', 'special', 'Salon gaming', ['ZTX Console', 'DS MAX Headphones', 'MAFFI Ring']),
    s('S7', 'special', 'Culture pop', ['DIGITAL SOUL Comic Book', 'LACROCAS Perfume', 'Zipit Condoms']),
    s('S8', 'special', 'Porte-bonheur', ['Deity Statue', 'Car Perfume', 'Racer Keychain']),
    s('S9', 'special', 'Bricoleur', [['Old Pocket Bottle', 4], 'Premium Multitool', ['RedOlive Lighter', 2]]),
    s('S10', 'special', 'Armurier pro', ['Professional Gun Cleaning Kit', 'Professional Gun Grease', 'Ballistic Chronograph']),

    s('U1', 'unique', 'Nuit noire', ['Nightfall Collectible Knife', 'SkyDragon Lighter', 'DUCHEE Perfume']),
    s('U2', 'unique', 'Bureau du boss', ['PD STATION Laptop', 'Pit Bull Bobblehead', 'PRIDE Ring']),
    s('U3', 'unique', 'Précision', ['High-precision Stove', 'Joker\'s Choice Deck', 'Refined Gunpowder Kit']),
    s('U4', 'unique', 'Tactique', ['Premium Car Compressor', 'Tuver Phone', 'Modern Tactical Binoculars']),
    s('U5', 'unique', 'Luxe', ['Krystal Authority Bottle', 'POLEX Watch', 'Playgirl Condoms']),
    s('U6', 'unique', 'Drone', ['Beat Head Headphones', 'Tactical Carabiner', 'Drone Controller']),
    s('U7', 'unique', 'Héros', ['MASK Comic Book', 'PENARAI Necklace', 'Royal Motors Emblem']),
    s('U8', 'unique', 'Beauté', ['OPALINE Magazine', 'AMINA Earrings', 'Cosmetic Ampule']),
    s('U9', 'unique', 'Atelier', ['Dental Loupes', 'Synthetic Gun Grease', 'Collectible Multitool']),
    s('U10', 'unique', 'Édition limitée', ['CollectiToy x TA', 'Premium Dashcam', 'Eason McKinley Card']),
  ];

  /* ---------- Décodeur ---------- */
  const DECODER_BUILDINGS = [
    { id: 'trailer', name: 'Caravane', base: 5, slots: 9 },
    { id: 'house', name: 'Petite maison', base: 15, slots: 27 },
    { id: 'grow', name: 'Salle de culture', base: 5, slots: 9 },
    { id: 'lab', name: 'Labo chimique', base: 3, slots: 6 },
    { id: 'workshop', name: 'Atelier', base: 5, slots: 9 },
    { id: 'warehouse', name: 'Entrepôt', base: 10, slots: 15 },
    { id: 'garage', name: 'Garage', base: 4, slots: 6 },
    { id: 'biggarage', name: 'Grand garage', base: 6, slots: 12 },
    { id: 'fence1', name: 'Clôture grillagée', base: 2, slots: 3, fence: true },
    { id: 'fence2', name: 'Clôture en tôle', base: 5, slots: 6, fence: true },
    { id: 'fence3', name: 'Mur en béton', base: 10, slots: 9, fence: true },
  ];
  const FUSES = [
    { v: 0, label: 'Vide', key: 'empty' },
    { v: 1, label: 'Peu commun', key: 'unc' },
    { v: 3, label: 'Épique', key: 'epic' },
    { v: 5, label: 'Légendaire', key: 'leg' },
  ];
  const DECODERS = [
    { key: 'leg', label: 'Légendaire', pts: 5, value: 40000 },
    { key: 'epic', label: 'Épique', pts: 3, value: 13000 },
    { key: 'unc', label: 'Peu commun', pts: 1, value: 1000 },
  ];
  const DECODER_SECONDS = 12;

  /* ---------- Shipments (arbre de recherche) ---------- */
  // [id, nom, coût recherche, rareté, tier boutique, parent, peine (années), prix achat]
  const n = (id, name, cost, rarity, tier, parent = null, jail = 0, buy = null) => ({ id, name, cost, rarity, tier, parent, jail, buy });
  const SHIPMENTS = {
    vehicles: {
      label: 'Véhicules', total: 24, complete: true,
      nodes: [
        n('tensa', 'Fukurou Tensa', 50000, 'unc', 1),
        n('ecu', 'ECU', 30000, 'unc', 1, 'tensa'),
        n('ecu2', 'ECU amélioré', 160000, 'epic', 2, 'ecu'),
        n('ecu3', 'ECU haute performance', 260000, 'leg', 3, 'ecu2'),
        n('rack', 'Crémaillère de direction', 100000, 'epic', 2, 'tensa'),
        n('rotor', 'Disques de course', 100000, 'epic', 2, 'rack', 75),
        n('rack2', 'Crémaillère renforcée', 220000, 'leg', 3, 'rack'),
        n('ic', 'Intercooler', 120000, 'epic', 2, 'tensa'),
        n('ic2', 'Intercooler amélioré', 200000, 'leg', 3, 'ic'),
        n('royale', 'Royal E', 200000, 'epic', 2, 'tensa'),
        n('turbo', 'Kit turbo', 110000, 'epic', 2, 'royale'),
        n('turbo2', 'Kit turbo amélioré', 210000, 'leg', 3, 'turbo'),
        n('lhwild', 'Longhorn Wild', 500000, 'leg', 3, 'royale'),
        n('buletti', 'Buletti Soltempra', 2000000, 'exo', 3, 'lhwild'),
        n('van', 'Longhorn Van', 50000, 'unc', 1, null, 0, 180000),
        n('bag', 'Sac de coffre', 20000, 'unc', 1, 'van'),
        n('bag2', 'Grand sac de coffre', 130000, 'epic', 2, 'bag'),
        n('bag3', 'Sac de coffre XL', 220000, 'leg', 3, 'bag2'),
        n('titan', 'Longhorn Titan', 200000, 'epic', 2, 'van'),
        n('roof', 'Galerie de toit', 150000, 'epic', 2, 'titan'),
        n('roof2', 'Galerie renforcée', 250000, 'leg', 3, 'roof'),
        n('radio', 'Radio police embarquée', 200000, 'leg', 3, 'titan', 275),
        n('royalj', 'Royal J', 500000, 'leg', 3, 'titan'),
        n('romanov', 'Romanov R8', 2000000, 'exo', 3),
      ],
    },
    gadgets: {
      label: 'Gadgets', total: 11, complete: false,
      nodes: [n('minidrill', 'Mini Drill', 100000, 'epic', 2, null, 0, 18000)],
    },
    weapons: { label: 'Armes', total: 42, complete: false, nodes: [] },
    gear: { label: 'Équipement', total: 20, complete: false, nodes: [] },
    furniture: { label: 'Mobilier', total: 29, complete: false, nodes: [] },
    production: { label: 'Production', total: 19, complete: false, nodes: [] },
    deeds: { label: 'Titres & badges', total: 9, complete: false, nodes: [] },
    building: { label: 'Construction', total: 17, complete: false, nodes: [] },
  };
  const SHIPMENTS_TOTAL_COST = 36132000;
  const RARITY = {
    unc: { label: 'Peu commun', cls: 'r-unc' },
    epic: { label: 'Épique', cls: 'r-epic' },
    leg: { label: 'Légendaire', cls: 'r-leg' },
    exo: { label: 'Exotique', cls: 'r-exo' },
  };

  /* ---------- Clés & coffres ---------- */
  // drills = gros coffres à percer (Mini Drill). est = estimé
  const DISTRICTS = [
    { id: 'sunny', name: 'Sunny Beach', color: '#f6b73c', buildings: [
      { id: 'sb-conv', pos: [22.1, 60.0], name: 'Supérette', drills: 1, est: true, keys: ['Room Key', 'Safe Key'] },
      { id: 'sb-elec', pos: [32.2, 62.6], name: 'Magasin d’électronique', drills: 0, keys: ['Safe Key'] },
      { id: 'sb-equip', pos: [28.8, 60.4], name: 'Magasin d’équipement (Ouest)', drills: 2, est: true, keys: ['Room Key'] },
      { id: 'sb-grand', pos: [25.0, 50.7], name: 'Grand Hotel', drills: 2, est: true, keys: ['Keycard'], note: 'Réserve cachée' },
      { id: 'sb-gun', pos: [27.9, 64.1], name: 'Armurerie (Ouest)', drills: 2, est: true, keys: ['Room Key'] },
      { id: 'sb-jewel', pos: [20.1, 58.3], name: 'Bijouterie (Ouest)', drills: 0, keys: [] },
      { id: 'sb-cafe', pos: [26.7, 82.7], name: 'Café Ocean Breeze (jetée)', drills: 0, keys: ['Safe Key'] },
      { id: 'sb-pharma', pos: [31.5, 62.7], name: 'Pharmacie', drills: 1, est: true, keys: ['Room Key', 'Safe Key'] },
      { id: 'sb-reef', pos: [24.3, 67.3], name: 'Reef Hotel', drills: 2, est: true, keys: ['Room Key', 'Safe Key'] },
      { id: 'sb-seasons', pos: [30.1, 67.7], name: 'Seasons Hotel', drills: 0, keys: ['Safe Key'] },
      { id: 'sb-strip', pos: [15.6, 66.5], name: 'Strip club (salon VIP)', drills: 2, keys: ['Room Key', 'Safe Key'] },
    ] },
    { id: 'down', name: 'Downtown', color: '#5ec8f2', buildings: [
      { id: 'dt-conv', pos: [88.6, 46.5], name: 'Supérette (nord)', drills: 1, est: true, keys: ['Room Key', 'Safe Key'] },
      { id: 'dt-conv2', pos: [84.4, 58.6], name: 'Supérette (centre)', drills: 0, keys: [], note: 'Clés et coffres pas encore recensés' },
      { id: 'dt-elec', pos: [66.5, 47.9], name: 'Magasin d’électronique', drills: 0, keys: [] },
      { id: 'dt-equip', pos: [74.3, 74.2], name: 'Magasin d’équipement (Est)', drills: 2, est: true, keys: ['Room Key'] },
      { id: 'dt-gas', pos: [68.5, 57.8], name: 'Station-service', drills: 3, keys: ['Room Key ×2', 'Safe Key'], note: 'Salle gauche ×1, salle droite ×2 (confirmé)' },
      { id: 'dt-gun', pos: [82.8, 74.5], name: 'Armurerie (Est)', drills: 2, est: true, keys: ['Room Key'] },
      { id: 'dt-jewel', pos: [77.4, 63.3], name: 'Bijouterie (Est)', drills: 0, keys: [] },
      { id: 'dt-bank', pos: [75.6, 37.4], name: 'Looty Bay Bank', drills: 3, est: true, keys: ['ID Card'], note: 'Salle de l’or' },
      { id: 'dt-pharma', pos: [77.2, 58.5], name: 'Pharmacie', drills: 1, est: true, keys: ['Room Key', 'Safe Key'] },
      { id: 'dt-cafe', pos: [68.9, 63.5], name: 'Café Rusty Burgers', drills: 0, keys: ['Safe Key'] },
    ] },
    { id: 'hills', name: 'Loraine Hills', color: '#8ee07a', buildings: [
      { id: 'lh-mansion', pos: [23.4, 30.1], name: 'Manoir de l’aristocrate', drills: 0, keys: ['Safe Key'] },
      { id: 'lh-cne', pos: [32.3, 27.3], name: 'Cottage n°3 (nord-est, cave à herbe)', drills: 2, keys: ['Keycard'], note: 'Confirmé' },
      { id: 'lh-c4', pos: [32.3, 31.6], name: 'Cottage n°4', drills: 0, keys: ['Safe Key'] },
      { id: 'lh-c5', pos: [28.0, 32.2], name: 'Cottage n°5', drills: 1, est: true, keys: ['Room Key'] },
      { id: 'lh-lux', pos: [29.1, 27.1], name: 'Cottage de luxe', drills: 0, keys: [] },
    ] },
    { id: 'palm', name: 'Palmside', color: '#e47cf0', buildings: [
      { id: 'pm-gallery', pos: [49.8, 75.6], name: 'Galerie d’art', drills: 2, est: true, keys: ['Keycard'], note: 'Salle forte' },
      { id: 'pm-police', pos: [46.8, 64.6], name: 'Commissariat', drills: 3, keys: ['Keycard', 'ID Card'], note: 'Salle des scellés (×3) + armurerie (ID Card)' },
    ] },
  ];
  /* Cartes de Looty Bay. Positions des bâtiments (pos) en % de l'image satellite,
     relevées d'après la carte légendée de robrundb.com. */
  const MAPS = {
    sat: { label: 'Satellite', src: 'https://img.robrundb.com/game/maps/city-sat/base.jpg', ratio: 4096 / 4217, credit: 'robrundb.com' },
    flat: {
      label: 'Plan', tiles: 'https://static.metaforge.app/rob-run/maptiles-game/looty-bay/tiles/{z}/{x}/{y}.webp', ratio: 1, credit: 'metaforge.app',
      // recalage satellite → plan (superposition des îles à 95 %)
      fromSat: ([x, y]) => [0.985 * x + 2.734, 1.0119 * y - 0.391],
    },
  };
  const MINI_DRILL = { price: 18000, research: 100000, shop: 'Black Market tier II' };

  /* ---------- Culture ---------- */
  const GROW = {
    baseMin: 60,
    // buy : prix d'achat (par table), research : coût de recherche Shipments (payé une seule fois)
    mods: [
      { id: 'fan', name: 'Ventilateur', bonus: 0.12, buy: 25000, research: 100000 },
      { id: 'pump', name: 'Pompe à eau', bonus: 0.14, buy: 70000, research: 200000 },
      { id: 'uv', name: 'Lampe UV', bonus: 0.24, buy: 250000, research: 500000 },
    ],
    // Achats pour la rentabilité (guides communautaires, déc. 2026 ; la recherche peut varier selon le serveur)
    // Salle de culture : 6 tables maximum. La table n'est pas fournie avec la salle.
    costs: {
      room: { buy: 100000, research: 150000 },
      table: { buy: 40000, research: 30000 },
    },
    maxTables: 6,
    // 6 plantes par table ; les modules ne prennent pas d'emplacement. La plante repousse seule après chaque récolte.
    slots: 6,
    // Sachets par plante et par récolte : 2 à 4, moyenne 3.
    // Base voisine d'un Réservoir (Rivertown, zone niveau 2 ; Highlands, niveau 3) : 50 % de chances
    // d'une récolte supplémentaire, soit +50 % en moyenne → 4,5 sachets
    bags: { avg: 3, reservoir: 4.5 },
    // Rareté de la plante = couleur, et prix de revente de base d'un sachet
    strains: [
      // bush : prix d'une plante (Growing Bush) chez le Smuggler, si on ne la trouve pas en loot
      { key: 'unc', color: 'Verte', label: 'Peu commun', price: 4000, bush: 20000 },
      { key: 'epic', color: 'Violette', label: 'Épique', price: 6000, bush: 30000 },
      { key: 'leg', color: 'Orange', label: 'Légendaire', price: 8000, bush: 40000 },
    ],
  };

  /* ---------- Serveurs ---------- */
  const SERVERS = {
    // Nouveaux serveurs quotidiens
    eu: { label: 'EU', tz: 'UTC', hour: 17 },
    us: { label: 'US-Est', tz: 'America/New_York', hour: 20 },
    types: [
      { id: 'first', label: 'First-Timers', desc: 'Aucune condition d’accès.' },
      { id: 'vet', label: 'Veterans', desc: '500+ ans de prison cumulés ou ≥ 17,99 $ d’achats en jeu, + PC avec TPM 2.0 et Secure Boot (MAJ du 01/12).' },
      { id: 'repeat', label: 'Repeat Offenders', desc: 'Pas encore sélectionnable (en développement).' },
    ],
  };

  /* ---------- Médias officiels (page Steam du jeu, © Kefir) ---------- */
  const SS = {
    jewelry: '258546065bdba3f2dc14b476a6c0ba8caaf5b367',
    police: '021a08079176959be882c88607b13727f49c470f',
    prison: '838584dd1348b5a85f8e9bc840fbfe2b689f556c',
    garage: '58c183d67d59bf7cfd5ab0554b452d4e4e371102',
    tree: 'e16f10d92eeb37401f77be4fdee0d7cab70d4b6a',
    chase: '635f462aadd36021294570ee7fcec41e47f7e935',
    casino: 'd3148b4932f42f285dd9be32f9db344bdcca8414',
    market: 'b2afb85bac906472d1fc5240c3c566659ccba7a9',
    house: '563949646eef0f9de2a6fa1f78d79bbdbbfd85dc',
    worldmap: '7197f6af9de1f0a0c5bf5d31b807957131782a2a',
  };
  const STEAM_CDN = 'https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/4262460/';
  const MEDIA = {
    credit: 'Images : page Steam officielle de ROB RUN © Kefir',
    shot: (key, size = '600x338') => `${STEAM_CDN}${SS[key]}/ss_${SS[key]}.${size}.jpg`,
    header: STEAM_CDN + 'db8e0cf43c9475b96fb9446b4908de79fcb9f619/header.jpg',
    gallery: [
      ['jewelry', 'Braquage de bijouterie'], ['police', 'La police débarque'], ['chase', 'Course-poursuite'],
      ['prison', 'La prison et son compteur de peine'], ['garage', 'Planque, labo et garage'], ['house', 'Construire sa base'],
      ['casino', 'Le casino'], ['market', 'Le Black Market'], ['tree', 'L’arbre Shipments'], ['worldmap', 'La carte du monde'],
    ],
    // Bannière de chaque outil
    tools: { collection: 'jewelry', decoder: 'house', shipments: 'market', weapons: 'chase', keys: 'police', grow: 'garage', players: 'casino', wipe: 'prison' },
  };

  return { MAPS, MEDIA, GAME, REWARDS, COLLECTION, DECODER_BUILDINGS, FUSES, DECODERS, DECODER_SECONDS, SHIPMENTS, SHIPMENTS_TOTAL_COST, RARITY, DISTRICTS, MINI_DRILL, GROW, SERVERS };
})();
