/* Données fixes du salon Tech for Retail 2026 (publiques).
   Les rendez-vous et les contacts ne sont PAS ici : ils sont stockés côté Scaleway. */

/* Membres de l'équipe : l'id sert dans les liens (#camille) et dans les rendez-vous. */
export const AMS = [
  {id:"william",   name:"William",     presence:"Présent lundi et mardi, journée complète."},
  {id:"thibault", name:"Thibault F", presence:"Présent lundi toute la journée et mardi après-midi."},
  {id:"camille",  name:"Camille",    presence:"Présente à partir de lundi 11h30."},
  {id:"luisa",    name:"Luisa",      presence:"Rendez-vous lundi et mardi."},
  {id:"jc",       name:"Jean-Charles", presence:"Voit les rendez-vous de toute l'équipe."},
  {id:"anna",     name:"Anna",       presence:"Profil de test."}
];

/* Concurrents et partenaires
   presence : "present" | "absent" | "verifier" ; stand : "H32" etc. */
export const COMPETITORS = [
  {n:"Idelink", presence:"present", stand:"H39"},
  {n:"LumApps", presence:"present", stand:"L84", info:"Sponsor silver"},
  {n:"Beedeez", presence:"present", stand:"J40", info:"Julien Huelvan (CEO) intervient"},
  {n:"Easypicky", presence:"present", stand:"K16", info:"Marine Bibal (fondatrice) intervient"},
  {n:"Cegid", presence:"present", stand:"C51"},
  {n:"Alphalyr", presence:"present", stand:"K09", info:"Bertrand Fredenucci (CEO) intervient"},
  {n:"NoStress", presence:"present", stand:"M48"},
  {n:"Zebra Technologies", presence:"present", stand:"C07", info:"Stand partagé avec Nedap"},
  {n:"Teach on Mars", presence:"absent"},
  {n:"Circa", presence:"absent"},
  {n:"Blink", presence:"absent"},
  {n:"Trans Retail", presence:"absent"},
  {n:"Steeple", presence:"absent"},
  {n:"Learning Lab", presence:"absent"},
  {n:"360Learning", presence:"absent"}
];
export const PARTNERS = [
  {n:"Timeskipper", presence:"present", stand:"F13", info:"Pierre-Yves Blanchard intervient"},
  {n:"Skeepers (Avis Vérifiés)", presence:"present", stand:"G32", info:"Si c'est eux qu'on visait par « skeepers »"},
  {n:"Accenture", presence:"present", stand:"C72", info:"Sponsor platinum, départ des Retail Tours ; talks lun 11h35 et mar 14h40"},
  {n:"Capgemini", presence:"absent", info:"Pas exposant"},
  {n:"Wefix", presence:"absent", info:"Pas exposant ; rendez-vous avec Jeremy Delgery à caler avec Jean-Charles"}
];

/* Conférences clés */
export const CONFS = [
  {day:"lun", h:"09:20", t:"Keynote d'ouverture", w:"Alexandre Bompard, PDG Carrefour"},
  {day:"lun", h:"10:00", t:"Keynote L'Oréal", w:"Delphine Viguier-Hovasse, Chief Innovation Officer"},
  {day:"lun", h:"11:35", t:"La prochaine révolution du retail commence par le magasin", w:"Auchan Retail (G. Darrasse, C. Sanlis), Vusion, Accenture"},
  {day:"lun", h:"12:25", t:"Le luxe réinventé par la tech", w:"Carita, L'Oréal, Publicis Luxe"},
  {day:"lun", h:"16:20", t:"Keynote OpenAI x L'Oréal", w:"Diane Esslinger, Jean-Paul Paoli"},
  {day:"mar", h:"09:40", t:"Achats augmentés", w:"Carrefour (E. Grenier), L'Oréal, Artefact"},
  {day:"mar", h:"11:35", t:"Keynote ADEO", w:"Michelle Lamberti, Chief Omnicommerce Officer"},
  {day:"mar", h:"12:40", t:"Le magasin augmenté", w:"Carrefour (M. Á. González Gisbert), Vusion, Wifirst"},
  {day:"mar", h:"14:40", t:"Accenture x Anthropic", w:"Michael Rehfeld, Matthieu Leroux"},
  {day:"mar", h:"15:15", t:"Keynote LVMH", w:"Franck Le Moal, Group IT Director"},
  {day:"mar", h:"15:50", t:"Donnée produit et commerce augmenté par l'IA", w:"Carrefour (G. Fraisse), Mirakl, GS1"}
];

