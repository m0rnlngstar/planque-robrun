/* Images du jeu (icônes et rendus © Kefir), hébergées par robrundb.com.
   Correspondance nom → code d'icône relevée sur robrundb.com (collections, établis, clés, véhicules). */
window.ICONS = (function () {
  const CDN = 'https://img.robrundb.com/';
  const icon = code => code ? `${CDN}img/game/icons/${code}-160.webp` : null;
  const render = code => code ? `${CDN}game/renders/${code}.webp` : null;

  const items = {
    'Nightfall Collectible Knife': 'blade_5', 'SkyDragon Lighter': 'lighter_5', 'DUCHEE Perfume': 'perfume_5',
    'High-precision Stove': 'burner_3', "Joker's Choice Deck": 'poker_cards_5', 'Refined Gunpowder Kit': 'gunpowder_3',
    'MASK Comic Book': 'comics_5', 'PENARAI Necklace': 'necklace_6', 'Royal Motors Emblem': 'car_parts_1',
    'Premium Car Compressor': 'car_parts_8', 'Tuver Phone': 'phone_5', 'Modern Tactical Binoculars': 'equipment_7',
    'CollectiToy x TA': 'toy_5', 'Premium Dashcam': 'car_device_5', 'Eason McKinley Card': 'baseball_card_1',
    'Krystal Authority Bottle': 'alcohol_12', 'POLEX Watch': 'watch_5', 'Playgirl Condoms': 'condoms_5',
    'Beat Head Headphones': 'headphones_5', 'Tactical Carabiner': 'equip_carbine_4', 'Drone Controller': 'weapon_trinket_3',
    'PD STATION Laptop': 'laptop_4', 'Pit Bull Bobblehead': 'car_trinket_5', 'PRIDE Ring': 'ring_6',
    'Dental Loupes': 'pharma_tools_5', 'Synthetic Gun Grease': 'gun_grease_3', 'Collectible Multitool': 'equipment_11',
    'OPALINE Magazine': 'journal_5', 'AMINA Earrings': 'earrings_2', 'Cosmetic Ampule': 'vial_5',
    'Deity Statue': 'antique_1', 'Car Perfume': 'car_trinket_3', 'Racer Keychain': 'car_trinket_4',
    'Professional Gun Cleaning Kit': 'weapon_cleaning_2', 'Professional Gun Grease': 'gun_grease_2', 'Ballistic Chronograph': 'weapon_trinket_2',
    'DIGITAL SOUL Comic Book': 'comics_3', 'LACROCAS Perfume': 'perfume_4', 'Zipit Condoms': 'condoms_3',
    'Vial With Liquid': 'vial_2', 'Glucometer': 'pharma_tools_3', 'Cyber Collectible Knife': 'blade_4',
    'Standard Gunpowder Kit': 'gunpowder_2', 'Reinforced Carabiner': 'equip_carbine_3', 'CollectiToy #3 Figure': 'toy_3',
    'Old Huba Cigars': 'cigar_2', 'Mystic Card Chronicles Deck': 'poker_cards_2', 'Steering Wheel': 'car_parts_5',
    'Dashcam': 'car_device_3', 'HUBRID Laptop': 'laptop_3', 'Eclipse Bottle': 'alcohol_6', 'PENARAI Watch': 'watch_6',
    'REFIER Necklace': 'necklace_4', 'ZTX Console': 'console_3', 'DS MAX Headphones': 'headphones_3', 'MAFFI Ring': 'ring_5',
    'Old Pocket Bottle': 'alcohol_10', 'Premium Multitool': 'equipment_10', 'RedOlive Lighter': 'lighter_3',
    'Vial With Supplements': 'vial_1', 'Vial With Vaccine': 'vial_3', 'Ophthalmoscope': 'pharma_tools_6',
    'Medications': 'pharma_pack_1', 'Thermometer': 'pharma_tools_1', 'Vial With Illegal Drug': 'vial_7', 'Burex Condoms': 'condoms_1',
    'Electronics': 'electronics_box_1', 'AIR-P Laptop': 'laptop_1', 'G-FLOW Smartphone': 'phone_1', 'AIRHEADS Headphones': 'headphones_1',
    'Spark Plugs': 'car_parts_6', 'Car Headlight': 'car_parts_2', 'DW-04': 'car_parts_4', 'Car Parts': 'car_spare_parts_1',
    'Cheap Car Stereo': 'car_device_2', 'Affordable Dashcam': 'car_device_1', 'Hanging Dice': 'car_trinket_1',
    'Black Pirate Bottle': 'alcohol_1', 'Severka Bottle': 'alcohol_8', 'Happy Forester Bottle': 'alcohol_4', 'Alcohol': 'alcohol_box_1',
    'Fine Wine Bottle': 'alcohol_7', 'Diamond Breeze Bottle': 'alcohol_3', 'Omega Bottle': 'alcohol_9', 'Carabiner Set': 'equip_carbine_1',
    'Camping Stove': 'burner_1', 'Snap-Snap Lighter': 'lighter_1', 'Steel Carabiner': 'equip_carbine_2',
    'Key-Ten-Do Console': 'console_1', 'MS MIC Headphones': 'headphones_2', 'D-MAX Smartphone': 'phone_2',
    'Gun Cleaning Kit': 'weapon_cleaning_1', 'Gun Grease': 'gun_grease_1', 'Basic Gunpowder Kit': 'gunpowder_1', 'Weapon Parts': 'weaponparts_box_1',
    'Gyroscope': 'weapon_trinket_1', 'Modern Compass': 'weapon_trinket_4', 'Imperial Collectible Knife': 'blade_1',
    'Field Ration': 'equipment_4', 'Laser Rangefinder': 'equipment_1', 'Binoculars': 'equipment_2',
    'SUGI Earrings': 'earrings_3', 'PEGIUET Watch': 'watch_1', 'CHIPARDI Necklace': 'necklace_5', 'Costume Jewelry': 'jewelry_pouch_1',
    'MAFFI Earrings': 'earrings_4', 'ALON GIA Ring': 'ring_1', 'ALON GIA Necklace': 'necklace_1',
  };

  return {
    credit: 'Images du jeu © Kefir, hébergées par robrundb.com',
    icon, render,
    item: name => icon(items[name]),
    items,
    // Fusibles (points ajoutés) et décodeurs
    fuse: { 1: icon('defense_module_1'), 3: icon('defense_module_2'), 5: icon('defense_module_3') },
    decoder: { unc: icon('decoder_1'), epic: icon('decoder_2'), leg: icon('decoder_3') },
    keys: { 'Room Key': icon('room_key_11'), 'Safe Key': icon('safe_key_4'), 'Keycard': icon('vip_key_1'), 'ID Card': icon('vip_key_5') },
    miniDrill: icon('mini_drill_1'),
    grow: {
      table: icon('cargo_charge_workbench_garden_bed'), fan: icon('fan_1'), pump: icon('water_pump_2'), uv: icon('uv_lamp_3'),
      harvest: [icon('bush_drugs_1'), icon('bush_drugs_2'), icon('bush_drugs_3')],
    },
    // Rendus des véhicules (arbre Shipments)
    vehicles: {
      tensa: render('fukurou_tensa_1'), van: render('longhorn_van_1'), titan: render('longhorn_titan_1'), royale: render('royal_e_1'),
      royalj: render('royal_j_1'), lhwild: render('longhorn_wild_1'), buletti: render('buletti_soltempra_1'), romanov: render('romanov_r8_1'),
      minidrill: icon('mini_drill_1'),
    },
  };
})();