/* Enseignes qui interviennent (rdv:true = rendez-vous déjà prévu) */
export const BRANDS = [
  {s:"Alimentaire", e:"Carrefour", w:"A. Bompard, E. Grenier, M. Á. González Gisbert, G. Fraisse, A. Annon, F. Cuvelier, D. Pierre, R. Lesieur", c:"Lun 9h20 · Mar 9h40, 12h40, 15h50", rdv:true},
  {s:"Alimentaire", e:"Auchan Retail", w:"Guillaume Darrasse (DG), Clémence Sanlis", c:"Lun 11h35"},
  {s:"Alimentaire", e:"Intermarché", w:"Joffrey Lahaye, Mélanie Bellard, J.-B. Lacroix (adhérents)", rdv:true},
  {s:"Alimentaire", e:"E.Leclerc", w:"Marie-Blanche Debert (DG centre Attin)"},
  {s:"Alimentaire", e:"Coopérative U", w:"Frédéric Prigent (retail media)"},
  {s:"Alimentaire", e:"Picard", w:"Emmanuelle Bach Donnard, David Gosse, Cédric Adelaide"},
  {s:"Alimentaire", e:"Grupo Dia · Mercadona", w:"Martín Tolcachir (CEO) · Fredy El Hakim", c:"Lun 14h05"},
  {s:"Alimentaire", e:"Metro AG", w:"Tareq Sehwail"},
  {s:"Alimentaire", e:"La Vie Claire", w:"Victor Tribouillard"},
  {s:"Luxe & beauté", e:"L'Occitane en Provence", w:"Dorian Candavoine (Dir. eCommerce EMEA)"},
  {s:"Luxe & beauté", e:"L'Oréal", w:"D. Viguier-Hovasse, N. Cabut, J.-P. Paoli, D. Seh, B. Bressand-Sussfeld", c:"Lun 10h00, 12h25, 16h20 · Mar 9h40"},
  {s:"Luxe & beauté", e:"LVMH · Louis Vuitton", w:"Franck Le Moal, Gonzague de Pirey · Mickaël Maillot", c:"Mar 15h15"},
  {s:"Luxe & beauté", e:"Chanel", w:"Nicolas Gauthier"},
  {s:"Luxe & beauté", e:"Tiffany & Co", w:"Inga Hofmann", rdv:true},
  {s:"Luxe & beauté", e:"Guerlain", w:"Victoire Delvert, Chloé Rosay"},
  {s:"Luxe & beauté", e:"Sephora", w:"Nadia Foundou, Isabelle Martinez"},
  {s:"Luxe & beauté", e:"Estée Lauder Companies", w:"Nadine Graf (Pdte Europe)", c:"Mar 10h30"},
  {s:"Luxe & beauté", e:"Carita", w:"Elise Ducret", c:"Lun 12h25"},
  {s:"Luxe & beauté", e:"Clarins · Marionnaud", w:"Ludovic Provoost · Charles Libault"},
  {s:"Luxe & beauté", e:"Diptyque · Rimowa · Swarovski", w:"Eugénie Samama · Hélène Tordeur · Olivia Moreau"},
  {s:"Luxe & beauté", e:"Moët Hennessy", w:"Salah Alaoui"},
  {s:"Mode & sport", e:"Decathlon", w:"Vincent Samba, Raphael Trentesaux, Thomas Audenaert, Ruoyang Fumery"},
  {s:"Mode & sport", e:"Kiabi", w:"Adélaïde Vallée (innovation)"},
  {s:"Mode & sport", e:"Galeries Lafayette", w:"Béatrice Mouchet (SI magasin)"},
  {s:"Mode & sport", e:"Courir", w:"Graziella Kaeuffer"},
  {s:"Mode & sport", e:"Promod · The Kooples · SMCP", w:"Claire Thelliez · Arnaud Reytan (Pdt) · Maxime Curci"},
  {s:"Mode & sport", e:"Converse · Boardriders · Serge Blanco", w:"Marie-Pierre Renucci · Nur Ghossien · Adrian Palumbo"},
  {s:"Mode & sport", e:"Vestiaire Collective", w:"Bernard Osta (CEO)", c:"Lun 11h15"},
  {s:"Maison & spécialisé", e:"ADEO · Leroy Merlin", w:"Michelle Lamberti, K. Osipova, F. Malgorn · Leila Ikni", c:"Mar 11h35"},
  {s:"Maison & spécialisé", e:"Weldom", w:"Sylvain Vandenbussche (Dir. réseaux et opérations)"},
  {s:"Maison & spécialisé", e:"Boulanger", w:"Mickael Stephan (exploitation omnicanale), Céline Pollet, Thomas Dejardin"},
  {s:"Maison & spécialisé", e:"Fnac-Darty", w:"Xavier Vercelletto (RSE)", c:"Lun 15h30"},
  {s:"Maison & spécialisé", e:"Kingfisher · Otto", w:"Helene Trad · Markus Vones"},
  {s:"Maison & spécialisé", e:"Lagardère Travel Retail", w:"Qihua Wang (EVP Strategy & AI)"},
  {s:"Maison & spécialisé", e:"King Jouet · Vertbaudet · La Redoute", w:"Eva Ulysse · Cecilia Yea · Clothilde Wacongne"},
  {s:"Marques", e:"LEGO", w:"Sylvain Munnier (DG France)", c:"Mar 13h30"},
  {s:"Marques", e:"Danone", w:"Juergen Esser (Deputy CEO)", c:"Lun 10h20"},
  {s:"Marques", e:"Mars · Mondelez · Lactalis", w:"N. Delabrouille · V. Paget · A. Devaux"},
  {s:"Marques", e:"Groupe SEB · Groupe Bel", w:"Guillaume Machy · Camille Lecointe"}
];

export const DAYS = [{id:"lun", label:"Lundi 30 nov."},{id:"mar", label:"Mardi 1er déc."},{id:null, label:"Jour à confirmer"}];
export const STATUS = {ok:["ok","Confirmé"], heure:["warn","Heure à confirmer"], incertain:["bad","Présence incertaine"], jour:["warn","Jour à confirmer"]};
export const PRES = {present:["ok","Présent"], absent:["bad","Absent"], verifier:["warn","À vérifier"]};
