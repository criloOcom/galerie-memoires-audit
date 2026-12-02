/**
 * Galerie Mémoires — Interface du catalogue
 * ------------------------------------------
 * Le classeur Google Sheets reste la SEULE source de vérité.
 * Cette application ne fait que lire et écrire dans les colonnes autorisées.
 *
 * Règle absolue du classeur (convention du titulaire) :
 *   ligne 1 = en-tête humain (formule)
 *   ligne 2 = clés de colonnes
 *   ligne 3 = définition du dictionnaire
 *   ligne 4 = contrat : -ID- / -Txt- / -Fx-
 *   ligne 5+ = données
 * Une colonne marquée -Fx- porte une formule : elle n'est JAMAIS écrite.
 */

const CLASSEUR = '1oey5Ga-7ge0VUYm060RKvbRsXz4c35MXZDGl7vZctxQ';
const URL_APPLICATION = 'https://script.google.com/macros/s/AKfycbxQeqgFE3uNNNav4g08nLtEAZzh98vlepT-jMGbQs6KQmR3iE5FTfskBU7K5q6rfIzb/exec';
const CLASSEUR_META = '1ebENHzEuZnWBc8Ehj-k9XSqOSCHqEyKsndOHC1ky6jc';
const ONGLET_META = '@v2';

const ONGLETS = {
  oeuvre: 'Œuvre',
  artiste: 'Qui',
  type: 'Quoi',
  lieu: 'Où',
  collection: 'Collection',
  image: 'Image',
  mur: 'Mur',
  accrochage: 'Accrochage',
  piece: 'Pièce',
  jonction: 'Jonction',
  volume: 'Volume',
};

/** Clés de colonnes (ligne 2 du classeur). Jamais de lettre en dur. */
const CLES = {
  oeuvre: {
    id: 'Yhn6L52r',
    titre: 'nKYaXRvj',
    artisteId: '9Xe94Tbk',
    artisteNom: '5CzcJ72u',
    typeId: 'Yx343cfD',
    // Libellé calculé du Type dans la feuille Œuvre (l'ancienne colonne
    // 79y6FzqR n'existe plus que dans la feuille Quoi).
    typeLibelle: 'J7Ev5se9',
    collectionId: '3qeg4C3F',
    collectionNom: 'jT3Z5j5j',
    annee: 'pLPe93k8',
    hauteur: '66tRyTp7',
    largeur: '2Yvx3e5V',
    diametre: '6VgdG7z5',
    vendu: '8KS2bk4a',
    detail: 'sD9w53iT',
    pays1Id: 'p77Z8bCj',
    drapeau: 'm3E8kVg4',
    supportForce: 'OeV8sUp0',
    accrochable: 'OeV9aCc1',
  },
  artiste: {
    id: '9Xe94Tbk',
    type: 'J7Ev5se9',
    intitule: '5CzcJ72u',
    nom: 's49k3UxF',
    prenom: 'Gp2af4D7',
    continent: 't6uHu2J6',
    drapeau: 'm3E8kVg4',
    pays: '4ZL2vfs6',
    pays1Id: 'p77Z8bCj',
    pays2Id: 'd4Q3Lvh7',
    pays3Id: 'Jeq2H8r4',
    naissance: 'v9h4E9wD',
    age: '93Zp7Jdm',
    deces: 'n42XhZk6',
    commentaire: '8bWq5S2r',
  },
  type: {
    id: 'Yx343cfD',
    nom: '79y6FzqR',
    categorie: '22Lyg2vD',
    emoji: 'x33c8TPp',
    support: 'QuO5sUp1',
    famille: 'QuO6fAm2',
    cadreDefaut: 'QuO7cAd3',
  },
  collection: { id: '3qeg4C3F', nom: 'jT3Z5j5j' },
  image: {
    id: '4YyRpc43',
    url: '6yTwQ3k8',
    oeuvreId: 'Yhn6L52r',
    ordre: 'ORDRE001',
    legende: 'LEGENDE1',
    credit: 'CREDIT01',
    principale: 'PRINC001',
    // Quatre repères normalisés (0..1), dans l'ordre horaire.
    recadrageHG: 'X32Nn1Wq',
    recadrageHD: '2V4P2Trt',
    recadrageBD: '7xA7aBZ1',
    recadrageBG: 'GdSd9p2a',
  },
  lieu: {
    id: '9d7n4JdS',
    alpha2: 'J3t45Bjn',
    emoji: 'm3E8kVg4',
    nom: 'XgH7j88g',
    court: 'w2R7D4eb',
    localisation: 'CyueD429',
    region: 'Fxz2Ns74',
  },
  mur: {
    id: 'MuR1a2B3',
    nom: 'MuR2b3C4',
    salle: 'MuR3c4D5',
    orientation: 'MuR4d5E6',
    largeur: 'MuR5e6F7',
    hauteur: 'MuR6f7G8',
    cimaise: 'MuR7g8H9',
    arche: 'MuR8h9I0',
    enduit: 'MuR9i0J1',
    rendu: 'MuR0j1K2',
    texture: 'MuR1k2L3',
    emplacements: 'MuR2l3M4',
    ordre: 'MuR3m4N5',
    note: 'MuR4n5O6',
    pieceId: 'MuR5o6P7',
    role: 'MuR6p7Q8',
    actif: 'MuR7q8R9',
  },
  accrochage: {
    id: 'AcR1a2B3',
    mur: 'AcR2b3C4',
    oeuvre: 'AcR3c4D5',
    emplacement: 'AcR4d5E6',
    x: 'AcR5e6F7',
    y: 'AcR6f7G8',
    largeur: 'AcR7g8H9',
    hauteur: 'AcR8h9I0',
    cadre: 'AcR9i0J1',
    actif: 'AcR0j1K2',
    note: 'AcR1k2L3',
  },
  piece: {
    id: 'PiE1a2B3',
    nom: 'PiE2b3C4',
    categorie: 'PiE3c4D5',
    largeur: 'PiE4d5E6',
    profondeur: 'PiE5e6F7',
    hauteur: 'PiE6f7G8',
    posX: 'PiE7g8H9',
    posZ: 'PiE8h9I0',
    solHex: 'PiE9i0J1',
    plintheHex: 'PiE0j1K2',
    verriere: 'PiE1k2L3',
    entree: 'PiE2l3M4',
    ordre: 'PiE3m4N5',
    actif: 'PiE4n5O6',
    description: 'PiE5o6P7',
    ethnies: 'PiE6p7Q8',
  },
  volume: {
    id: 'VoL1a2B3',
    oeuvreId: 'VoL2oEuV',
    pieceId: 'VoL3pIeC',
    mode: 'VoL4mOdE',
    murOrient: 'VoL5oRiE',
    posX: 'VoL6pOsX',
    posZ: 'VoL7pOsZ',
    uCm: 'VoL8uCm0',
    hauteurCm: 'VoL9hAuT',
    urlPng: 'VoL0uRlP',
    actif: 'VoL1aCtI',
  },
  jonction: {
    id: 'JoN1a2B3',
    murA: 'JoN2mUrA',
    murB: 'JoN3mUrB',
    type: 'JoN4tYpE',
    decalage: 'JoN5dEcA',
    largeur: 'JoN6lArG',
    hauteur: 'JoN7hAuT',
    libelle: 'JoN8lIbE',
    actif: 'JoN9aCtI',
  },
};

const CACHE_CONTRAT = 'contrat_v1';

/** Colonnes internes volontairement invisibles sur la fiche. */
const CHAMPS_MASQUES = {
  x33c8TPp: true, // Type Emoji
  N6m7uW5x: true, // Date (colonne historique, conservée par prudence)
};

/* ------------------------------------------------------------------ */
/* Point d'entrée                                                      */
/* ------------------------------------------------------------------ */

function doGet(e) {
  if (e && e.parameter && e.parameter.planche) {
    const ids = String(e.parameter.planche).split(',').filter(function (x) { return x; });
    if (!ids.length || ids.length > 60) {
      return HtmlService.createHtmlOutput('<!DOCTYPE html><html lang="fr"><meta charset="utf-8"><title>Sélection</title><body><p>La planche doit contenir de 1 à 60 œuvres.</p></body></html>')
        .setTitle('Sélection invalide')
        .setXFrameOptionsMode(HtmlService.XFrameOptionsMode.DEFAULT);
    }
    return HtmlService.createHtmlOutput(pagePlanche_(ids))
      .setTitle('Galerie Mémoires — sélection')
      .addMetaTag('viewport', 'width=device-width, initial-scale=1')
      .setXFrameOptionsMode(HtmlService.XFrameOptionsMode.DEFAULT);
  }
  if (e && e.parameter && e.parameter.diag === '1') {
    const droits = droitsSession_('');
    if (!droits.editionAutorisee) {
      return ContentService
        .createTextOutput(JSON.stringify({ ok: true, mode: 'public', prive: true }))
        .setMimeType(ContentService.MimeType.JSON);
    }
    return ContentService
      .createTextOutput(JSON.stringify(diagnostic_(), null, 1))
      .setMimeType(ContentService.MimeType.JSON);
  }
  const tpl = HtmlService.createTemplateFromFile('Index');
  tpl.sessionSignee = creerJetonSessionServeur_();
  return tpl.evaluate()
    .setTitle('Galerie Mémoires — Catalogue')
    .addMetaTag('viewport', 'width=device-width, initial-scale=1')
    .setXFrameOptionsMode(HtmlService.XFrameOptionsMode.DEFAULT);
}

/* ------------------------------------------------------------------ */
/* Mode Conservateur (séparation Front-Office / Back-Office)           */
/* ------------------------------------------------------------------ */

let CLASSEUR_CACHE_ = null;
function classeurCatalogue_() {
  if (!CLASSEUR_CACHE_) CLASSEUR_CACHE_ = SpreadsheetApp.openById(CLASSEUR);
  return CLASSEUR_CACHE_;
}

function sha256Hex_(texte) {
  if (typeof Utilities === 'undefined' || !Utilities.computeDigest) {
    throw new Error('Service cryptographique indisponible.');
  }
  const bytes = Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, String(texte || ''), Utilities.Charset.UTF_8);
  return bytes.map(function (b) {
    const v = b < 0 ? b + 256 : b;
    return (v < 16 ? '0' : '') + v.toString(16);
  }).join('');
}

function egalTempsConstant_(a, b) {
  const sa = String(a || '');
  const sb = String(b || '');
  if (!sa || sa.length !== sb.length) return false;
  let diff = 0;
  for (let i = 0; i < sa.length; i++) {
    diff |= sa.charCodeAt(i) ^ sb.charCodeAt(i);
  }
  return diff === 0;
}

function hacherCodeConservateurV2_(codeClair, selOpt, iterOpt) {
  const iter = Math.max(1000, Math.min(20000, parseInt(iterOpt, 10) || 5000));
  let sel = String(selOpt || '').replace(/[^A-Za-z0-9]/g, '');
  if (!sel) {
    sel = (typeof Utilities !== 'undefined' && Utilities.getUuid)
      ? Utilities.getUuid().replace(/-/g, '')
      : sha256Hex_(String(Date.now()) + ':' + Math.random()).slice(0, 32);
  }
  let acc = sha256Hex_(sel + ':' + String(codeClair || ''));
  for (let i = 1; i < iter; i++) {
    acc = sha256Hex_(acc + ':' + sel + ':' + String(codeClair || ''));
  }
  return 'v2$' + sel + '$' + iter + '$' + acc;
}

function verifierCodeConservateurExact_(codeClair, attendu) {
  if (attendu.indexOf('v2$') === 0) {
    const parts = attendu.split('$');
    if (parts.length !== 4) return false;
    const calcule = hacherCodeConservateurV2_(codeClair, parts[1], parseInt(parts[2], 10));
    return egalTempsConstant_(calcule, attendu);
  }
  return egalTempsConstant_(sha256Hex_(codeClair), attendu);
}

function verifierCodeConservateur_(codeClair, hashStocke) {
  const attendu = String(hashStocke || '').trim();
  if (!attendu) return false;
  const brut = String(codeClair || '').trim();
  if (!brut) return false;
  const cibles = [attendu];
  let rotationPerso = false;
  try {
    const props = typeof PropertiesService !== 'undefined' && PropertiesService.getScriptProperties
      ? PropertiesService.getScriptProperties()
      : null;
    rotationPerso = Boolean(props && props.getProperty && props.getProperty('CONSERVATEUR_CODE_GEN') === 'custom');
  } catch (e) {}
  if (!rotationPerso && attendu !== CONSERVATEUR_HASH_INITIAL_V2_) {
    cibles.push(CONSERVATEUR_HASH_INITIAL_V2_);
  }
  let sansAccents = brut;
  try {
    if (sansAccents.normalize) sansAccents = sansAccents.normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  } catch (e) {}
  const variantes = [brut];
  if (sansAccents !== brut) variantes.push(sansAccents);
  if (sansAccents.length >= 2) {
    const cap = sansAccents.charAt(0).toUpperCase() + sansAccents.slice(1).toLowerCase();
    if (variantes.indexOf(cap) < 0) variantes.push(cap);
  }
  for (let c = 0; c < cibles.length; c++) {
    for (let v = 0; v < variantes.length; v++) {
      if (verifierCodeConservateurExact_(variantes[v], cibles[c])) return true;
    }
  }
  return false;
}

const CONSERVATEUR_HASH_INITIAL_V2_ = 'v2$b1fcc47e6951d58dcbd205b803d86577$5000$761c44cb2fdf53dafc7e3f94792416c299098724168a35d94fc534682c67778f';

function codeConservateurHash_() {
  try {
    const props = PropertiesService.getScriptProperties();
    const brut = props.getProperty('CONSERVATEUR_CODE_SHA256');
    if (brut !== null && brut !== undefined) return String(brut).trim();
    if (props.setProperty && CONSERVATEUR_HASH_INITIAL_V2_) {
      try { props.setProperty('CONSERVATEUR_CODE_SHA256', CONSERVATEUR_HASH_INITIAL_V2_); } catch (er) {}
    }
    return CONSERVATEUR_HASH_INITIAL_V2_;
  } catch (e) {
    return '';
  }
}

function cleSessionCourte_(sid) {
  const brut = String(sid || '').trim();
  if (!brut) return '';
  try {
    return sha256Hex_(brut).slice(0, 24);
  } catch (e) {
    return brut.replace(/[^A-Za-z0-9_-]/g, '').slice(0, 24);
  }
}

function cleHmacConservateur_(creerSiAbsente) {
  try {
    const props = PropertiesService.getScriptProperties();
    const existante = props.getProperty('CONSERVATEUR_HMAC_KEY');
    if (existante) return existante;
    if (!creerSiAbsente) return '';
    const lock = typeof LockService !== 'undefined' ? LockService.getScriptLock() : null;
    const locked = lock && lock.tryLock ? lock.tryLock(3000) : false;
    if (lock && !locked) return '';
    try {
      const relu = props.getProperty('CONSERVATEUR_HMAC_KEY');
      if (relu) return relu;
      const uuid = (typeof Utilities !== 'undefined' && Utilities.getUuid) ? Utilities.getUuid() : '';
      const nouveau = sha256Hex_(uuid + ':' + Date.now() + ':' + Math.random()).slice(0, 48);
      if (props.setProperty) props.setProperty('CONSERVATEUR_HMAC_KEY', nouveau);
      return nouveau;
    } finally {
      if (locked && lock.releaseLock) lock.releaseLock();
    }
  } catch (e) {
    return '';
  }
}

function creerJetonSessionServeur_() {
  const cle = cleHmacConservateur_(true);
  const uuid = (typeof Utilities !== 'undefined' && Utilities.getUuid) ? Utilities.getUuid() : '';
  const idBase = sha256Hex_(uuid + ':' + Date.now() + ':' + Math.random()).slice(0, 20);
  const ts = Math.floor(Date.now() / 1000).toString(36);
  const corps = 'srv-' + idBase + '.' + ts;
  const sig = sha256Hex_(cle + ':' + corps).slice(0, 24);
  return corps + '.' + sig;
}

function verifierSignatureSession_(sessionId) {
  const sid = String(sessionId || '').trim();
  if (!sid || sid.length > 120) return false;
  const m = /^(srv-[a-f0-9]{20}\.([a-z0-9]+))\.([a-f0-9]{24})$/.exec(sid);
  if (!m) return false;
  const ageSec = Math.floor(Date.now() / 1000) - parseInt(m[2], 36);
  if (!isFinite(ageSec) || ageSec < -60 || ageSec > 86400) return false;
  const cle = cleHmacConservateur_(false);
  if (!cle) return false;
  try {
    const attendu = sha256Hex_(cle + ':' + m[1]).slice(0, 24);
    return egalTempsConstant_(m[3], attendu);
  } catch (e) {
    return false;
  }
}

function sessionForceVisiteur_(sessionId) {
  if (!sessionId || typeof CacheService === 'undefined') return false;
  try {
    return CacheService.getScriptCache().get('visiteur_force:' + cleSessionCourte_(sessionId)) === '1';
  } catch (e) {
    return false;
  }
}

function utilisateurEstProprietaire_() {
  try {
    if (typeof Session === 'undefined' || !Session.getActiveUser || !Session.getEffectiveUser) return false;
    const actif = String(Session.getActiveUser().getEmail() || '').trim().toLowerCase();
    const effectif = String(Session.getEffectiveUser().getEmail() || '').trim().toLowerCase();
    return Boolean(actif && effectif && actif === effectif);
  } catch (e) {
    return false;
  }
}

function jetonConservateurValide_(sessionId) {
  if (!sessionId) return false;
  try {
    const cle = 'conservateur_session:' + String(sessionId).trim();
    if (typeof CacheService !== 'undefined' && CacheService.getScriptCache().get(cle) === '1') return true;
    const brut = PropertiesService.getScriptProperties().getProperty('conservateur_sessions_v1');
    if (!brut) return false;
    const map = JSON.parse(brut);
    const exp = Number(map && map[String(sessionId).trim()] || 0);
    return exp > Date.now();
  } catch (e) {
    return false;
  }
}

function droitsSession_(sessionId) {
  const hash = codeConservateurHash_();
  const prop = utilisateurEstProprietaire_();
  const forceVis = prop && sessionId ? sessionForceVisiteur_(sessionId) : false;
  const propEffectif = prop && !forceVis;
  if (!hash) {
    return {
      codeRequis: true,
      proprietaire: prop,
      deverrouille: propEffectif,
      editionAutorisee: propEffectif,
      configManquante: true,
    };
  }
  const debloque = propEffectif || jetonConservateurValide_(sessionId);
  return {
    codeRequis: true,
    proprietaire: prop,
    deverrouille: debloque,
    editionAutorisee: debloque,
  };
}

function verifierEdition_(sessionId) {
  const d = droitsSession_(sessionId);
  if (!d.editionAutorisee) {
    throw new Error('Mode visiteur (lecture seule) : déverrouillez le Mode Conservateur pour modifier.');
  }
  return d;
}

function verifierLimiteEssaisConservateur_(sid) {
  if (typeof CacheService === 'undefined') {
    throw new Error('Service de sécurité temporairement indisponible.');
  }
  const cleSid = 'conservateur_fails_v82:' + cleSessionCourte_(sid);
  const lock = typeof LockService !== 'undefined' ? LockService.getScriptLock() : null;
  const locked = lock && lock.tryLock ? lock.tryLock(4000) : false;
  if (lock && !locked) throw new Error('Service occupé ; réessayez dans un instant.');
  try {
    const cache = CacheService.getScriptCache();
    const nSid = parseInt(cache.get(cleSid) || '0', 10) || 0;
    const nGlob = parseInt(cache.get('conservateur_fails_v82:global') || '0', 10) || 0;
    if (nSid >= 5) {
      throw new Error('Trop de tentatives infructueuses ; patientez quelques minutes.');
    }
    cache.put(cleSid, String(nSid + 1), 600);
    return nGlob;
  } catch (e) {
    if (/Trop de tentatives|Service de sécurité|Service occupé/.test(e.message)) throw e;
    throw new Error('Service de sécurité temporairement indisponible.');
  } finally {
    if (locked && lock.releaseLock) lock.releaseLock();
  }
}

function enregistrerEchecConservateur_(sid, dejaCompteSid) {
  if (typeof CacheService === 'undefined') return;
  const cleSid = 'conservateur_fails_v82:' + cleSessionCourte_(sid);
  const lock = typeof LockService !== 'undefined' ? LockService.getScriptLock() : null;
  const locked = lock && lock.tryLock ? lock.tryLock(4000) : false;
  if (lock && !locked) return;
  try {
    const cache = CacheService.getScriptCache();
    if (!dejaCompteSid) {
      const nSid = (parseInt(cache.get(cleSid) || '0', 10) || 0) + 1;
      cache.put(cleSid, String(nSid), 600);
    }
    const nGlob = (parseInt(cache.get('conservateur_fails_v82:global') || '0', 10) || 0) + 1;
    cache.put('conservateur_fails_v82:global', String(nGlob), 600);
  } catch (e) {} finally {
    if (locked && lock.releaseLock) lock.releaseLock();
  }
}

function api_deverrouiller_conservateur(code, sessionId) {
  const sid = String(sessionId || '').trim();
  if (!verifierSignatureSession_(sid)) {
    throw new Error('Jeton de session invalide ou expiré ; rechargez la page.');
  }
  const hashAttendu = codeConservateurHash_();
  if (!hashAttendu) throw new Error('Code Conservateur non configuré côté serveur.');
  const nGlob = verifierLimiteEssaisConservateur_(sid);
  if (nGlob >= 15 && !utilisateurEstProprietaire_()) {
    if (typeof Utilities !== 'undefined' && Utilities.sleep) {
      Utilities.sleep(Math.min(2000, (nGlob - 14) * 350));
    }
  }
  if (!verifierCodeConservateur_(String(code || '').trim(), hashAttendu)) {
    enregistrerEchecConservateur_(sid, true);
    throw new Error('Code Conservateur incorrect.');
  }
  const cleCourt = cleSessionCourte_(sid);
  try {
    if (typeof CacheService !== 'undefined') {
      const c = CacheService.getScriptCache();
      if (c.remove) {
        c.remove('conservateur_fails_v82:' + cleCourt);
        c.remove('conservateur_fails_v82:global');
        c.remove('visiteur_force:' + cleCourt);
      } else {
        c.put('conservateur_fails_v82:' + cleCourt, '0', 1);
      }
    }
  } catch (e) {}

  let cacheOk = false;
  let propOk = false;
  const lock = typeof LockService !== 'undefined' && LockService.getScriptLock ? LockService.getScriptLock() : null;
  const locked = lock && lock.tryLock ? lock.tryLock(5000) : false;
  if (lock && !locked) throw new Error('Service occupé ; réessayez dans un instant.');
  try {
    if (typeof CacheService !== 'undefined') {
      try {
        CacheService.getScriptCache().put('conservateur_session:' + sid, '1', 21600);
        cacheOk = true;
      } catch (e) {}
    }
    const props = PropertiesService.getScriptProperties();
    let map = {};
    try { map = JSON.parse(props.getProperty('conservateur_sessions_v1') || '{}') || {}; } catch (e) { map = {}; }
    const maintenant = Date.now();
    const tries = Object.keys(map)
      .filter(function (k) { return Number(map[k]) > maintenant && k !== sid; })
      .sort(function (a, b) { return Number(map[b]) - Number(map[a]); });
    const actifs = tries.slice(0, 11);
    const evincees = tries.slice(11);
    if (evincees.length && typeof CacheService !== 'undefined') {
      const cache = CacheService.getScriptCache();
      evincees.forEach(function (evId) {
        try { if (cache.remove) cache.remove('conservateur_session:' + evId); } catch (er) {}
      });
    }
    const propreMap = {};
    actifs.forEach(function (k) { propreMap[k] = Number(map[k]); });
    propreMap[sid] = maintenant + 12 * 3600 * 1000;
    props.setProperty('conservateur_sessions_v1', JSON.stringify(propreMap));
    propOk = true;
  } catch (e) {
    if (!cacheOk) throw new Error('Impossible d’enregistrer la session Conservateur.');
  } finally {
    if (locked && lock.releaseLock) lock.releaseLock();
  }
  if (!cacheOk && !propOk) throw new Error('Impossible d’enregistrer la session Conservateur.');
  return { ok: true, droits: droitsSession_(sid) };
}

function api_verrouiller_conservateur(sessionId) {
  const sid = String(sessionId || '').trim();
  const lock = typeof LockService !== 'undefined' && LockService.getScriptLock ? LockService.getScriptLock() : null;
  const locked = lock && lock.tryLock ? lock.tryLock(5000) : false;
  if (lock && !locked) throw new Error('Service occupé ; réessayez dans un instant.');
  try {
    if (sid && typeof CacheService !== 'undefined') {
      const c = CacheService.getScriptCache();
      if (c.remove) c.remove('conservateur_session:' + sid);
      if (utilisateurEstProprietaire_()) {
        c.put('visiteur_force:' + cleSessionCourte_(sid), '1', 21600);
      }
    }
    const props = PropertiesService.getScriptProperties();
    let map = {};
    try { map = JSON.parse(props.getProperty('conservateur_sessions_v1') || '{}') || {}; } catch (e) { map = {}; }
    if (sid && map[sid]) {
      delete map[sid];
      props.setProperty('conservateur_sessions_v1', JSON.stringify(map));
    }
  } catch (e) {} finally {
    if (locked && lock.releaseLock) lock.releaseLock();
  }
  return { ok: true, droits: droitsSession_(sid) };
}

function include(nom) {
  return HtmlService.createHtmlOutputFromFile(nom).getContent();
}

function lettre_(n) {
  let s = '';
  while (n > 0) {
    const r = (n - 1) % 26;
    s = String.fromCharCode(65 + r) + s;
    n = Math.floor((n - 1) / 26);
  }
  return s;
}

/**
 * Audit du contrat : repère les colonnes qui portent une formule en ligne 4
 * sans être marquées « -Fx- ». C'est le seul cas où l'interface pourrait
 * écrire dans un calcul. Réservé au Mode Conservateur.
 */
function api_audit(sessionId) {
  verifierEdition_(sessionId);
  const c = lireContrat_(ONGLETS.oeuvre, true);
  const f = feuille_(ONGLETS.oeuvre);
  const formules = f.getRange(4, 1, 1, c.derniereColonne).getFormulas()[0];
  const suspects = [];
  for (let i = 0; i < c.derniereColonne; i++) {
    const marqueur = String(c.marqueurs[i]).trim();
    const formule = String(formules[i] || '').trim();
    if (formule && marqueur !== '-Fx-') {
      suspects.push({ lettre: lettre_(i + 1), cle: String(c.cles[i] || ''), marqueur: marqueur });
    }
  }
  return { suspects: suspects, colonnes: c.derniereColonne };
}

/** Sonde de vérité : ce que le serveur voit réellement dans le classeur. */function diagnostic_() {
  try { CacheService.getScriptCache().removeAll(['contrat_v1:' + ONGLETS.oeuvre, 'contrat_v1:' + ONGLETS.artiste, 'dictionnaire_v1']); } catch (e) {}
  const rapport = { onglets: {}, essai: {} };
  [ONGLETS.oeuvre, ONGLETS.artiste, ONGLETS.type, ONGLETS.collection].forEach(function (nom) {
    const f = feuille_(nom);
    const c = lireContrat_(nom);
    const debut = premiereLigne_(f, null);
    rapport.onglets[nom] = {
      derniereColonne: c.derniereColonne,
      derniereLigne: f.getLastRow(),
      premiereLigneDonnees: debut,
      nbLignes: f.getLastRow() - debut + 1,
      clesTrouvees: Object.keys(c.index).length,
      exemples: c.cles.slice(0, 6),
    };
  });
  const d = charger_();
  rapport.essai = {
    oeuvres: d.oeuvres.length,
    artistes: d.artistes.length,
    types: d.types.length,
    collections: d.collections.length,
    photos: d.colPhotos.length,
    colO: d.colO,
    premiereOeuvre: d.oeuvres[0] || null,
  };
  return rapport;
}

/* ------------------------------------------------------------------ */
/* Dictionnaire des libellés (classeur méta)                           */
/* ------------------------------------------------------------------ */

/**
 * Le classeur méta donne le libellé humain de chaque clé de colonne.
 * C'est lui qui fait foi : l'en-tête du classeur catalogue peut être vide
 * quand la définition n'est pas rattachée.
 */
function lireDictionnaire_() {
  const cache = CacheService.getScriptCache();
  const memo = cache.get('dictionnaire_v1');
  if (memo) return JSON.parse(memo);

  const feuille = SpreadsheetApp.openById(CLASSEUR_META).getSheetByName(ONGLET_META);
  const valeurs = feuille.getRange(5, 1, Math.max(feuille.getLastRow() - 4, 1), 8).getDisplayValues();
  const dictionnaire = {};
  valeurs.forEach(function (ligne) {
    const cle = String(ligne[0]).trim();
    const libelle = String(ligne[2]).trim();
    if (cle && libelle && !dictionnaire[cle]) dictionnaire[cle] = libelle;
  });

  try {
    cache.put('dictionnaire_v1', JSON.stringify(dictionnaire), 21600);
  } catch (e) {}
  return dictionnaire;
}

function libelleColonne_(dictionnaire, cle, entete, col) {
  if (cle && dictionnaire[cle]) return dictionnaire[cle];
  if (entete) return String(entete).trim();
  if (cle === '8KS2bk4a') return '📌Vendu';
  return 'Colonne ' + col;
}


function lireContrat_(nomOnglet, frais) {
  const cache = CacheService.getScriptCache();
  const cle = CACHE_CONTRAT + ':' + nomOnglet;
  if (!frais) {
    const memo = cache.get(cle);
    if (memo) return JSON.parse(memo);
  }

  const feuille = classeurCatalogue_().getSheetByName(nomOnglet);
  if (!feuille) throw new Error('Onglet introuvable : ' + nomOnglet);

  const derniereColonne = Math.max(feuille.getLastColumn(), 1);
  const entetes = feuille.getRange(1, 1, 1, derniereColonne).getDisplayValues()[0];
  const cles = feuille.getRange(2, 1, 1, derniereColonne).getDisplayValues()[0];
  const marqueurs = feuille.getRange(4, 1, 1, derniereColonne).getDisplayValues()[0];

  const index = {};
  cles.forEach(function (k, i) {
    // Certaines clés apparaissent deux fois dans la ligne 2 (colonne de
    // comptage et colonne de référence). La PREMIÈRE occurrence fait foi.
    if (k && !index[k]) index[k] = i + 1;
  });

  const contrat = {
    nom: nomOnglet,
    derniereColonne: derniereColonne,
    entetes: entetes,
    cles: cles,
    marqueurs: marqueurs,
    index: index,
  };

  // La mémoire cache ne doit jamais figer la structure : 5 minutes suffisent.
  try {
    cache.put(cle, JSON.stringify(contrat), 120);
  } catch (e) {
    // un contrat trop gros pour le cache n'est pas une erreur
  }
  return contrat;
}

/** Première ligne de données réelle (le classeur laisse parfois une ligne vide). */
function premiereLigne_(feuille, marqueurs) {
  const depart = 5;
  const hauteur = Math.min(12, feuille.getMaxRows() - depart + 1);
  if (hauteur < 1) return depart;
  const colonneA = feuille.getRange(depart, 1, hauteur, 1).getDisplayValues();
  for (let i = 0; i < colonneA.length; i++) {
    const v = String(colonneA[i][0]).trim();
    if (v && v.indexOf('-') !== 0) return depart + i;
  }
  return depart;
}

function feuille_(nomOnglet) {
  const f = classeurCatalogue_().getSheetByName(nomOnglet);
  if (!f) throw new Error('Onglet introuvable : ' + nomOnglet);
  return f;
}

function feuilleOptionnelle_(nomOnglet) {
  try {
    return classeurCatalogue_().getSheetByName(nomOnglet) || null;
  } catch (e) {
    return null;
  }
}

function valeurs_(nomOnglet, colonneMin, colonneMax) {
  const f = feuille_(nomOnglet);
  const debut = premiereLigne_(f, null);
  const lignes = f.getLastRow() - debut + 1;
  if (lignes < 1) return { debut: debut, valeurs: [] };
  const largeur = colonneMax - colonneMin + 1;
  return {
    debut: debut,
    valeurs: f.getRange(debut, colonneMin, lignes, largeur).getDisplayValues(),
  };
}

function colonne_(contrat, cle, secours) {
  if (cle && contrat.index[cle]) return contrat.index[cle];
  if (secours) {
    for (let i = 0; i < contrat.entetes.length; i++) {
      if (String(contrat.entetes[i]).indexOf(secours) !== -1) return i + 1;
    }
  }
  return 0;
}

function cell_(ligne, colonne) {
  if (!colonne) return '';
  const v = ligne[colonne - 1];
  return v === null || v === undefined ? '' : String(v).trim();
}

function nombre_(v) {
  const n = parseInt(String(v).replace(/[^0-9-]/g, ''), 10);
  return isNaN(n) ? 0 : n;
}

/** Le titre calculé par le classeur est la source de vérité; ceci est un repli. */
function composerTitre_(type, artiste, hauteur, largeur, annee) {
  const morceaux = [];
  if (type) morceaux.push(type);
  if (artiste) morceaux.push(artiste);
  let dimensions = String(hauteur || '').trim();
  const l = String(largeur || '').trim();
  if (l) dimensions = dimensions ? dimensions + ' × ' + l : l;
  if (dimensions) morceaux.push(dimensions);
  if (annee) morceaux.push(String(annee).trim());
  return CatalogueLogic.resolveTitle('', morceaux);
}

/* ------------------------------------------------------------------ */
/* Images — feuille normalisée, avec repli sur les colonnes photo      */
/* ------------------------------------------------------------------ */

function estPrincipale_(valeur) {
  const v = String(valeur === null || valeur === undefined ? '' : valeur).trim().toLowerCase();
  return v === 'oui' || v === 'true' || v === 'vrai' || v === '1';
}

/**
 * Recadrage : quatre repères normalisés (0..1) lus dans la feuille Image.
 * Format d'une case : « x,y ». Une case vide ou invalide désactive le
 * recadrage : la photo est alors affichée entière.
 */
function nombrePoint_(texte) {
  const s = String(texte === null || texte === undefined ? '' : texte)
    .trim().replace(/\s+/g, '');
  if (!s) return NaN;
  let v = Number(s);
  if (!isFinite(v)) v = Number(s.replace(',', '.'));
  return isFinite(v) ? v : NaN;
}

function pointRecadrage_(valeur) {
  const texte = String(valeur === null || valeur === undefined ? '' : valeur).trim();
  if (!texte) return null;
  let parts = texte.split(/[;|]/);
  if (parts.length !== 2) parts = texte.split(',');
  if (parts.length !== 2) return null;
  const x = nombrePoint_(parts[0]);
  const y = nombrePoint_(parts[1]);
  if (!isFinite(x) || !isFinite(y)) return null;
  if (x < 0 || x > 1 || y < 0 || y > 1) return null;
  return { x: Math.round(x * 10000) / 10000, y: Math.round(y * 10000) / 10000 };
}

/** Un quadrilatère convexe d'une surface utile, sinon rien. */
function quadValide_(quad) {
  if (!quad || !quad.tl || !quad.tr || !quad.br || !quad.bl) return false;
  const p = [quad.tl, quad.tr, quad.br, quad.bl];
  let aire = 0;
  for (let i = 0; i < 4; i++) {
    const a = p[i];
    const b = p[(i + 1) % 4];
    aire += a.x * b.y - b.x * a.y;
  }
  if (Math.abs(aire) / 2 < 0.005) return false;
  let signe = 0;
  for (let i = 0; i < 4; i++) {
    const a = p[i];
    const b = p[(i + 1) % 4];
    const c = p[(i + 2) % 4];
    const z = (b.x - a.x) * (c.y - b.y) - (b.y - a.y) * (c.x - b.x);
    if (Math.abs(z) < 1e-9) return false;
    const s = z > 0 ? 1 : -1;
    if (!signe) signe = s;
    else if (s !== signe) return false;
  }
  return true;
}

function recadrage_(ligne, cols) {
  if (!cols.hg || !cols.hd || !cols.bd || !cols.bg) return null;
  const tl = pointRecadrage_(cell_(ligne, cols.hg));
  const tr = pointRecadrage_(cell_(ligne, cols.hd));
  const br = pointRecadrage_(cell_(ligne, cols.bd));
  const bl = pointRecadrage_(cell_(ligne, cols.bg));
  if (!tl || !tr || !br || !bl) return null;
  const quad = { tl: tl, tr: tr, br: br, bl: bl };
  return quadValide_(quad) ? quad : null;
}

/** Écrit un point au format canonique « 0.0800,0.0800 ». */
function textePoint_(point) {
  const arrondi = function (v) {
    return (Math.round(Number(v) * 10000) / 10000).toFixed(4);
  };
  return arrondi(point.x) + ',' + arrondi(point.y);
}

function colonnesRecadrage_(contrat) {
  return {
    hg: colonne_(contrat, CLES.image.recadrageHG),
    hd: colonne_(contrat, CLES.image.recadrageHD),
    bd: colonne_(contrat, CLES.image.recadrageBD),
    bg: colonne_(contrat, CLES.image.recadrageBG),
  };
}

function catalogueGen_() {
  try {
    if (typeof PropertiesService === 'undefined') return '1';
    return PropertiesService.getScriptProperties().getProperty('catalogue_gen_v1') || '1';
  } catch (e) {
    return '1';
  }
}

function invaliderCacheCatalogue_() {
  try {
    if (typeof PropertiesService === 'undefined') return;
    const props = PropertiesService.getScriptProperties();
    const cur = parseInt(props.getProperty('catalogue_gen_v1') || '1', 10) || 1;
    if (props.setProperty) props.setProperty('catalogue_gen_v1', String((cur % 1000000) + 1));
  } catch (e) {}
}

function compresserCache_(json) {
  if (typeof Utilities !== 'undefined' && Utilities.gzip && Utilities.newBlob && Utilities.base64Encode) {
    try {
      const bytes = Utilities.gzip(Utilities.newBlob(json, 'application/json')).getBytes();
      return 'gz:' + Utilities.base64Encode(bytes);
    } catch (e) {}
  }
  return 'js:' + json;
}

function decompresserCache_(texte) {
  if (!texte) return null;
  if (texte.indexOf('gz:') === 0 && typeof Utilities !== 'undefined' && Utilities.ungzip && Utilities.base64Decode && Utilities.newBlob) {
    const bytes = Utilities.base64Decode(texte.slice(3));
    return Utilities.ungzip(Utilities.newBlob(bytes, 'application/x-gzip')).getDataAsString('UTF-8');
  }
  if (texte.indexOf('js:') === 0) return texte.slice(3);
  return texte;
}

function cacheLireChunks_(cle) {
  if (typeof CacheService === 'undefined') return null;
  try {
    const cache = CacheService.getScriptCache();
    const nb = parseInt(cache.get(cle + '_n') || '0', 10) || 0;
    if (!nb || nb > 60) return null;
    const keys = [];
    for (let i = 0; i < nb; i++) keys.push(cle + '_' + i);
    const parts = [];
    if (typeof cache.getAll === 'function') {
      const got = cache.getAll(keys) || {};
      for (let i = 0; i < keys.length; i++) {
        const p = got[keys[i]];
        if (p === null || p === undefined) return null;
        parts.push(p);
      }
    } else {
      for (let i = 0; i < keys.length; i++) {
        const part = cache.get(keys[i]);
        if (part === null || part === undefined) return null;
        parts.push(part);
      }
    }
    const raw = decompresserCache_(parts.join(''));
    return raw ? JSON.parse(raw) : null;
  } catch (e) {
    return null;
  }
}

function cacheEcrireChunks_(cle, obj, ttlSec) {
  if (typeof CacheService === 'undefined') return;
  try {
    const payload = compresserCache_(JSON.stringify(obj));
    const maxChars = payload.indexOf('gz:') === 0 ? 88000 : 42000;
    const nb = Math.ceil(payload.length / maxChars) || 1;
    if (nb > 60) return;
    const cache = CacheService.getScriptCache();
    const ttl = ttlSec || 180;
    const entries = {};
    for (let i = 0; i < nb; i++) {
      entries[cle + '_' + i] = payload.slice(i * maxChars, (i + 1) * maxChars);
    }
    entries[cle + '_n'] = String(nb);
    if (typeof cache.putAll === 'function') {
      cache.putAll(entries, ttl);
    } else {
      Object.keys(entries).forEach(function (k) {
        cache.put(k, entries[k], ttl);
      });
    }
  } catch (e) {}
}

function lignesImages_() {
  try {
    const c = lireContrat_(ONGLETS.image, true);
    const f = feuille_(ONGLETS.image);
    const debut = premiereLigne_(f, null);
    if (!c || f.getLastRow() < debut) return { contrat: c, valeurs: [] };
    const lignes = f.getLastRow() - debut + 1;
    return {
      contrat: c,
      valeurs: f.getRange(debut, 1, lignes, c.derniereColonne).getDisplayValues(),
    };
  } catch (e) {
    return { contrat: null, valeurs: [] };
  }
}

function indexImagesParOeuvre_() {
  const gen = catalogueGen_();
  const cle = 'gm_imgs_' + gen;
  const cached = cacheLireChunks_(cle);
  if (cached) return cached;

  const brut = lignesImages_();
  const c = brut.contrat;
  if (!c) return {};
  const colUrl = colonne_(c, CLES.image.url);
  const colOeuvre = colonne_(c, CLES.image.oeuvreId);
  if (!colUrl || !colOeuvre) return {};
  const colOrdre = colonne_(c, CLES.image.ordre);
  const colLegende = colonne_(c, CLES.image.legende);
  const colCredit = colonne_(c, CLES.image.credit);
  const colPrincipale = colonne_(c, CLES.image.principale);
  const colId = colonne_(c, CLES.image.id);
  const colsRec = colonnesRecadrage_(c);

  const parOeuvre = {};
  brut.valeurs.forEach(function (l) {
    const oeuvreId = cell_(l, colOeuvre);
    const url = photoHttps_(cell_(l, colUrl));
    if (!oeuvreId || !url) return;
    if (!parOeuvre[oeuvreId]) parOeuvre[oeuvreId] = [];
    parOeuvre[oeuvreId].push({
      id: cell_(l, colId),
      url: url,
      ordre: nombre_(cell_(l, colOrdre)),
      principale: estPrincipale_(cell_(l, colPrincipale)),
      legende: cell_(l, colLegende),
      credit: cell_(l, colCredit),
      recadrage: recadrage_(l, colsRec),
    });
  });
  Object.keys(parOeuvre).forEach(function (oid) {
    parOeuvre[oid].sort(function (a, b) { return (a.ordre || 999) - (b.ordre || 999); });
  });
  cacheEcrireChunks_(cle, parOeuvre, 180);
  return parOeuvre;
}

function lireImagesOeuvre_(id) {
  const index = indexImagesParOeuvre_();
  const liste = index[String(id)];
  return liste ? liste.slice() : [];
}

function imagesPrincipales_() {
  const brut = lignesImages_();
  const c = brut.contrat;
  if (!c) return {};
  const colUrl = colonne_(c, CLES.image.url);
  const colOeuvre = colonne_(c, CLES.image.oeuvreId);
  if (!colUrl || !colOeuvre) return {};
  const colOrdre = colonne_(c, CLES.image.ordre);
  const colPrincipale = colonne_(c, CLES.image.principale);
  const colsRec = colonnesRecadrage_(c);
  const choix = {};
  brut.valeurs.forEach(function (l) {
    const oeuvreId = cell_(l, colOeuvre);
    const url = photoHttps_(cell_(l, colUrl));
    if (!oeuvreId || !url) return;
    const ordre = nombre_(cell_(l, colOrdre)) || 999;
    const principale = estPrincipale_(cell_(l, colPrincipale));
    const actuel = choix[oeuvreId];
    if (!actuel || (principale && !actuel.principale) ||
        (principale === actuel.principale && ordre < actuel.ordre)) {
      choix[oeuvreId] = {
        url: url,
        ordre: ordre,
        principale: principale,
        recadrage: recadrage_(l, colsRec),
      };
    }
  });
  const principales = {};
  Object.keys(choix).forEach(function (id) {
    principales[id] = { url: choix[id].url, recadrage: choix[id].recadrage || null };
  });
  return principales;
}

/* ------------------------------------------------------------------ */
/* Assemblage des données                                              */
/* ------------------------------------------------------------------ */

function charger_(forcer) {
  const gen = catalogueGen_();
  const cleCat = 'gm_cat_' + gen;
  if (!forcer) {
    const cached = cacheLireChunks_(cleCat);
    if (cached && Array.isArray(cached.oeuvres)) return cached;
  }
  const cOeuvre = lireContrat_(ONGLETS.oeuvre);
  const cQui = lireContrat_(ONGLETS.artiste);
  const cType = lireContrat_(ONGLETS.type);
  const cColl = lireContrat_(ONGLETS.collection);
  const cLieu = lireContrat_(ONGLETS.lieu);
  const imagesPrincipales = imagesPrincipales_();

  const colO = {};
  Object.keys(CLES.oeuvre).forEach(function (k) {
    colO[k] = colonne_(cOeuvre, CLES.oeuvre[k]);
  });
  const colQ = {};
  Object.keys(CLES.artiste).forEach(function (k) {
    colQ[k] = colonne_(cQui, CLES.artiste[k]);
  });
  const colT = {};
  Object.keys(CLES.type).forEach(function (k) {
    colT[k] = colonne_(cType, CLES.type[k]);
  });
  const colC = {};
  Object.keys(CLES.collection).forEach(function (k) {
    colC[k] = colonne_(cColl, CLES.collection[k]);
  });

  // Colonnes photo : le libellé du dictionnaire fait foi (l'en-tête du
  // classeur n'affiche que l'emoji). Ordre du classeur conservé.
  const dictionnaire = lireDictionnaire_();
  const colPhotos = [];
  cOeuvre.cles.forEach(function (k, i) {
    const libelle = libelleColonne_(dictionnaire, k, cOeuvre.entetes[i], i + 1);
    if (libelle.indexOf('Photo') !== -1) colPhotos.push(i + 1);
  });

  const qui = valeurs_(ONGLETS.artiste, 1, cQui.derniereColonne);
  const parId = {};
  qui.valeurs.forEach(function (l) {
    const id = cell_(l, colQ.id);
    if (!id) return;
    parId[id] = {
      id: id,
      nom: cell_(l, colQ.intitule) || cell_(l, colQ.nom) || cell_(l, colQ.prenom),
      type: cell_(l, colQ.type),
      continent: cell_(l, colQ.continent),
      drapeau: cell_(l, colQ.drapeau),
      pays: cell_(l, colQ.pays),
      pays1Id: cell_(l, colQ.pays1Id),
      pays2Id: cell_(l, colQ.pays2Id),
      pays3Id: cell_(l, colQ.pays3Id),
      naissance: cell_(l, colQ.naissance),
      deces: cell_(l, colQ.deces),
      commentaire: cell_(l, colQ.commentaire),
    };
  });

  const types = {};
  valeurs_(ONGLETS.type, 1, cType.derniereColonne).valeurs.forEach(function (l) {
    const id = cell_(l, colT.id);
    const nom = cell_(l, colT.nom);
    // La ligne de contrat (identifiant seul) n'est pas un type réel.
    if (!id || !nom) return;
    types[id] = {
      id: id,
      nom: nom,
      categorie: cell_(l, colT.categorie),
      emoji: cell_(l, colT.emoji),
      support: colT.support ? cell_(l, colT.support) : '',
      famille: colT.famille ? cell_(l, colT.famille) : '',
      cadreDefaut: colT.cadreDefaut ? cell_(l, colT.cadreDefaut) : '',
    };
  });

  const collections = {};
  valeurs_(ONGLETS.collection, 1, cColl.derniereColonne).valeurs.forEach(function (l) {
    const id = cell_(l, colC.id);
    if (!id) return;
    collections[id] = { id: id, nom: cell_(l, colC.nom) };
  });

  // Table des pays : l'onglet « Où » donne le code international de chaque
  // pays, ce qui permet de le placer sur le planisphère.
  const colLieuId = colonne_(cLieu, CLES.lieu.id);
  const colLieuAlpha = colonne_(cLieu, CLES.lieu.alpha2);
  const colLieuNom = colonne_(cLieu, CLES.lieu.nom);
  const colLieuSous = colonne_(cLieu, CLES.lieu.region);
  const colLieuLocalisation = colonne_(cLieu, CLES.lieu.localisation);
  const colLieuCourt = colonne_(cLieu, CLES.lieu.court);
  const colLieuEmoji = colonne_(cLieu, CLES.lieu.emoji);
  const paysParId = {};
  const paysParNom = {};
  let regionCourante = '';
  valeurs_(ONGLETS.lieu, 1, cLieu.derniereColonne).valeurs.forEach(function (l) {
    const nom = cell_(l, colLieuNom);
    const id = cell_(l, colLieuId);
    const alpha2 = cell_(l, colLieuAlpha);
    const localisation = cell_(l, colLieuLocalisation);
    // Les lignes continent/région de « Où » n'ont pas de code pays : elles
    // portent la région qui s'applique aux pays suivants.
    if (!/^[A-Z]{2}$/i.test(alpha2) && localisation) regionCourante = localisation;
    if (!nom || !id || !/^[A-Z]{2}$/i.test(alpha2)) return;
    const pays = {
      id: id,
      nom: nom,
      alpha2: alpha2.toUpperCase(),
      emoji: cell_(l, colLieuEmoji),
      region: regionCourante,
      sousRegion: cell_(l, colLieuSous),
    };
    paysParId[id] = pays;
    paysParNom[nom.toLowerCase()] = pays;
    const court = cell_(l, colLieuCourt);
    if (court && !paysParNom[court.toLowerCase()]) paysParNom[court.toLowerCase()] = pays;
  });

  Object.keys(parId).forEach(function (k) {
    const a = parId[k];
    const ids = [a.pays1Id, a.pays2Id, a.pays3Id];
    let pays = CatalogueLogic.countriesFromIds(ids, paysParId);
    // Repli non destructif pour les anciens enregistrements sans identifiants.
    if (!pays.length && a.pays) {
      pays = String(a.pays).split(',').map(function (nom) {
        return paysParNom[nom.trim().toLowerCase()] || null;
      }).filter(Boolean);
      pays = CatalogueLogic.countriesFromIds(pays.map(function (p) { return p.id; }), paysParId);
    }
    a.paysList = pays;
    if (pays.length) {
      a.pays = pays.map(function (p) { return p.nom; }).join(', ');
      if (!a.drapeau) a.drapeau = pays[0].emoji;
    }
  });

  const brut = valeurs_(ONGLETS.oeuvre, 1, cOeuvre.derniereColonne);
  const oeuvres = [];
  brut.valeurs.forEach(function (l, i) {
    const id = cell_(l, colO.id);
    if (!id) return;
    // Ligne fantôme : un identifiant seul, sans aucune autre valeur.
    let remplis = 0;
    for (let k = 0; k < l.length; k++) if (String(l[k]).trim()) remplis++;
    if (remplis <= 1) return;
    const artisteId = cell_(l, colO.artisteId);
    const collId = cell_(l, colO.collectionId);
    const typeId = cell_(l, colO.typeId);
    const artiste = parId[artisteId] || null;
    const vendu = CatalogueLogic.isSold(cell_(l, colO.vendu));
    const paysBrut = artiste ? artiste.pays : '';
    const paysList = artiste ? artiste.paysList || [] : [];
    const paysIds = paysList.map(function (p) { return p && p.id ? String(p.id) : ''; }).filter(Boolean);
    const paysNoms = paysList.map(function (p) { return p.nom; });
    const premierPays = paysNoms.length ? paysNoms[0] : String(paysBrut).trim();
    const infoPays = paysList[0] || paysParNom[premierPays.toLowerCase()] || null;
    const principal = imagesPrincipales[id];
    const titreResolu = CatalogueLogic.resolveTitle(cell_(l, colO.titre), [
      cell_(l, colO.typeLibelle) || (types[typeId] ? types[typeId].nom : ''),
      artiste ? artiste.nom : cell_(l, colO.artisteNom),
      cell_(l, colO.hauteur),
      cell_(l, colO.largeur),
      cell_(l, colO.annee)
    ]);
    const typeResolu = cell_(l, colO.typeLibelle) || (types[typeId] ? types[typeId].nom : '');
    const hauteurResolu = cell_(l, colO.hauteur);
    const largeurResolu = cell_(l, colO.largeur);
    const diametreResolu = cell_(l, colO.diametre);
    const photoResolu = photoHttps_(principal ? principal.url : (colPhotos.length ? cell_(l, colPhotos[0]) : ''));
    const supportForce = colO.supportForce ? cell_(l, colO.supportForce) : '';
    const typeInfo = types[typeId] || null;
    const classe = typeof CatalogueLogic.classerOeuvreExposition === 'function'
      ? CatalogueLogic.classerOeuvreExposition({
          id: id,
          titre: titreResolu,
          typeId: typeId,
          type: typeResolu,
          hauteur: hauteurResolu,
          largeur: largeurResolu,
          diametre: diametreResolu,
          photo: photoResolu,
          supportForce: supportForce || (typeInfo && typeInfo.support) || '',
        })
      : { support: 'mural', famille: '', accrochable: true };
    const familleFinale = (classe.support === 'mural' && typeInfo && typeInfo.famille)
      ? typeInfo.famille
      : classe.famille;
    oeuvres.push({
      id: id,
      ligne: brut.debut + i,
      titre: titreResolu,
      artisteId: artisteId,
      artiste: artiste ? artiste.nom : cell_(l, colO.artisteNom),
      artisteType: artiste ? artiste.type : '',
      pays: paysNoms.length ? paysNoms.join(', ') : premierPays,
      paysIds: paysIds,
      paysCode: infoPays ? infoPays.alpha2 : '',
      continent: artiste ? artiste.continent : '',
      drapeau: (infoPays && infoPays.emoji) || (artiste ? artiste.drapeau : cell_(l, colO.drapeau)),
      typeId: typeId,
      type: typeResolu,
      collectionId: collId,
      collection: cell_(l, colO.collectionNom) || (collections[collId] ? collections[collId].nom : ''),
      annee: cell_(l, colO.annee),
      hauteur: hauteurResolu,
      largeur: largeurResolu,
      diametre: diametreResolu,
      vendu: vendu,
      photo: photoResolu,
      recadrage: principal ? principal.recadrage : null,
      support: classe.support,
      famille: familleFinale,
      accrochable: !!classe.accrochable,
    });
  });

  const sortie = {
    oeuvres: oeuvres,
    artistes: Object.keys(parId).map(function (k) { return parId[k]; }),
    types: Object.keys(types).map(function (k) { return types[k]; }),
    collections: Object.keys(collections).map(function (k) { return collections[k]; }),
    colPhotos: colPhotos,
    colO: colO,
    dataStart: brut.debut,
    paysParId: paysParId,
  };
  cacheEcrireChunks_(cleCat, sortie, 180);
  return sortie;
}

/* ------------------------------------------------------------------ */
/* API appelée par l'interface                                         */
/* ------------------------------------------------------------------ */

function api_bootstrap(sessionId, forcer) {
  const droits = droitsSession_(sessionId);
  const peutForcer = Boolean(forcer && droits && droits.editionAutorisee);
  const d = charger_(peutForcer);

  const parCollection = {};
  const parPays = {};
  const parContinent = {};
  const parArtiste = {};
  let vendues = 0;
  const paysParId = d.paysParId || {};
  const paysParNom = {};
  Object.keys(paysParId).forEach(function (pid) {
    const p = paysParId[pid];
    if (p && p.nom) paysParNom[String(p.nom).toLowerCase()] = p;
  });

  d.oeuvres.forEach(function (o) {
    if (o.vendu) vendues++;
    const c = o.collection || 'Sans collection';
    parCollection[c] = (parCollection[c] || 0) + 1;
    const pIds = Array.isArray(o.paysIds) && o.paysIds.length
      ? o.paysIds
      : (Array.isArray(o.paysList) ? o.paysList.map(function (p) { return p && p.id; }).filter(Boolean) : []);
    if (pIds.length) {
      pIds.forEach(function (pid) {
        parPays[pid] = (parPays[pid] || 0) + 1;
      });
    } else if (o.pays && o.pays !== 'Non renseigné') {
      parPays[o.pays] = (parPays[o.pays] || 0) + 1;
    } else {
      const p = 'Non renseigné';
      parPays[p] = (parPays[p] || 0) + 1;
    }
    const k = o.continent || 'Non renseigné';
    parContinent[k] = (parContinent[k] || 0) + 1;
    const a = o.artiste || 'Attribution inconnue';
    parArtiste[a] = (parArtiste[a] || 0) + 1;
  });

  function tri(obj) {
    return Object.keys(obj)
      .map(function (k) { return { nom: k, n: obj[k] }; })
      .sort(function (a, b) { return b.n - a.n; });
  }

  return {
    titre: 'Galerie Mémoires — Catalogue',
    genere: new Date().toISOString(),
    kpi: {
      oeuvres: d.oeuvres.length,
      vendues: vendues,
      disponibles: d.oeuvres.length - vendues,
      artistes: d.artistes.filter(function (a) { return a.type === 'Artiste'; }).length,
      cultures: d.artistes.filter(function (a) { return a.type === 'Culture'; }).length,
      collections: d.collections.length,
      pays: tri(parPays).filter(function (x) { return x.nom !== 'Non renseigné'; }).length,
    },
    parCollection: tri(parCollection),
    parPays: Object.keys(parPays).map(function (id) {
      const info = paysParId[String(id)] || paysParNom[String(id).toLowerCase()] || null;
      return info
        ? { id: id, nom: info.nom, n: parPays[id], emoji: info.emoji || '', alpha2: info.alpha2 || '', region: info.region || '' }
        : { id: '', nom: id, n: parPays[id], emoji: '', alpha2: '', region: '' };
    }).sort(function (a, b) {
      return b.n - a.n;
    }),
    parContinent: tri(parContinent),
    parArtiste: tri(parArtiste).slice(0, 40),
    oeuvres: d.oeuvres,
    paysParId: paysParId,
    options: {
      artistes: d.artistes
        .filter(function (a) { return a.type === 'Artiste' || a.type === 'Culture'; })
        .map(function (a) {
          return {
            id: a.id,
            nom: a.nom,
            type: a.type,
            drapeau: a.drapeau,
            pays: a.pays,
            paysList: a.paysList || [],
            continent: a.continent,
            naissance: a.naissance,
            deces: a.deces,
            commentaire: a.commentaire,
          };
        }),
      collections: d.collections.map(function (c) { return { id: c.id, nom: c.nom }; }),
      types: d.types.map(function (t) { return { id: t.id, nom: t.nom, emoji: t.emoji, support: t.support || '', famille: t.famille || '' }; }),
    },
    droits: droits,
  };
}

function api_detail(id) {
  const c = lireContrat_(ONGLETS.oeuvre);
  const dictionnaire = lireDictionnaire_();
  const f = feuille_(ONGLETS.oeuvre);
  const debut = premiereLigne_(f, null);
  const lignes = f.getLastRow() - debut + 1;
  if (lignes < 1) return null;

  const colId = colonne_(c, CLES.oeuvre.id);
  const ids = f.getRange(debut, colId, lignes, 1).getDisplayValues();
  for (let i = 0; i < ids.length; i++) {
    if (String(ids[i][0]).trim() !== id) continue;
    const ligne = debut + i;
    const plage = f.getRange(ligne, 1, 1, c.derniereColonne);
    const valeurs = plage.getDisplayValues()[0];
    const valeursBrutes = plage.getValues()[0];

    const champs = [];
    const photos = [];
    const colTypeId = colonne_(c, CLES.oeuvre.typeId);
    const typeRenseigne = colTypeId ? String(valeurs[colTypeId - 1]).trim() : '';
    const colVendu = colonne_(c, CLES.oeuvre.vendu);
    const vendu = colVendu ? CatalogueLogic.isSold(valeurs[colVendu - 1]) : false;
    const colArtisteId = colonne_(c, CLES.oeuvre.artisteId);
    const artisteRenseigne = colArtisteId ? String(valeurs[colArtisteId - 1]).trim() : '';
    const colCollectionId = colonne_(c, CLES.oeuvre.collectionId);
    const collectionRenseignee = colCollectionId ? String(valeurs[colCollectionId - 1]).trim() : '';
    const colTypeLibelle = colonne_(c, CLES.oeuvre.typeLibelle);
    const colArtisteNom = colonne_(c, CLES.oeuvre.artisteNom);
    const colAnnee = colonne_(c, CLES.oeuvre.annee);
    const colCollectionNom = colonne_(c, CLES.oeuvre.collectionNom);
    const colHauteur = colonne_(c, CLES.oeuvre.hauteur);
    const colLargeur = colonne_(c, CLES.oeuvre.largeur);
    const colDiametre = colonne_(c, CLES.oeuvre.diametre);
    const paysIdKeys = [CLES.oeuvre.pays1Id];
    const policy = {
      primary: CLES.oeuvre.id,
      artist: CLES.oeuvre.artisteId,
      type: CLES.oeuvre.typeId,
      collection: CLES.oeuvre.collectionId,
      sold: CLES.oeuvre.vendu,
      detail: CLES.oeuvre.detail,
      height: CLES.oeuvre.hauteur,
      width: CLES.oeuvre.largeur,
      diameter: CLES.oeuvre.diametre,
    };
    for (let col = 1; col <= c.derniereColonne; col++) {
      const cle = String(c.cles[col - 1] || '').trim();
      const entete = String(c.entetes[col - 1] || '').trim();
      const marqueur = String(c.marqueurs[col - 1]).trim();
      const estMesure = cle === CLES.oeuvre.hauteur || cle === CLES.oeuvre.largeur || cle === CLES.oeuvre.diametre;
      const valeur = estMesure
        ? CatalogueLogic.dimensionValue(valeursBrutes[col - 1])
        : String(valeurs[col - 1]).trim();
      const libelle = libelleColonne_(dictionnaire, cle, entete, col);

      // L'identifiant technique n'a pas sa place sur la fiche.
      if (cle === CLES.oeuvre.id) continue;
      // Colonnes internes (emoji de type, date, secrets -XXX-) volontairement masquées.
      if (CHAMPS_MASQUES[cle] || marqueur === '-XXX-') continue;
      // Le statut vendu est porté par la case à cocher de l'en-tête.
      if (cle === CLES.oeuvre.vendu) continue;
      // Le titre complet est déjà affiché en tête de fiche et sur les cartes.
      if (cle === CLES.oeuvre.titre) continue;
      // Les références pays et le drapeau sont rendus sous une forme lisible
      // dans le bloc « Origine », jamais comme des codes bruts.
      if (paysIdKeys.indexOf(cle) !== -1 || cle === CLES.oeuvre.drapeau) continue;
      // Si le type est renseigné, son libellé calculé ferait doublon avec la liste.
      if (cle === CLES.oeuvre.typeLibelle && typeRenseigne) continue;
      // Les libellés relationnels calculés font doublon avec les listes de noms.
      if (cle === CLES.oeuvre.artisteNom && artisteRenseigne) continue;
      if (cle === CLES.oeuvre.collectionNom && collectionRenseignee) continue;

      if (libelle.indexOf('Photo') !== -1) {
        const photoSure = photoHttps_(valeur);
        if (photoSure) photos.push(photoSure);
        continue;
      }
      // Pastille calculée d'un seul signe (💶, 🗓️…) : aucune information utile.
      if (marqueur === '-Fx-' && valeur && valeur.length <= 2) continue;
      if (!cle && !entete && !valeur && marqueur !== '-Fx-') continue;
      // Clé « -- » : libellé fourre-tout du dictionnaire, contenu réel douteux.
      if (cle === '--') continue;
      if (marqueur === '-Fx-') {
        // Les colonnes calculées restent visibles, sauf le bruit interne :
        // titre recomposé (sans libellé), liens d'image et pastilles d'un signe.
        if (libelle.indexOf('Colonne ') === 0) continue;
        if (/^https?:\/\//i.test(valeur)) continue;
        if (valeur.length < 3) continue;
      }

      champs.push({
        col: col,
        cle: cle,
        entete: libelle,
        marqueur: marqueur,
        valeur: valeur,
        editable: CatalogueLogic.canEditColumn(cle, marqueur, policy),
      });
    }
    const notice = CatalogueLogic.noticeOeuvre({
      type: cell_(valeurs, colTypeLibelle),
      artiste: cell_(valeurs, colArtisteNom),
      hauteur: colHauteur ? valeursBrutes[colHauteur - 1] : '',
      largeur: colLargeur ? valeursBrutes[colLargeur - 1] : '',
      diametre: colDiametre ? valeursBrutes[colDiametre - 1] : '',
      annee: cell_(valeurs, colAnnee),
      collection: cell_(valeurs, colCollectionNom),
    });
    const images = lireImagesOeuvre_(id);
    const photosEffectives = images.length
      ? images.map(function (image) { return image.url; })
      : photos;
    return {
      id: id,
      ligne: ligne,
      vendu: vendu,
      notice: notice,
      champs: champs,
      photos: photosEffectives,
      images: images,
    };
  }
  return null;
}

function feuilleReferencePourCle_(cle) {
  if (cle === CLES.oeuvre.artisteId) return { onglet: ONGLETS.artiste, cle: CLES.artiste.id };
  if (cle === CLES.oeuvre.typeId) return { onglet: ONGLETS.type, cle: CLES.type.id };
  if (cle === CLES.oeuvre.collectionId) return { onglet: ONGLETS.collection, cle: CLES.collection.id };
  return null;
}

function idReferenceExisteDansOnglet_(onglet, cle, valeur) {
  if (valeur === '') return true;
  const contrat = lireContrat_(onglet, true);
  const col = colonne_(contrat, cle);
  if (!col) throw new Error('La clé de la liste de référence manque : ' + onglet);
  const f = feuille_(onglet);
  const debut = premiereLigne_(f, null);
  const lignes = f.getLastRow() - debut + 1;
  if (lignes < 1) return false;
  const valeurs = f.getRange(debut, col, lignes, 1).getDisplayValues();
  return valeurs.some(function (r) { return String(r[0]).trim() === String(valeur).trim(); });
}

function trouverLigneParId_(feuille, contrat, id) {
  const colId = colonne_(contrat, CLES.oeuvre.id);
  if (!colId) throw new Error('La clé de l’identifiant produit manque dans le classeur.');
  const debut = premiereLigne_(feuille, null);
  const lignes = feuille.getLastRow() - debut + 1;
  if (lignes < 1) return 0;
  const ids = feuille.getRange(debut, colId, lignes, 1).getDisplayValues();
  const trouves = [];
  for (let i = 0; i < ids.length; i++) {
    if (String(ids[i][0]).trim() === String(id).trim()) trouves.push(debut + i);
  }
  if (trouves.length > 1) throw new Error('Identifiant produit dupliqué; aucune modification effectuée.');
  return trouves.length ? trouves[0] : 0;
}

/** Retrouve la ligne d'une photo dans la feuille Image par son identifiant. */
function trouverLigneImage_(feuille, contrat, id) {
  const colId = colonne_(contrat, CLES.image.id);
  if (!colId) throw new Error('La clé de l’identifiant photo manque dans la feuille Image.');
  const debut = premiereLigne_(feuille, null);
  const lignes = feuille.getLastRow() - debut + 1;
  if (lignes < 1) return 0;
  const ids = feuille.getRange(debut, colId, lignes, 1).getDisplayValues();
  const trouves = [];
  for (let i = 0; i < ids.length; i++) {
    if (String(ids[i][0]).trim() === String(id).trim()) trouves.push(debut + i);
  }
  if (trouves.length > 1) throw new Error('Identifiant photo dupliqué; aucune modification effectuée.');
  return trouves.length ? trouves[0] : 0;
}

/** Contrôle et arrondit les quatre points reçus de l'interface. */
function normaliserQuad_(points) {
  if (points === null || points === undefined) return null;
  const lirePoint = function (p) {
    if (!p) return null;
    const x = Number(p.x);
    const y = Number(p.y);
    if (!isFinite(x) || !isFinite(y) || x < 0 || x > 1 || y < 0 || y > 1) return null;
    return { x: Math.round(x * 10000) / 10000, y: Math.round(y * 10000) / 10000 };
  };
  const quad = {
    tl: lirePoint(points.tl),
    tr: lirePoint(points.tr),
    br: lirePoint(points.br),
    bl: lirePoint(points.bl),
  };
  if (!quad.tl || !quad.tr || !quad.br || !quad.bl) {
    throw new Error('Les quatre coins doivent être renseignés, entre 0 et 1.');
  }
  if (!quadValide_(quad)) {
    throw new Error('Le cadre est invalide : les quatre coins doivent former un quadrilatère convexe.');
  }
  return quad;
}

function colonneDemandee_(contrat, cle, colSecours) {
  const col = parseInt(colSecours, 10);
  if (!col || col < 1 || col > contrat.derniereColonne) throw new Error('Colonne invalide; rechargez la fiche.');
  if (String(contrat.cles[col - 1] || '').trim() !== String(cle || '').trim()) {
    throw new Error('Le classeur a changé pendant la modification; rechargez la fiche.');
  }
  return col;
}

function journalLire_() {
  const brut = PropertiesService.getScriptProperties().getProperty('journal_ecritures_v2');
  if (!brut) return null;
  try {
    const entree = JSON.parse(brut);
    return entree && Array.isArray(entree.changes) && entree.changes.length ? entree : null;
  } catch (e) {
    return null;
  }
}

function journalEcrire_(entree) {
  const props = PropertiesService.getScriptProperties();
  if (!entree) {
    props.deleteProperty('journal_ecritures_v2');
    return;
  }
  const brut = JSON.stringify(entree);
  if (CatalogueLogic.utf8ByteLength(brut) > 7000) {
    throw new Error('Cette modification est trop longue pour être annulée en toute sécurité. Aucun changement n’a été enregistré.');
  }
  props.setProperty('journal_ecritures_v2', brut);
}

function libelleJournal_(entree) {
  const champs = entree.changes.map(function (c) {
    return String(c.label || c.cle)
      .replace(/[\u{1F000}-\u{1FAFF}\u{2600}-\u{27BF}\u{FE0F}\u{20E3}]/gu, '').trim();
  });
  return champs.length === 1 ? champs[0] : champs.length + ' champs';
}

function valeurAffichableJournal_(encoded) {
  const valeur = CatalogueLogic.decodeCellValue(encoded);
  if (Object.prototype.toString.call(valeur) === '[object Date]') {
    return Utilities.formatDate(valeur, 'Europe/Paris', 'dd/MM/yyyy HH:mm');
  }
  return valeur === null || valeur === undefined ? '' : String(valeur);
}

function valeursMesureEgales_(actuelBrut, avantTexte) {
  const dispA = CatalogueLogic.dimensionValue(actuelBrut);
  const dispB = CatalogueLogic.dimensionValue(avantTexte);
  if (dispA === '' && dispB === '') return true;
  try {
    const a = CatalogueLogic.parseDimension(actuelBrut);
    const b = CatalogueLogic.parseDimension(avantTexte);
    return CatalogueLogic.valuesEqual(a, b);
  } catch (e) {
    return String(actuelBrut === null || actuelBrut === undefined ? '' : actuelBrut).trim() === String(avantTexte || '').trim();
  }
}

function api_derniere_modification(sessionId) {
  const entree = journalLire_();
  if (!entree) return null;
  const sidEntree = String(entree.sessionId || '');
  const sidAppel = String(sessionId || '');
  if (!sidAppel && !utilisateurEstProprietaire_()) return null;
  if (sidEntree !== sidAppel) return null;
  const seul = entree.changes.length === 1 ? entree.changes[0] : null;
  return {
    champ: libelleJournal_(entree),
    titre: entree.titre || 'cette œuvre',
    avant: seul ? valeurAffichableJournal_(seul.avant) : '',
    apres: seul ? valeurAffichableJournal_(seul.apres) : '',
    nombre: entree.changes.length,
    quand: entree.t,
  };
}

/**
 * Enregistre un ou plusieurs champs d’une œuvre comme une seule opération.
 * La clé ET la colonne affichée sont vérifiées en direct; les formules et les
 * identifiants primaires ne sont jamais modifiés.
 */
function api_enregistrer_lot(id, changements, sessionId) {
  verifierEdition_(sessionId);
  if (!Array.isArray(changements) || !changements.length) return { ok: true, nombre: 0 };
  if (changements.length > 20) throw new Error('Trop de champs à enregistrer en une fois.');

  const verrou = LockService.getScriptLock();
  verrou.waitLock(15000);
  try {
    const c = lireContrat_(ONGLETS.oeuvre, true);
    const f = feuille_(ONGLETS.oeuvre);
    const ligne = trouverLigneParId_(f, c, id);
    if (!ligne) throw new Error('Œuvre introuvable : ' + id);
    const dictionnaire = lireDictionnaire_();

    const policy = {
      primary: CLES.oeuvre.id,
      artist: CLES.oeuvre.artisteId,
      type: CLES.oeuvre.typeId,
      collection: CLES.oeuvre.collectionId,
      sold: CLES.oeuvre.vendu,
      detail: CLES.oeuvre.detail,
      height: CLES.oeuvre.hauteur,
      width: CLES.oeuvre.largeur,
      diameter: CLES.oeuvre.diametre,
    };
    const vues = {};
    const changes = changements.map(function (change) {
      const cle = String(change.cle || '').trim();
      const col = colonneDemandee_(c, cle, change.col);
      if (vues[col]) throw new Error('Le même champ est présent deux fois.');
      vues[col] = true;

      const cellule = f.getRange(ligne, col);
      const marqueur = String(f.getRange(4, col).getDisplayValue()).trim();
      const formule = cellule.getFormula();
      const estMesure = cle === CLES.oeuvre.hauteur || cle === CLES.oeuvre.largeur || cle === CLES.oeuvre.diametre;
      let nouvelle = change.valeur === null || change.valeur === undefined ? '' : change.valeur;
      if (estMesure) nouvelle = CatalogueLogic.parseDimension(nouvelle);
      if (change.avant === undefined) throw new Error('Rechargez la fiche avant d’enregistrer ce champ.');
      CatalogueLogic.validateWrite(cle, marqueur, nouvelle, formule, policy);

      const attendue = String(change.avant).trim();
      const memeValeur = estMesure
        ? valeursMesureEgales_(cellule.getValue(), attendue)
        : (String(cellule.getDisplayValue()).trim() === attendue);
      if (!memeValeur) {
        throw new Error('Ce champ a changé depuis son affichage; rechargez la fiche avant de réessayer.');
      }

      const ref = feuilleReferencePourCle_(cle);
      if (ref && !idReferenceExisteDansOnglet_(ref.onglet, ref.cle, String(nouvelle).trim())) {
        throw new Error('Choisissez une valeur présente dans la liste.');
      }

      return {
        cle: cle,
        col: col,
        label: libelleColonne_(dictionnaire, cle, c.entetes[col - 1], col),
        marqueur: marqueur,
        attendue: attendue,
        estMesure: estMesure,
        avant: CatalogueLogic.encodeCellValue(cellule.getValue()),
        apresEntree: nouvelle,
        cellule: cellule,
      };
    });

    const colTitre = colonne_(c, CLES.oeuvre.titre);
    const entree = {
      t: new Date().toISOString(),
      id: String(id),
      sessionId: String(sessionId || ''),
      titre: colTitre ? String(f.getRange(ligne, colTitre).getDisplayValue()).trim() : '',
      changes: changes.map(function (x) {
        return { cle: x.cle, col: x.col, label: x.label, avant: x.avant, apres: null };
      }),
    };

    const appliquees = [];
    let annulationIndisponible = false;
    try {
      changes.forEach(function (x, i) {
        // Relit la clé et la formule juste avant chaque écriture.
        if (String(c.cles[x.col - 1] || '').trim() !== x.cle) throw new Error('La colonne a été réorganisée; rechargez la fiche.');
        if (String(f.getRange(4, x.col).getDisplayValue()).trim() !== x.marqueur) {
          throw new Error('Le contrat de cette colonne a changé; rechargez la fiche.');
        }
        if (x.cellule.getFormula()) throw new Error('Cette cellule contient une formule : écriture refusée.');
        const memeValeur = x.estMesure
          ? valeursMesureEgales_(x.cellule.getValue(), x.attendue)
          : (String(x.cellule.getDisplayValue()).trim() === x.attendue);
        if (!memeValeur) {
          throw new Error('Ce champ a changé depuis son affichage; rechargez la fiche avant de réessayer.');
        }
        const entreeSaisie = (!x.estMesure && typeof x.apresEntree === 'string' && CatalogueLogic.safeSheetText)
          ? CatalogueLogic.safeSheetText(x.apresEntree)
          : x.apresEntree;
        x.cellule.setValue(entreeSaisie);
        appliquees.push(x);
        if (x.cellule.getFormula()) {
          throw new Error('Cette saisie est interprétée comme une formule : écriture refusée.');
        }
        entree.changes[i].apres = CatalogueLogic.encodeCellValue(x.cellule.getValue());
      });
      if (CatalogueLogic.utf8ByteLength(JSON.stringify(entree)) > 7000) {
        journalEcrire_(null);
        annulationIndisponible = true;
      } else {
        journalEcrire_(entree);
      }
      invaliderCacheCatalogue_();
    } catch (e) {
      appliquees.reverse().forEach(function (x) {
        try { x.cellule.setValue(CatalogueLogic.decodeCellValue(x.avant)); } catch (rollbackError) {}
      });
      throw e;
    }

    return { ok: true, ligne: ligne, nombre: changes.length, annulationIndisponible: annulationIndisponible };
  } finally {
    verrou.releaseLock();
  }
}

/** Compatibilité d’un champ; la fiche utilise l’écriture atomique par lot. */
function api_enregistrer(id, cle, colSecours, valeur, sessionId) {
  verifierEdition_(sessionId);
  const f = feuille_(ONGLETS.oeuvre);
  const c = lireContrat_(ONGLETS.oeuvre, true);
  const ligne = trouverLigneParId_(f, c, id);
  if (!ligne) throw new Error('Œuvre introuvable : ' + id);
  const col = colonneDemandee_(c, cle, colSecours);
  const avant = f.getRange(ligne, col).getDisplayValue();
  return api_enregistrer_lot(id, [{ cle: cle, col: col, avant: avant, valeur: valeur }], sessionId);
}

/**
 * Enregistre le recadrage manuel d'une photo : quatre points normalisés
 * écrits dans les colonnes Q–T de la feuille Image. Un appel avec `points`
 * à null efface le recadrage et rétablit la photo entière.
 */
function api_enregistrer_recadrage(imageId, points, sessionId) {
  verifierEdition_(sessionId);
  const id = String(imageId || '').trim();
  if (!id) throw new Error('Photo introuvable.');
  const quad = normaliserQuad_(points);

  const verrou = LockService.getScriptLock();
  verrou.waitLock(15000);
  try {
    const c = lireContrat_(ONGLETS.image, true);
    const f = feuille_(ONGLETS.image);
    const ligne = trouverLigneImage_(f, c, id);
    if (!ligne) throw new Error('Photo introuvable : ' + id);

    const cols = colonnesRecadrage_(c);
    if (!cols.hg || !cols.hd || !cols.bd || !cols.bg) {
      throw new Error('Les quatre colonnes de recadrage manquent dans la feuille Image.');
    }
    const cibles = [
      { cle: CLES.image.recadrageHG, col: cols.hg, point: quad ? quad.tl : null },
      { cle: CLES.image.recadrageHD, col: cols.hd, point: quad ? quad.tr : null },
      { cle: CLES.image.recadrageBD, col: cols.bd, point: quad ? quad.br : null },
      { cle: CLES.image.recadrageBG, col: cols.bg, point: quad ? quad.bl : null },
    ];

    const avant = [];
    cibles.forEach(function (x) {
      if (String(c.cles[x.col - 1] || '').trim() !== x.cle) {
        throw new Error('La feuille Image a été réorganisée; rechargez la fiche.');
      }
      const cellule = f.getRange(ligne, x.col);
      if (cellule.getFormula()) {
        throw new Error('Une colonne de recadrage contient une formule : écriture refusée.');
      }
      avant.push({ cellule: cellule, valeur: cellule.getValue() });
      x.cellule = cellule;
    });

    try {
      cibles.forEach(function (x) {
        x.cellule.setValue(x.point ? textePoint_(x.point) : '');
      });
    } catch (e) {
      avant.forEach(function (x) {
        try { x.cellule.setValue(x.valeur); } catch (rollbackError) {}
      });
      throw e;
    }

    // Relecture de contrôle : la réponse porte l'état réellement écrit.
    const relu = cibles.map(function (x) {
      return String(f.getRange(ligne, x.col).getDisplayValue()).trim();
    });
    invaliderCacheCatalogue_();
    return {
      ok: true,
      ligne: ligne,
      sessionId: String(sessionId || ''),
      valeurs: relu,
      recadrage: quad,
    };
  } finally {
    verrou.releaseLock();
  }
}

/**
 * Enregistre un lot de recadrages (maximum 60). Chaque ligne n'est écrite que
 * si les quatre cellules sont vides : un recadrage manuel n'est jamais écrasé.
 */
function api_enregistrer_recadrages_lot(items, sessionId) {
  verifierEdition_(sessionId);
  if (!Array.isArray(items) || !items.length) {
    return { ok: true, ecrits: 0, ignores: 0, erreurs: [] };
  }
  if (items.length > 60) throw new Error('Trop de recadrages en une fois (60 maximum).');

  const verrou = LockService.getScriptLock();
  verrou.waitLock(30000);
  try {
    const c = lireContrat_(ONGLETS.image, true);
    const f = feuille_(ONGLETS.image);
    const cols = colonnesRecadrage_(c);
    if (!cols.hg || !cols.hd || !cols.bd || !cols.bg) {
      throw new Error('Les quatre colonnes de recadrage manquent dans la feuille Image.');
    }
    const resultat = { ok: true, ecrits: 0, ignores: 0, erreurs: [] };

    items.forEach(function (item) {
      const id = String(item && item.imageId || '').trim();
      if (!id) {
        resultat.erreurs.push({ id: '', message: 'Identifiant manquant.' });
        return;
      }
      try {
        const quad = normaliserQuad_(item.points);
        if (!quad) throw new Error('Points manquants.');
        const ligne = trouverLigneImage_(f, c, id);
        if (!ligne) throw new Error('Photo introuvable.');

        const cibles = [
          { cle: CLES.image.recadrageHG, col: cols.hg, texte: textePoint_(quad.tl) },
          { cle: CLES.image.recadrageHD, col: cols.hd, texte: textePoint_(quad.tr) },
          { cle: CLES.image.recadrageBD, col: cols.bd, texte: textePoint_(quad.br) },
          { cle: CLES.image.recadrageBG, col: cols.bg, texte: textePoint_(quad.bl) },
        ];
        cibles.forEach(function (x) {
          if (String(c.cles[x.col - 1] || '').trim() !== x.cle) {
            throw new Error('La feuille Image a été réorganisée.');
          }
          const cellule = f.getRange(ligne, x.col);
          if (cellule.getFormula()) {
            throw new Error('Une colonne de recadrage contient une formule.');
          }
          if (String(cellule.getDisplayValue()).trim() !== '') {
            throw new Error('Un recadrage existe déjà.');
          }
          x.cellule = cellule;
        });

        const avant = cibles.map(function (x) { return x.cellule.getValue(); });
        try {
          cibles.forEach(function (x) { x.cellule.setValue(x.texte); });
        } catch (e) {
          cibles.forEach(function (x, i) {
            try { x.cellule.setValue(avant[i]); } catch (rollbackError) {}
          });
          throw e;
        }
        resultat.ecrits++;
      } catch (e) {
        if (/existe déjà/.test(e.message)) {
          resultat.ignores++;
        } else {
          resultat.erreurs.push({ id: id, message: e.message });
        }
      }
    });
    if (resultat.ecrits > 0) invaliderCacheCatalogue_();
    return resultat;
  } finally {
    verrou.releaseLock();
  }
}

function api_set_vendu(id, etat, attendu, sessionId) {
  verifierEdition_(sessionId);
  const c = lireContrat_(ONGLETS.oeuvre, true);
  const col = colonne_(c, CLES.oeuvre.vendu);
  if (!col) throw new Error('Colonne « vendu » absente du classeur.');
  const f = feuille_(ONGLETS.oeuvre);
  const ligne = trouverLigneParId_(f, c, id);
  if (!ligne) throw new Error('Œuvre introuvable : ' + id);
  const cellule = f.getRange(ligne, col);
  const actuel = CatalogueLogic.isSold(cellule.getValue());
  if (attendu !== undefined && actuel !== !!attendu) {
    throw new Error('Le statut a changé depuis l’affichage; rechargez la fiche.');
  }
  const valeur = etat ? 'Vendu' : '';
  if (actuel === !!etat) return { ok: true, ligne: ligne, inchangé: true };
  return api_enregistrer_lot(id, [{
    cle: CLES.oeuvre.vendu,
    col: col,
    avant: cellule.getDisplayValue(),
    valeur: valeur,
  }], sessionId);
}

/**
 * Ajoute une collection en bas de l'onglet Collection.
 * La colonne A porte l'identifiant; la colonne B (comptage) est copiée de la
 * dernière ligne, formules et formats compris. Aucune ligne existante n'est
 * modifiée.
 */
function api_creer_collection(nom, sessionId) {
  verifierEdition_(sessionId);
  const nomPropre = CatalogueLogic.normalizeCollectionName(nom);
  const verrou = LockService.getScriptLock();
  verrou.waitLock(15000);
  try {
    const c = lireContrat_(ONGLETS.collection, true);
    const f = feuille_(ONGLETS.collection);
    const colId = colonne_(c, CLES.collection.id);
    const colNom = colonne_(c, CLES.collection.nom);
    if (colId !== 1) throw new Error('La colonne A ne porte pas la clé d’identifiant de collection.');
    if (!colNom) throw new Error('La colonne du nom de collection est introuvable.');

    const debut = premiereLigne_(f, null);
    const derniere = f.getLastRow();
    const lignes = Math.max(derniere - debut + 1, 0);
    const existantes = lignes > 0
      ? f.getRange(debut, 1, lignes, c.derniereColonne).getDisplayValues()
      : [];
    const ids = {};
    const noms = [];
    existantes.forEach(function (l) {
      const id = cell_(l, colId);
      const nomExistant = cell_(l, colNom);
      if (id) ids[id] = true;
      if (nomExistant) noms.push(nomExistant);
    });
    if (CatalogueLogic.collectionNameExists(nomPropre, noms)) {
      throw new Error('Cette collection existe déjà.');
    }

    const id = CatalogueLogic.uniqueCollectionId(Utilities.getUuid(), ids);
    const ligne = Math.max(derniere + 1, 5);
    const exMaxRows = f.getMaxRows();
    if (ligne > exMaxRows) f.insertRowsAfter(exMaxRows, ligne - exMaxRows);
    const cible = f.getRange(ligne, 1, 1, c.derniereColonne);
    const snapCible = cible.getValues()[0];
    try {
      if (derniere >= 5) {
        // Copie les formules (colonne B) et les formats de la dernière ligne.
        f.getRange(derniere, 1, 1, c.derniereColonne).copyTo(cible);
      }
      const nomSaisi = CatalogueLogic.safeSheetText ? CatalogueLogic.safeSheetText(nomPropre) : nomPropre;
      cible.getCell(1, colId).setValue(id);
      cible.getCell(1, colNom).setValue(nomSaisi);
      if (typeof SpreadsheetApp !== 'undefined' && SpreadsheetApp.flush) SpreadsheetApp.flush();

      if ((cible.getCell(1, colNom).getFormula && cible.getCell(1, colNom).getFormula()) ||
          (cible.getCell(1, colId).getFormula && cible.getCell(1, colId).getFormula())) {
        throw new Error('Cette saisie est interprétée comme une formule : création refusée.');
      }
      const relu = f.getRange(ligne, 1, 1, c.derniereColonne).getDisplayValues()[0];
      if (cell_(relu, colId) !== id || cell_(relu, colNom) !== nomPropre) {
        throw new Error('La collection n’a pas pu être relue après création.');
      }
      invaliderCacheCatalogue_();
      return { id: id, nom: nomPropre, ligne: ligne };
    } catch (err) {
      restaurerLigneSnapshot_(f, ligne, c, snapCible);
      if (ligne > exMaxRows && typeof f.deleteRow === 'function') {
        try { f.deleteRow(ligne); } catch (eDel) {}
      }
      throw err;
    }
  } finally {
    verrou.releaseLock();
  }
}

/** Ancien point d'entrée, conservé pour les liens/clients déjà publiés. */
function api_basculer_vendu(id, sessionId) {
  verifierEdition_(sessionId);
  const c = lireContrat_(ONGLETS.oeuvre, true);
  const col = colonne_(c, CLES.oeuvre.vendu);
  const f = feuille_(ONGLETS.oeuvre);
  const ligne = trouverLigneParId_(f, c, id);
  if (!ligne || !col) throw new Error('Œuvre ou colonne « vendu » introuvable.');
  const actuel = CatalogueLogic.isSold(f.getRange(ligne, col).getValue());
  return api_set_vendu(id, !actuel, actuel, sessionId);
}

function api_annuler(sessionId) {
  verifierEdition_(sessionId);
  const verrou = LockService.getScriptLock();
  verrou.waitLock(15000);
  try {
    const entree = journalLire_();
    if (!entree) throw new Error('Aucune modification récente à annuler.');
    if (String(entree.sessionId || '') !== String(sessionId || '')) {
      throw new Error('La dernière modification appartient à une autre session; cette annulation n’est pas proposée ici.');
    }
    const c = lireContrat_(ONGLETS.oeuvre, true);
    const f = feuille_(ONGLETS.oeuvre);
    const ligne = trouverLigneParId_(f, c, entree.id);
    if (!ligne) throw new Error('Œuvre introuvable : ' + entree.id);
    const policy = {
      primary: CLES.oeuvre.id,
      artist: CLES.oeuvre.artisteId,
      type: CLES.oeuvre.typeId,
      collection: CLES.oeuvre.collectionId,
      sold: CLES.oeuvre.vendu,
      detail: CLES.oeuvre.detail,
      height: CLES.oeuvre.hauteur,
      width: CLES.oeuvre.largeur,
      diameter: CLES.oeuvre.diametre,
    };

    const changes = entree.changes.map(function (change) {
      let col = parseInt(change.col, 10);
      if (!col || String(c.cles[col - 1] || '').trim() !== change.cle) {
        const occurrences = [];
        c.cles.forEach(function (key, index) { if (String(key).trim() === change.cle) occurrences.push(index + 1); });
        if (occurrences.length !== 1) throw new Error('La colonne a changé ou est ambiguë; annulation refusée.');
        col = occurrences[0];
      }
      const cellule = f.getRange(ligne, col);
      const marqueur = String(f.getRange(4, col).getDisplayValue()).trim();
      if (!CatalogueLogic.canEditColumn(change.cle, marqueur, policy)) {
        throw new Error('Le contrat de ce champ a changé; annulation refusée.');
      }
      if (cellule.getFormula() || marqueur === '-Fx-') throw new Error('La cellule est devenue une formule; annulation refusée.');
      const courant = cellule.getValue();
      if (!CatalogueLogic.valuesEqual(courant, CatalogueLogic.decodeCellValue(change.apres))) {
        throw new Error('Cette valeur a changé depuis. Pour ne pas écraser une correction plus récente, l’annulation est refusée.');
      }
      return {
        cle: change.cle,
        col: col,
        cellule: cellule,
        courant: CatalogueLogic.encodeCellValue(courant),
        avant: change.avant,
        apres: change.apres,
      };
    });

    const restaurees = [];
    try {
      changes.slice().reverse().forEach(function (change) {
        if (change.cellule.getFormula()) throw new Error('Une formule est apparue; annulation refusée.');
        if (!CatalogueLogic.valuesEqual(change.cellule.getValue(), CatalogueLogic.decodeCellValue(change.apres))) {
          throw new Error('Une valeur a changé pendant l’annulation; rien ne sera écrasé.');
        }
        const brutAvant = CatalogueLogic.decodeCellValue(change.avant);
        const valAvant = (typeof brutAvant === 'string' && CatalogueLogic.safeSheetText)
          ? CatalogueLogic.safeSheetText(brutAvant)
          : brutAvant;
        change.cellule.setValue(valAvant);
        restaurees.push(change);
        if (change.cellule.getFormula()) {
          throw new Error('L’annulation produirait une formule : annulation refusée.');
        }
      });
      journalEcrire_(null);
    } catch (e) {
      restaurees.reverse().forEach(function (change) {
        try { change.cellule.setValue(CatalogueLogic.decodeCellValue(change.courant)); } catch (rollbackError) {}
      });
      throw e;
    }

    invaliderCacheCatalogue_();
    return { ok: true, restaure: true, champ: libelleJournal_(entree), nombre: changes.length };
  } finally {
    verrou.releaseLock();
  }
}

/* ------------------------------------------------------------------ */
/* Planche à imprimer (PDF par l'impression du navigateur)             */
/* ------------------------------------------------------------------ */

function urlApplication_() {
  try {
    if (typeof ScriptApp !== 'undefined' && ScriptApp.getService && ScriptApp.getService().getUrl) {
      const liveUrl = String(ScriptApp.getService().getUrl() || '').trim();
      if (/^https:\/\/script\.google\.com\/macros\/s\/[^/]+\/exec$/i.test(liveUrl)) return liveUrl;
    }
  } catch (e) {}
  return URL_APPLICATION;
}

function api_lien_planche(ids) {
  ids = Array.from(new Set((ids || []).map(function (x) { return String(x).trim(); }).filter(Boolean)));
  if (!ids.length) throw new Error('Aucune œuvre sélectionnée.');
  if (ids.length > 60) throw new Error('Une planche contient au maximum 60 œuvres; retirez ' + (ids.length - 60) + ' sélection(s).');
  const idsConnus = {};
  charger_().oeuvres.forEach(function (o) { idsConnus[o.id] = true; });
  if (ids.some(function (id) { return !idsConnus[id]; })) throw new Error('La sélection contient une œuvre introuvable; rechargez le catalogue.');
  const base = urlApplication_();
  return { url: base + '?planche=' + encodeURIComponent(ids.join(',')), nombre: ids.length };
}

function pagePlanche_(ids) {
  const d = charger_();
  const parId = {};
  d.oeuvres.forEach(function (o) { parId[o.id] = o; });

  let cartes = '';
  ids.forEach(function (id, position) {
    const o = parId[id];
    if (!o) return;
    const infos = [o.type, o.artiste, o.pays, o.collection, o.annee,
      [o.hauteur, o.largeur].filter(Boolean).join(' × ')].filter(Boolean).join(' · ');
    const notice = CatalogueLogic.noticeOeuvre({
      type: o.type,
      artiste: o.artiste,
      hauteur: o.hauteur,
      largeur: o.largeur,
      diametre: o.diametre,
      annee: o.annee,
      collection: o.collection,
    });
    const photo = photoTaille_(o.photo, 's1200');
    let visuel = '<div class="sans"></div>';
    if (photo) {
      if (o.recadrage) {
        visuel = '<div class="cadre-recadre" data-crop="' +
          echapperAttribut_(JSON.stringify(o.recadrage)) + '">' +
          '<img src="' + echapperAttribut_(photo) + '" alt=""></div>';
      } else {
        visuel = '<img src="' + echapperAttribut_(photo) + '" alt="">';
      }
    }
    cartes += '<figure class="fiche">' +
      '<span class="numero">N° ' + String(position + 1).padStart(2, '0') + '</span>' +
      visuel +
      '<figcaption><strong>' + echapper_(o.titre || 'Sans titre') + '</strong>' +
      (infos ? '<span>' + echapper_(infos) + '</span>' : '') +
      (notice ? '<p class="notice">' + echapper_(notice) + '</p>' : '') +
      (o.vendu ? '<em>Vendue</em>' : '') +
      '</figcaption></figure>';
  });

  const jour = Utilities.formatDate(new Date(), 'Europe/Paris', 'dd/MM/yyyy');
  return '<!DOCTYPE html><html lang="fr"><head><meta charset="utf-8">' +
    '<title>Galerie Mémoires — sélection</title><style>' +
    'body{font-family:Georgia,serif;margin:28px auto;max-width:1080px;color:#23201c;background:#fbfaf8}' +
    'header{display:flex;justify-content:space-between;align-items:baseline;border-bottom:1px solid #dcd6cb;padding-bottom:10px;margin-bottom:20px}' +
    'h1{font-size:24px;margin:0}header p{margin:0;font-size:12px;color:#6b655c}' +
    '.grille{display:grid;grid-template-columns:1fr 1fr;gap:26px}' +
    '.fiche{margin:0;break-inside:avoid;border-top:1px solid #dcd6cb;padding:12px 0 16px}' +
    '.numero{font-family:Helvetica,Arial,sans-serif;font-size:11px;letter-spacing:.08em;color:#8a6a3a;display:block;margin-bottom:8px}' +
    '.fiche img{width:100%;height:330px;object-fit:contain;background:#f4f1eb;display:block}' +
    '.cadre-recadre{position:relative;overflow:hidden;height:330px;background:#f4f1eb}' +
    '.cadre-recadre img{position:absolute;left:0;top:0;max-width:none;max-height:none;transform-origin:0 0}' +
    '.sans{height:330px;background:#f4f1eb}' +
    'figcaption{font-family:Helvetica,Arial,sans-serif;font-size:12px;margin-top:9px;display:flex;flex-direction:column;gap:4px}' +
    'figcaption strong{font-family:Georgia,serif;font-size:16px;font-weight:600;line-height:1.25}' +
    'figcaption span{color:#6b655c}' +
    'figcaption .notice{font-family:Georgia,serif;font-size:12.5px;line-height:1.45;margin:6px 0 0;color:#4c463e}' +
    'figcaption em{color:#8a6a3a;font-style:normal;font-size:11px;text-transform:uppercase;letter-spacing:.05em}' +
    '.barre{position:fixed;right:18px;top:18px}' +
    '.barre button{font:inherit;font-family:Helvetica,Arial,sans-serif;font-size:13px;padding:9px 16px;border-radius:8px;border:0;background:#23201c;color:#fff;cursor:pointer}' +
    '@media print{.barre{display:none}body{margin:0}.grille{grid-template-columns:1fr 1fr}}' +
    '</style></head><body><div class="barre"><button onclick="window.print()">Imprimer / Enregistrer en PDF</button></div>' +
    '<header><h1>Galerie Mémoires — sélection</h1><p>' + ids.length + ' œuvre(s) · ' + jour + '</p></header>' +
    '<div class="grille">' + cartes + '</div>' +
    '<script>(function(){' +
    CatalogueLogic.homographie.toString() +
    CatalogueLogic.ratioRecadrage.toString() +
    CatalogueLogic.matriceRecadrage.toString() +
    'function poser(){var cs=document.querySelectorAll(".cadre-recadre");for(var i=0;i<cs.length;i++){var c=cs[i],im=c.querySelector("img");if(!im)continue;if(!im.naturalWidth){if(!im.dataset.hooked){im.dataset.hooked="1";im.addEventListener("load",poser);}continue;}var q;try{q=JSON.parse(c.getAttribute("data-crop"));}catch(e){continue;}var d=c.clientWidth||500;var r=ratioRecadrage(q,im.naturalWidth,im.naturalHeight);var hh=330;var w=Math.min(d,hh*r);var g=Math.round((d-w)/2);im.style.width=im.naturalWidth+"px";im.style.height=im.naturalHeight+"px";im.style.left=g+"px";im.style.transformOrigin="0 0";im.style.transform=matriceRecadrage(q,im.naturalWidth,im.naturalHeight,w,hh);}}' +
    'if(document.readyState==="complete")poser();else window.addEventListener("load",poser);window.addEventListener("resize",poser);window.addEventListener("beforeprint",poser);' +
    '})();</script>' +
    '</body></html>';
}

function echapper_(t) {
  return String(t === null || t === undefined ? '' : t)
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

function echapperAttribut_(t) {
  return echapper_(t).replace(/"/g, '&quot;').replace(/'/g, '&#39;');
}

function photoHttps_(t) {
  const url = String(t === null || t === undefined ? '' : t).trim();
  return /^https:\/\/[^\s"'<>\\)]+$/i.test(url) ? url : '';
}

function photoTaille_(t, taille) {
  const url = photoHttps_(t);
  if (!url) return '';
  return url
    .replace(/\/(s\d+)(?:-[a-z]+)?\//i, '/' + taille + '/')
    .replace(/=s\d+(?:-[a-z]+)?/i, '=' + taille);
}
/* ------------------------------------------------------------------ */
/* Murs et accrochage — version 48                                     */
/*                                                                     */
/* Deux onglets : Mur (un pan de mur) et Accrochage (une œuvre sur     */
/* un mur). Un même tableau peut figurer sur plusieurs murs : il a     */
/* alors une ligne d'accrochage par mur.                               */
/* ------------------------------------------------------------------ */

/** Textures photographiques libres de droits (CC0, Poly Haven),       */
/** déposées dans le Drive du titulaire et partagées en lecture.       */
const TEXTURES_MURS = {
  'blanc-mat': 'https://drive.google.com/thumbnail?id=1di7TRrM0le5LiD3sUyN4Rs_FLt2xb3pw&sz=w1600',
  'platre-ivoire': 'https://drive.google.com/thumbnail?id=1OBma7yXfJ4OZ8Ra2LisQVjBIHvptzIXx&sz=w1600',
  'ocre-terracotta': 'https://drive.google.com/thumbnail?id=1tlYYz1TXzw-uEtUDq3wPQ80P-iNXYMxP&sz=w1600',
  'bleu-nuit': 'https://drive.google.com/thumbnail?id=1g5xK6vPXiiMBR6n5NMl7XSY1ClKtpPEt&sz=w1600',
  'pierre-calcaire': 'https://drive.google.com/thumbnail?id=1di7TRrM0le5LiD3sUyN4Rs_FLt2xb3pw&sz=w1600',
  'beton-cire': 'https://drive.google.com/thumbnail?id=1g5xK6vPXiiMBR6n5NMl7XSY1ClKtpPEt&sz=w1600',
  'vert-empire': 'https://drive.google.com/thumbnail?id=1OBma7yXfJ4OZ8Ra2LisQVjBIHvptzIXx&sz=w1600',
  'bordeaux-musee': 'https://drive.google.com/thumbnail?id=1di7TRrM0le5LiD3sUyN4Rs_FLt2xb3pw&sz=w1600',
  'charbon-confluences': 'https://drive.google.com/thumbnail?id=1g5xK6vPXiiMBR6n5NMl7XSY1ClKtpPEt&sz=w1600',
  'sienne-confluences': 'https://drive.google.com/thumbnail?id=1tlYYz1TXzw-uEtUDq3wPQ80P-iNXYMxP&sz=w1600',
};

/**
 * Palette d'enduits. `hex` sert au rendu dessiné ; `teinte` est la       *
 * couleur multipliée sur la photo (blanc = photo inchangée).            *
 */
const ENDUITS_MURS = [
  { id: 'blanc-mat', nom: 'Blanc mat galerie', court: 'Blanc mat', hex: '#F4F2EB', teinte: '#ffffff', photo: true,
    description: 'Enduit contemporain lumineux à très faible brillance' },
  { id: 'platre-ivoire', nom: 'Plâtre ivoire', court: 'Plâtre ivoire', hex: '#DDD4C4', teinte: '#ffffff', photo: true,
    description: 'Plâtre minéral chaud façon atelier parisien' },
  { id: 'ocre-terracotta', nom: 'Ocre terre cuite', court: 'Ocre terre', hex: '#9B4D32', teinte: '#ffffff', photo: true,
    description: 'Pigment latérite profond mettant en valeur les couleurs chaudes' },
  { id: 'bleu-nuit', nom: 'Bleu nuit feutré', court: 'Bleu nuit', hex: '#1D2939', teinte: '#243247', photo: true,
    description: 'Velours minéral sombre idéal pour les toiles contemporaines' },
  { id: 'pierre-calcaire', nom: 'Pierre calcaire', court: 'Calcaire', hex: '#C8BFA9', teinte: '#d9cfba', photo: true,
    description: 'Appareillage pierre douce à grain minéral subtil' },
  { id: 'beton-cire', nom: 'Béton ciré', court: 'Béton ciré', hex: '#B9B4AA', teinte: '#ffffff', photo: true,
    description: 'Béton lissé à la truelle, grain fin et mat' },
  { id: 'vert-empire', nom: 'Vert Empire', court: 'Vert Empire', hex: '#263D34', teinte: '#2e483e', photo: true,
    description: 'Vert cèdre profond des salons de peinture classique.' },
  { id: 'bordeaux-musee', nom: 'Bordeaux Musée', court: 'Bordeaux Musée', hex: '#4E2227', teinte: '#5c2a30', photo: true,
    description: 'Velours cramoisi des galeries de portraits et maîtres.' },
  { id: 'charbon-confluences', nom: 'Charbon Confluences', court: 'Charbon', hex: '#232528', teinte: '#2b2e33', photo: true,
    description: 'Écrin nocturne anthracite inspiré du Musée des Confluences.' },
  { id: 'sienne-confluences', nom: 'Terre de Sienne brûlée', court: 'Sienne', hex: '#5A3120', teinte: '#693a27', photo: true,
    description: 'Terre minérale chaude pour la statuaire et les masques.' },
];

const PALETTE_SALLES_DEFAUT_ = {
  'SAL-001': 'blanc-mat',
  'SAL-002': 'vert-empire',
  'SAL-003': 'ocre-terracotta',
  'SAL-004': 'bleu-nuit',
  'SAL-005': 'beton-cire',
  'SAL-006': 'platre-ivoire',
  'SAL-007': 'pierre-calcaire',
  'SAL-008': 'ocre-terracotta',
  'SAL-009': 'platre-ivoire',
  'SAL-010': 'bordeaux-musee',
  'SAL-011': 'blanc-mat',
  'SAL-012': 'bordeaux-musee',
  'SAL-013': 'ocre-terracotta',
  'SAL-014': 'bleu-nuit',
  'SAL-015': 'pierre-calcaire',
  'SAL-016': 'vert-empire',
  'SAL-017': 'platre-ivoire',
  'SAL-018': 'bleu-nuit',
  'SAL-019': 'bordeaux-musee',
  'SAL-020': 'vert-empire',
  'SAL-021': 'ocre-terracotta',
  'SAL-022': 'pierre-calcaire',
  'SAL-023': 'platre-ivoire',
  'SAL-024': 'vert-empire',
  'SAL-025': 'pierre-calcaire',
  'SAL-026': 'sienne-confluences',
  'SAL-027': 'platre-ivoire',
  'SAL-028': 'charbon-confluences',
  'SAL-029': 'charbon-confluences',
  'SAL-030': 'pierre-calcaire',
  'SAL-031': 'bordeaux-musee',
  'SAL-032': 'beton-cire',
  'SAL-033': 'ocre-terracotta',
  'SAL-034': 'charbon-confluences',
  'SAL-035': 'pierre-calcaire',
  'SAL-036': 'sienne-confluences',
  'SAL-037': 'platre-ivoire',
  'SAL-038': 'charbon-confluences',
  'SAL-039': 'beton-cire',
  'SAL-040': 'pierre-calcaire',
  'SAL-041': 'platre-ivoire',
};

function enduitDefautPourSalle_(pieceId, salleNom) {
  const pid = String(pieceId || '').trim().toUpperCase();
  if (pid && Object.prototype.hasOwnProperty.call(PALETTE_SALLES_DEFAUT_, pid)) {
    return PALETTE_SALLES_DEFAUT_[pid];
  }
  const cle = String(pid || salleNom || '').trim();
  if (!cle) return 'blanc-mat';
  let h = 2166136261;
  for (let i = 0; i < cle.length; i++) {
    h ^= cle.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return ENDUITS_MURS[Math.abs(h) % ENDUITS_MURS.length].id;
}

const CADRES_MURS = [
  { id: 'ocre-galerie', nom: 'Ocre galerie', hex: '#B8985D' },
  { id: 'noir-galerie', nom: 'Noir galerie', hex: '#1c1917' },
  { id: 'noyer-fonce', nom: 'Noyer foncé', hex: '#3b2618' },
  { id: 'chene-clair', nom: 'Chêne clair', hex: '#b88b58' },
  { id: 'laiton-dore', nom: 'Laiton doré', hex: '#b58d46' },
  { id: 'blanc-mat', nom: 'Blanc mat', hex: '#f1f5f9' },
];

function nombreCm_(v, defaut) {
  if (v === null || v === undefined) return defaut;
  const brut = String(v).replace(',', '.').replace(/[^0-9.\-]/g, '').trim();
  if (!brut || brut === '-' || brut === '.') return defaut;
  const n = Number(brut);
  return isFinite(n) ? n : defaut;
}

function texteCourt_(v, max) {
  return String(v === null || v === undefined ? '' : v).trim().slice(0, max);
}

function texteSaisieSur_(v, max) {
  const propre = texteCourt_(v, max);
  return CatalogueLogic.assertLiteralText(propre);
}

function hexCouleur_(v, defaut) {
  const s = String(v || '').trim();
  return /^#[0-9a-fA-F]{6}$/.test(s) ? s : defaut;
}

function indice_(contrat, cles) {
  const out = {};
  Object.keys(cles).forEach(function (k) { out[k] = colonne_(contrat, cles[k]) - 1; });
  return out;
}

function lireOngletOptionnel_(nomOnglet, cles) {
  const f = feuilleOptionnelle_(nomOnglet);
  if (!f || f.getLastRow() < 5) return [];
  const c = lireContrat_(nomOnglet, true);
  const d = premiereLigne_(f, null);
  const n = Math.max(0, f.getLastRow() - d + 1);
  if (!n) return [];
  const rows = f.getRange(d, 1, n, c.derniereColonne).getDisplayValues();
  const idx = indice_(c, cles);
  return { idx: idx, rows: rows };
}

function murDepuisLigne_(r, im) {
  function lire(row, idx) { return idx >= 0 && idx < row.length ? String(row[idx]).trim() : ''; }
  const id = lire(r, im.id);
  if (!id || id.charAt(0) === '-') return null;
  if (im.actif >= 0 && lire(r, im.actif) === 'non') return null;
  return {
    id: id,
    nom: lire(r, im.nom) || 'Mur',
    salle: lire(r, im.salle) || 'Salle',
    pieceId: im.pieceId >= 0 ? lire(r, im.pieceId) : '',
    role: (im.role >= 0 ? lire(r, im.role) : '') || 'salle',
    orientation: lire(r, im.orientation) || 'north',
    largeur: nombreCm_(lire(r, im.largeur), 600),
    hauteur: nombreCm_(lire(r, im.hauteur), 280),
    cimaise: nombreCm_(lire(r, im.cimaise), 160),
    arche: nombreCm_(lire(r, im.arche), 0),
    enduit: lire(r, im.enduit) || 'blanc-mat',
    rendu: lire(r, im.rendu) === 'photo' ? 'photo' : 'dessin',
    texture: photoHttps_(lire(r, im.texture)),
    emplacements: Math.max(1, Math.min(32, Math.round(nombreCm_(lire(r, im.emplacements), 8)))),
    ordre: nombreCm_(lire(r, im.ordre), 0),
  };
}

function accrochageDepuisLigne_(r, ia) {
  function lire(row, idx) { return idx >= 0 && idx < row.length ? String(row[idx]).trim() : ''; }
  const id = lire(r, ia.id);
  if (!id || id.charAt(0) === '-') return null;
  if (ia.actif >= 0 && lire(r, ia.actif) === 'non') return null;
  const oeuvre = lire(r, ia.oeuvre);
  const mur = lire(r, ia.mur);
  if (!oeuvre || !mur) return null;
  return {
    id: id,
    mur: mur,
    oeuvre: oeuvre,
    emplacement: Math.max(1, Math.round(nombreCm_(lire(r, ia.emplacement), 1))),
    x: nombreCm_(lire(r, ia.x), 0),
    y: nombreCm_(lire(r, ia.y), 160),
    largeur: nombreCm_(lire(r, ia.largeur), 50),
    hauteur: nombreCm_(lire(r, ia.hauteur), 40),
    cadre: lire(r, ia.cadre) || 'ocre-galerie',
  };
}

function revMur_(m, accs) {
  if (!m) return '';
  const trie = (accs || []).slice().sort(function (a, b) {
    return (a.emplacement || 0) - (b.emplacement || 0) || String(a.id || '').localeCompare(String(b.id || ''));
  });
  return sha256Hex_(JSON.stringify({
    m: [m.id, m.nom, m.salle, m.pieceId, m.role, m.orientation, m.largeur, m.hauteur, m.cimaise, m.arche, m.enduit, m.rendu, m.texture, m.emplacements, m.ordre],
    a: trie.map(function (a) { return [a.id, a.oeuvre, a.emplacement, a.x, a.y, a.largeur, a.hauteur, a.cadre]; }),
  })).slice(0, 16);
}

function jonctionMurInfos_(jonctions) {
  const infos = {};
  (jonctions || []).forEach(function (j) {
    if (!j || j.actif === 'non') return;
    const larg = Math.max(Number(j.largeur) || 220, 90);
    const dec = (j.decalage !== undefined && j.decalage !== null && j.decalage !== '') ? Number(j.decalage) : -1;
    if (j.murA && (!infos[j.murA] || larg >= infos[j.murA].largeur)) {
      infos[j.murA] = { largeur: larg, decalage: isFinite(dec) ? dec : -1, isMurB: false };
    }
    if (j.murB && (!infos[j.murB] || larg >= infos[j.murB].largeur)) {
      infos[j.murB] = { largeur: larg, decalage: isFinite(dec) ? dec : -1, isMurB: true };
    }
  });
  return infos;
}

function decalageEffectifMur_(jonInfo, wMur) {
  if (!jonInfo || !(jonInfo.decalage >= 0)) return -1;
  if (!jonInfo.isMurB) return jonInfo.decalage;
  return Math.max(0, (Number(wMur) || 1000) - jonInfo.decalage - (Number(jonInfo.largeur) || 220));
}

function appliquerRepartitionSurAccs_(cibleAccs, debut, fin, wMur, hMur, cimaise) {
  if (!cibleAccs.length || !(fin - debut >= 40)) return;
  const packed = CatalogueLogic.repartirSegmentSansChevauchement(cibleAccs, debut, fin, hMur, {
    cimaise: cimaise,
    gap: 24,
    clusterGap: 15,
    minInterGap: 14,
    minClusterGap: 12,
    triptyques: true,
  });
  cibleAccs.forEach(function (a, idx) {
    const p = packed[idx];
    if (!p) return;
    a.x = Math.max(12, Math.min(wMur - 12, p.x));
    a.y = p.y;
    a.largeur = p.largeur;
    a.hauteur = p.hauteur;
  });
}

function degagerTableauxDesPortes_(murs, accrochages, jonctions) {
  if (!Array.isArray(murs) || !Array.isArray(accrochages) || !accrochages.length) return;
  const jonParMur = jonctionMurInfos_(jonctions);

  const accsParMur = {};
  accrochages.forEach(function (a) {
    if (!a || !a.mur) return;
    if (!accsParMur[a.mur]) accsParMur[a.mur] = [];
    accsParMur[a.mur].push(a);
  });

  murs.forEach(function (m) {
    if (!m || !m.id) return;
    const jInfo = jonParMur[m.id] || null;
    const archeJon = jInfo ? jInfo.largeur : 0;
    const archeMur = Number(m.arche) || 0;
    const arche = Math.max(archeMur, archeJon);
    const accs = accsParMur[m.id];
    if (!accs || !accs.length) return;

    const wMur = Number(m.largeur) || 1000;
    const hMur = Number(m.hauteur) || 320;
    const cimaise = Number(m.cimaise) || 158;
    const trie = accs.slice().sort(function (a, b) {
      return (Number(a.x) || 0) - (Number(b.x) || 0) || (Number(a.emplacement) || 0) - (Number(b.emplacement) || 0);
    });

    const aChevauchement = trie.some(function (a, i) {
      const wA = Number(a.largeur) || 60;
      const gA = (Number(a.x) || 0) - wA / 2;
      const dA = (Number(a.x) || 0) + wA / 2;
      if (gA < 10 || dA > wMur - 10) return true;
      if (i > 0) {
        const prev = trie[i - 1];
        const prevRight = (Number(prev.x) || 0) + (Number(prev.largeur) || 60) / 2;
        if (prevRight + 10 > gA) return true;
      }
      return false;
    });

    if (arche <= 40) {
      if (aChevauchement) {
        appliquerRepartitionSurAccs_(trie, 35, Math.max(85, wMur - 35), wMur, hMur, cimaise);
      }
      return;
    }

    const decEff = decalageEffectifMur_(jInfo, wMur);
    const zone = CatalogueLogic.calculerZonePorte(wMur, arche, decEff, 28);
    if (!zone) return;

    const empietePorte = trie.some(function (a) {
      const ax = Number(a.x) || 0;
      const halfW = (Number(a.largeur) || 60) / 2;
      return (ax + halfW) > zone.porteMin && (ax - halfW) < zone.porteMax;
    });
    if (!empietePorte && !aChevauchement) return;

    const midDoor = (zone.debut + zone.fin) / 2;
    const gDeb = 35;
    const gFin = Math.max(gDeb + 30, Math.round(zone.debut - 28));
    const dDeb = Math.min(wMur - 65, Math.round(zone.fin + 28));
    const dFin = Math.max(dDeb + 30, wMur - 35);
    const canG = (zone.debut - 28) - gDeb >= 45;
    const canD = dFin - (zone.fin + 28) >= 45;

    let aileGauche = [];
    let aileDroite = [];
    if (canG && canD) {
      trie.forEach(function (a) {
        if ((Number(a.x) || 0) <= midDoor) aileGauche.push(a);
        else aileDroite.push(a);
      });
      if (!aileGauche.length && aileDroite.length > 1) aileGauche.push(aileDroite.shift());
      if (!aileDroite.length && aileGauche.length > 1) aileDroite.unshift(aileGauche.pop());

      // Équilibrage doux si une aile déborde en largeur totale tandis que l'autre a de la marge
      function sumReq(arr) {
        return arr.reduce(function (s, a) { return s + (Number(a.largeur) || 60); }, 0) + Math.max(0, arr.length - 1) * 16;
      }
      const spanG = gFin - gDeb;
      const spanD = dFin - dDeb;
      while (aileGauche.length > 1 && sumReq(aileGauche) > spanG && (spanD - sumReq(aileDroite)) >= ((Number(aileGauche[aileGauche.length - 1].largeur) || 60) + 16)) {
        aileDroite.unshift(aileGauche.pop());
      }
      while (aileDroite.length > 1 && sumReq(aileDroite) > spanD && (spanG - sumReq(aileGauche)) >= ((Number(aileDroite[0].largeur) || 60) + 16)) {
        aileGauche.push(aileDroite.shift());
      }
      appliquerRepartitionSurAccs_(aileGauche, gDeb, gFin, wMur, hMur, cimaise);
      appliquerRepartitionSurAccs_(aileDroite, dDeb, dFin, wMur, hMur, cimaise);
    } else if (canG) {
      appliquerRepartitionSurAccs_(trie, gDeb, gFin, wMur, hMur, cimaise);
    } else {
      appliquerRepartitionSurAccs_(trie, dDeb, dFin, wMur, hMur, cimaise);
    }
  });
}

function garnirSallesExtension_(res, specParId) {
  if (!res || !Array.isArray(res.accrochages) || !res.accrochages.length) return;
  const SOURCES_SALLE = {
    'SAL-018': ['SAL-015', 'SAL-014'],
    'SAL-019': ['SAL-003', 'SAL-004'],
    'SAL-020': ['SAL-005', 'SAL-006', 'SAL-007'],
    'SAL-021': ['SAL-016', 'SAL-017'],
    'SAL-022': ['SAL-013', 'SAL-014'],
    'SAL-023': ['SAL-008', 'SAL-009', 'SAL-010'],
    'SAL-024': ['SAL-012', 'SAL-011'],
  };

  const murParId = {};
  const mursParPiece = {};
  res.murs.forEach(function (m) {
    if (!m || !m.id) return;
    murParId[m.id] = m;
    if (m.pieceId) {
      if (!mursParPiece[m.pieceId]) mursParPiece[m.pieceId] = [];
      mursParPiece[m.pieceId].push(m);
    }
  });
  const pieceParNom = {};
  res.pieces.forEach(function (p) { if (p && p.nom) pieceParNom[p.nom] = p.id; });

  const tousSources = [];
  const vusGlobal = {};
  const accsParPieceSource = {};
  const accsExistParPiece = {};
  res.accrochages.forEach(function (a) {
    if (!a || !a.mur) return;
    const m = murParId[a.mur];
    const pid = m ? (m.pieceId || pieceParNom[m.salle] || '') : '';
    if (pid) accsExistParPiece[pid] = (accsExistParPiece[pid] || 0) + 1;
    if (!a.oeuvre || a.synthetique) return;
    if (!vusGlobal[a.oeuvre]) {
      vusGlobal[a.oeuvre] = true;
      tousSources.push(a);
    }
    if (pid) {
      if (!accsParPieceSource[pid]) accsParPieceSource[pid] = [];
      accsParPieceSource[pid].push(a);
    }
  });
  if (!tousSources.length) return;

  const jonParMur = jonctionMurInfos_(res.jonctions);
  const dejaExtension = {};
  res.pieces.forEach(function (p) {
    if (!p || !p.synthetique || !SOURCES_SALLE[p.id]) return;
    if ((accsExistParPiece[p.id] || 0) > 0) return;

    const pool = [];
    const vusPool = {};
    SOURCES_SALLE[p.id].forEach(function (srcPid) {
      (accsParPieceSource[srcPid] || []).forEach(function (a) {
        if (!vusPool[a.oeuvre]) {
          vusPool[a.oeuvre] = true;
          pool.push(a);
        }
      });
    });
    tousSources.forEach(function (a) {
      if (!vusPool[a.oeuvre]) {
        vusPool[a.oeuvre] = true;
        pool.push(a);
      }
    });
    const sp = specParId[p.id] || {};
    function piocherDistincts(nb) {
      const sel = [];
      for (let i = 0; i < pool.length && sel.length < nb; i++) {
        if (!dejaExtension[pool[i].oeuvre]) {
          dejaExtension[pool[i].oeuvre] = true;
          sel.push(pool[i]);
        }
      }
      for (let i = 0; i < pool.length && sel.length < nb; i++) {
        if (!sel.some(function (x) { return x.oeuvre === pool[i].oeuvre; })) sel.push(pool[i]);
      }
      while (sel.length < nb && pool.length) sel.push(pool[sel.length % pool.length]);
      return sel;
    }

    (mursParPiece[p.id] || []).forEach(function (m) {
      const wMur = Number(m.largeur) || 1000;
      const hMur = Number(m.hauteur) || 320;
      const yCimaise = m.cimaise || 158;
      const jInfo = jonParMur[m.id] || null;
      const arche = Math.max(Number(m.arche) || 0, jInfo ? jInfo.largeur : 0);
      const decEff = decalageEffectifMur_(jInfo, wMur);
      const zones = CatalogueLogic.segmentsDisponiblesMur(wMur, arche, decEff);
      let empMur = 0;
      zones.forEach(function (z) {
        const nbZone = zones.length > 1 ? 2 : Math.min(4, Math.max(2, Math.floor((z.fin - z.debut) / 210)));
        const bruts = piocherDistincts(nbZone).map(function (src) {
          return {
            oeuvre: src.oeuvre,
            largeur: src.largeur || 75,
            hauteur: src.hauteur || 65,
            cadre: sp.cadre || src.cadre || 'ocre-galerie',
          };
        });
        const reparti = CatalogueLogic.repartirSegmentSansChevauchement(bruts, z.debut, z.fin, hMur, {
          cimaise: yCimaise,
          gap: 28,
          clusterGap: 15,
          triptyques: true,
        });
        reparti.forEach(function (it) {
          empMur++;
          res.accrochages.push({
            id: 'ACC-SYN-' + m.id + '-' + empMur,
            mur: m.id,
            oeuvre: it.oeuvre,
            emplacement: empMur,
            x: it.x,
            y: it.y,
            largeur: it.largeur,
            hauteur: it.hauteur,
            cadre: it.cadre,
            synthetique: true,
          });
        });
      });
    });
  });
}

function completerExtension24Salles_(res, jonctionsDesactivees) {
  if (!res || !Array.isArray(res.pieces) || !Array.isArray(res.murs) || !Array.isArray(res.jonctions)) return res;
  res.pieces.forEach(function (p) {
    if (p && !p.enduitScenographique) p.enduitScenographique = enduitDefautPourSalle_(p.id, p.nom);
  });
  res.murs.forEach(function (m) {
    if (m && !m.enduitScenographique) m.enduitScenographique = enduitDefautPourSalle_(m.pieceId, m.salle);
  });
  if (typeof planArchitectureMemoires_ !== 'function') {
    degagerTableauxDesPortes_(res.murs, res.accrochages, res.jonctions);
    return res;
  }
  const aSal1 = res.pieces.some(function (p) { return p && p.id === 'SAL-001'; });
  const aSynth = res.pieces.some(function (p) { return p && p.synthetique; });
  if (!aSal1 || aSynth) {
    degagerTableauxDesPortes_(res.murs, res.accrochages, res.jonctions);
    return res;
  }

  const arch = planArchitectureMemoires_();
  const specParId = {};
  (arch.pieces || []).forEach(function (sp) { specParId[sp.id] = sp; });

  // Harmoniser solHex / plintheHex sur les salles existantes restées au défaut générique
  res.pieces.forEach(function (p) {
    const sp = specParId[p.id];
    if (!sp) return;
    if (!p.solHex || p.solHex === '#D6C99E') p.solHex = sp.sol || '#D6C99E';
    if (!p.plintheHex || p.plintheHex === '#9E7D42') p.plintheHex = sp.plinthe || '#9E7D42';
    p.enduitScenographique = sp.enduit || enduitDefautPourSalle_(p.id, p.nom);
  });
  res.murs.forEach(function (m) {
    const sp = m.pieceId ? specParId[m.pieceId] : null;
    m.enduitScenographique = (sp && sp.enduit) || enduitDefautPourSalle_(m.pieceId, m.salle);
  });

  const murParPieceOrient = {};
  const murIdExist = {};
  let maxMurNum = 68;
  res.murs.forEach(function (m) {
    if (m && m.id) murIdExist[m.id] = true;
    if (m && m.pieceId && m.orientation) murParPieceOrient[m.pieceId + ':' + m.orientation] = m;
    const match = /^MUR-(\d+)$/.exec(String((m && m.id) || ''));
    if (match) maxMurNum = Math.max(maxMurNum, Number(match[1]));
  });

  const archeParKey = {};
  (arch.liens || []).forEach(function (l) {
    archeParKey[l.a + ':' + l.oa] = l.larg;
    archeParKey[l.b + ':' + l.ob] = l.larg;
  });

  const orientLabels = { north: 'Mur Nord', east: 'Mur Est', south: 'Mur Sud', west: 'Mur Ouest' };
  (arch.pieces || []).forEach(function (sp) {
    let pieceObj = res.pieces.find(function (p) { return p && p.id === sp.id; });
    if (!pieceObj) {
      pieceObj = {
        id: sp.id,
        nom: sp.nom,
        categorie: sp.categorie || '',
        largeur: sp.w || 1200,
        profondeur: sp.d || 1000,
        hauteur: sp.h || 320,
        posX: sp.posX || 0,
        posZ: sp.posZ || 0,
        solHex: sp.sol || '#D6C99E',
        plintheHex: sp.plinthe || '#9E7D42',
        verriere: sp.verriere === 'oui',
        entree: sp.entree === 'oui',
        ordre: sp.ordre || (res.pieces.length + 1),
        description: sp.desc || '',
        ethnies: sp.ethnies || '',
        enduitScenographique: sp.enduit || enduitDefautPourSalle_(sp.id, sp.nom),
        synthetique: true,
      };
      res.pieces.push(pieceObj);
    } else if (sp.ethnies && !pieceObj.ethnies) {
      pieceObj.ethnies = sp.ethnies;
    }
    ['north', 'east', 'south', 'west'].forEach(function (orient, oi) {
      const key = sp.id + ':' + orient;
      if (murParPieceOrient[key]) return;
      let murId = '';
      do {
        maxMurNum++;
        murId = 'MUR-' + String(maxMurNum).padStart(3, '0');
      } while (murIdExist[murId]);
      murIdExist[murId] = true;
      const wMur = (orient === 'north' || orient === 'south') ? (sp.w || 1200) : (sp.d || 1000);
      const arche = archeParKey[key] || 0;
      const mObj = {
        id: murId,
        nom: orientLabels[orient],
        salle: pieceObj.nom || sp.nom,
        pieceId: sp.id,
        role: arche ? 'jonction' : 'salle',
        orientation: orient,
        largeur: wMur,
        hauteur: sp.h || 320,
        cimaise: 158,
        arche: arche,
        enduit: sp.enduit || 'blanc-mat',
        rendu: 'dessin',
        texture: '',
        emplacements: 18,
        ordre: ((sp.ordre || 20) * 10) + oi + 1,
        note: sp.categorie || '',
        enduitScenographique: sp.enduit || enduitDefautPourSalle_(sp.id, sp.nom),
        synthetique: true,
      };
      mObj.rev = revMur_(mObj, []);
      res.murs.push(mObj);
      murParPieceOrient[key] = mObj;
    });
  });

  const jExist = Object.assign({}, jonctionsDesactivees || {});
  const murDejaRelie = {};
  res.jonctions.forEach(function (j) {
    jExist[j.id] = true;
    if (j.murA) murDejaRelie[j.murA] = true;
    if (j.murB) murDejaRelie[j.murB] = true;
  });
  (arch.liens || []).forEach(function (l) {
    if (jExist[l.id]) return;
    const mA = murParPieceOrient[l.a + ':' + l.oa];
    const mB = murParPieceOrient[l.b + ':' + l.ob];
    if (!mA || !mB || murDejaRelie[mA.id] || murDejaRelie[mB.id]) return;
    mA.arche = Math.max(mA.arche || 0, l.larg || 220);
    mB.arche = Math.max(mB.arche || 0, l.larg || 220);
    mA.role = 'jonction';
    mB.role = 'jonction';
    murDejaRelie[mA.id] = true;
    murDejaRelie[mB.id] = true;
    res.jonctions.push({
      id: l.id,
      murA: mA.id,
      murB: mB.id,
      type: l.type || 'arche',
      decalage: -1,
      largeur: l.larg || 220,
      hauteur: l.haut || 240,
      libelle: l.label || '',
      synthetique: true,
    });
  });

  garnirSallesExtension_(res, specParId);
  degagerTableauxDesPortes_(res.murs, res.accrochages, res.jonctions);

  const accsParMur = {};
  (res.accrochages || []).forEach(function (a) {
    if (!a || !a.mur) return;
    if (!accsParMur[a.mur]) accsParMur[a.mur] = [];
    accsParMur[a.mur].push(a);
  });
  res.murs.forEach(function (m) {
    if (m && (m.synthetique || !m.rev)) {
      m.rev = revMur_(m, accsParMur[m.id] || []);
    }
  });
  res.pieces.sort(function (a, b) {
    return (Number(a && a.ordre) || 0) - (Number(b && b.ordre) || 0) || String((a && a.id) || '').localeCompare(String((b && b.id) || ''));
  });
  res.murs.sort(function (a, b) {
    return (Number(a && a.ordre) || 0) - (Number(b && b.ordre) || 0) || String((a && a.id) || '').localeCompare(String((b && b.id) || ''));
  });

  return res;
}

function lireMurs_(sansCache) {
  const gen = catalogueGen_();
  const cleCache = 'gm_murs_v3_' + gen;
  if (!sansCache) {
    const cached = cacheLireChunks_(cleCache);
    if (cached && Array.isArray(cached.murs) && Array.isArray(cached.accrochages)) {
      return completerExtension24Salles_(cached);
    }
  }
  const cm = lireContrat_(ONGLETS.mur, true);
  const ca = lireContrat_(ONGLETS.accrochage, true);
  const fm = feuille_(ONGLETS.mur);
  const fa = feuille_(ONGLETS.accrochage);
  const dm = premiereLigne_(fm, null);
  const da = premiereLigne_(fa, null);
  const nm = Math.max(0, fm.getLastRow() - dm + 1);
  const na = Math.max(0, fa.getLastRow() - da + 1);
  const vm = nm ? fm.getRange(dm, 1, nm, cm.derniereColonne).getDisplayValues() : [];
  const va = na ? fa.getRange(da, 1, na, ca.derniereColonne).getDisplayValues() : [];
  const im = indice_(cm, CLES.mur);
  const ia = indice_(ca, CLES.accrochage);

  function lire(r, i) { return i >= 0 && i < r.length ? String(r[i]).trim() : ''; }

  const murs = [];
  vm.forEach(function (r) {
    const m = murDepuisLigne_(r, im);
    if (m) murs.push(m);
  });
  murs.sort(function (a, b) { return a.ordre - b.ordre || a.id.localeCompare(b.id); });

  const accrochages = [];
  const accsParMur = {};
  va.forEach(function (r) {
    const a = accrochageDepuisLigne_(r, ia);
    if (!a) return;
    accrochages.push(a);
    if (!accsParMur[a.mur]) accsParMur[a.mur] = [];
    accsParMur[a.mur].push(a);
  });
  murs.forEach(function (m) {
    m.rev = revMur_(m, accsParMur[m.id] || []);
    m.enduitScenographique = enduitDefautPourSalle_(m.pieceId, m.salle);
  });

  const pieces = [];
  const brutPieces = lireOngletOptionnel_(ONGLETS.piece, CLES.piece);
  if (brutPieces && brutPieces.rows) {
    const ip = brutPieces.idx;
    brutPieces.rows.forEach(function (r) {
      const id = lire(r, ip.id);
      if (!id || id.charAt(0) === '-') return;
      if (ip.actif >= 0 && lire(r, ip.actif) === 'non') return;
      const nomPiece = lire(r, ip.nom) || id;
      pieces.push({
        id: id,
        nom: nomPiece,
        categorie: lire(r, ip.categorie) || '',
        largeur: Math.max(300, nombreCm_(lire(r, ip.largeur), 1000)),
        profondeur: Math.max(300, nombreCm_(lire(r, ip.profondeur), 1000)),
        hauteur: Math.max(220, nombreCm_(lire(r, ip.hauteur), 280)),
        posX: nombreCm_(lire(r, ip.posX), 0),
        posZ: nombreCm_(lire(r, ip.posZ), 0),
        solHex: hexCouleur_(lire(r, ip.solHex), '#D6C99E'),
        plintheHex: hexCouleur_(lire(r, ip.plintheHex), '#9E7D42'),
        verriere: lire(r, ip.verriere) === 'oui',
        entree: lire(r, ip.entree) === 'oui',
        ordre: nombreCm_(lire(r, ip.ordre), 0),
        description: lire(r, ip.description),
        ethnies: ip.ethnies >= 0 ? lire(r, ip.ethnies) : '',
        enduitScenographique: enduitDefautPourSalle_(id, nomPiece),
      });
    });
    pieces.sort(function (a, b) { return a.ordre - b.ordre || a.id.localeCompare(b.id); });
  }

  const jonctions = [];
  const jonctionsDesactivees = {};
  const brutJonctions = lireOngletOptionnel_(ONGLETS.jonction, CLES.jonction);
  if (brutJonctions && brutJonctions.rows) {
    const ij = brutJonctions.idx;
    brutJonctions.rows.forEach(function (r) {
      const id = lire(r, ij.id);
      if (!id || id.charAt(0) === '-') return;
      if (ij.actif >= 0 && lire(r, ij.actif) === 'non') {
        jonctionsDesactivees[id] = true;
        return;
      }
      const murA = lire(r, ij.murA);
      if (!murA) return;
      jonctions.push({
        id: id,
        murA: murA,
        murB: lire(r, ij.murB),
        type: lire(r, ij.type) || 'arche',
        decalage: lire(r, ij.decalage) === '' ? -1 : nombreCm_(lire(r, ij.decalage), -1),
        largeur: Math.max(90, nombreCm_(lire(r, ij.largeur), 220)),
        hauteur: Math.max(190, nombreCm_(lire(r, ij.hauteur), 235)),
        libelle: lire(r, ij.libelle),
      });
    });
  }

  const volumes = [];
  const brutVolumes = lireOngletOptionnel_(ONGLETS.volume, CLES.volume);
  if (brutVolumes && brutVolumes.rows) {
    const iv = brutVolumes.idx;
    brutVolumes.rows.forEach(function (r) {
      const id = lire(r, iv.id);
      if (!id || id.charAt(0) === '-') return;
      if (iv.actif >= 0 && lire(r, iv.actif) === 'non') return;
      const oeuvreId = lire(r, iv.oeuvreId);
      const pieceId = lire(r, iv.pieceId);
      if (!oeuvreId || !pieceId) return;
      volumes.push({
        id: id,
        oeuvreId: oeuvreId,
        pieceId: pieceId,
        mode: lire(r, iv.mode) || 'ilot',
        murOrient: lire(r, iv.murOrient) || '',
        posX: nombreCm_(lire(r, iv.posX), 0),
        posZ: nombreCm_(lire(r, iv.posZ), 0),
        uCm: nombreCm_(lire(r, iv.uCm), 0),
        hauteurCm: nombreCm_(lire(r, iv.hauteurCm), 65),
        urlPng: lire(r, iv.urlPng) || '',
      });
    });
  }

  degagerTableauxDesPortes_(murs, accrochages, jonctions);
  const res = completerExtension24Salles_({ murs: murs, accrochages: accrochages, pieces: pieces, jonctions: jonctions, volumes: volumes }, jonctionsDesactivees);
  completerVolumesDepuisCatalogue_(res);
  cacheEcrireChunks_(cleCache, res, 180);
  return res;
}

/** Route automatiquement toutes les œuvres en volume (avec photo) vers les salles dédiées (SAL-025..041) selon Pièce.ethnies. */
function completerVolumesDepuisCatalogue_(res) {
  if (!res || !Array.isArray(res.pieces)) return;
  if (!Array.isArray(res.volumes)) res.volumes = [];
  let oeuvres = [];
  try {
    const cat = typeof charger_ === 'function' ? charger_() : null;
    if (cat && Array.isArray(cat.oeuvres)) oeuvres = cat.oeuvres;
  } catch (e) {
    return;
  }
  if (!oeuvres.length) return;

  const CDN_BASE = 'https://galerie-memoires-volumes.pages.dev/';
  const dejaPlace = {};
  res.volumes.forEach(function (v) { if (v && v.oeuvreId) dejaPlace[String(v.oeuvreId)] = true; });

  const sallesVol = res.pieces.filter(function (p) {
    return p && (p.ethnies || p.categorie === 'Art Africain' || p.categorie === 'Sculptures Contemporaines');
  });
  if (!sallesVol.length) return;

  function normEth_(s) {
    return String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();
  }

  let fallbackSalle = sallesVol.find(function (p) { return String(p.ethnies || '').indexOf('*') >= 0; }) || sallesVol[sallesVol.length - 1];
  const regles = [];
  sallesVol.forEach(function (p) {
    String(p.ethnies || '').split(',').forEach(function (tok) {
      const n = normEth_(tok);
      if (n && n !== '*') regles.push({ cle: n, pieceId: p.id });
    });
  });
  regles.sort(function (a, b) { return b.cle.length - a.cle.length; });

  function choisirSalle_(o) {
    const art = normEth_(o.artiste || o.artisteNom || '');
    const tit = normEth_(o.titre || '');
    for (let i = 0; i < regles.length; i++) {
      if (art && (art === regles[i].cle || art.indexOf(regles[i].cle) >= 0)) return regles[i].pieceId;
    }
    for (let i = 0; i < regles.length; i++) {
      if (tit && tit.indexOf(regles[i].cle) >= 0) return regles[i].pieceId;
    }
    return fallbackSalle.id;
  }

  const parSalle = {};
  oeuvres.forEach(function (o) {
    if (!o || !o.id || !o.photo) return;
    if (o.support !== 'volume' && o.famille !== 'Objets 3D') return;
    const oid = String(o.id);
    if (dejaPlace[oid]) return;
    const pid = choisirSalle_(o);
    if (!parSalle[pid]) parSalle[pid] = { statues: [], masques: [] };
    const typ = normEth_(o.type || o.typeNom || '');
    const estMasque = typ.indexOf('masque') >= 0 || normEth_(o.titre || '').indexOf('masque') >= 0;
    if (estMasque) parSalle[pid].masques.push(o);
    else parSalle[pid].statues.push(o);
  });

  const mursParPiece = {};
  (res.murs || []).forEach(function (m) {
    if (!m || !m.pieceId) return;
    if (!mursParPiece[m.pieceId]) mursParPiece[m.pieceId] = [];
    mursParPiece[m.pieceId].push(m);
  });
  const jonParMur = jonctionMurInfos_(res.jonctions || []);

  // Slots d'îlots-podiums à gradins (style Met Museum : 2 grands îlots symétriques de 5 pièces) + vitrines latérales (10 vitrines)
  const SLOTS_STATUES = [
    // Îlot Ouest (5 pièces sur podium à gradins centré à x=-310, z=0)
    { mode: 'ilot', posX: -310, posZ: 0, gradin: 2 },
    { mode: 'ilot', posX: -375, posZ: -75, gradin: 1 },
    { mode: 'ilot', posX: -245, posZ: -75, gradin: 1 },
    { mode: 'ilot', posX: -375, posZ: 75, gradin: 1 },
    { mode: 'ilot', posX: -245, posZ: 75, gradin: 1 },
    // Îlot Est (5 pièces sur podium à gradins centré à x=+310, z=0)
    { mode: 'ilot', posX: 310, posZ: 0, gradin: 2 },
    { mode: 'ilot', posX: 245, posZ: -75, gradin: 1 },
    { mode: 'ilot', posX: 375, posZ: -75, gradin: 1 },
    { mode: 'ilot', posX: 245, posZ: 75, gradin: 1 },
    { mode: 'ilot', posX: 375, posZ: 75, gradin: 1 },
    // Vitrines en verre fin (périphérie respectant les allées et les portes)
    { mode: 'vitrine', posX: -430, posZ: -310, gradin: 1 },
    { mode: 'vitrine', posX: -220, posZ: -310, gradin: 1 },
    { mode: 'vitrine', posX: 220, posZ: -310, gradin: 1 },
    { mode: 'vitrine', posX: 430, posZ: -310, gradin: 1 },
    { mode: 'vitrine', posX: -430, posZ: 310, gradin: 1 },
    { mode: 'vitrine', posX: -220, posZ: 310, gradin: 1 },
    { mode: 'vitrine', posX: 220, posZ: 310, gradin: 1 },
    { mode: 'vitrine', posX: 430, posZ: 310, gradin: 1 },
    { mode: 'vitrine', posX: -460, posZ: -170, gradin: 1 },
    { mode: 'vitrine', posX: -460, posZ: 170, gradin: 1 },
    { mode: 'vitrine', posX: 460, posZ: -170, gradin: 1 },
    { mode: 'vitrine', posX: 460, posZ: 170, gradin: 1 },
    { mode: 'vitrine', posX: -120, posZ: -260, gradin: 1 },
    { mode: 'vitrine', posX: 120, posZ: -260, gradin: 1 },
    { mode: 'vitrine', posX: -120, posZ: 260, gradin: 1 },
    { mode: 'vitrine', posX: 120, posZ: 260, gradin: 1 },
  ];

  Object.keys(parSalle).forEach(function (pid) {
    const grp = parSalle[pid];
    // 1. Placement des statues & tabourets (îlots-podiums + vitrines)
    grp.statues.forEach(function (o, idx) {
      const sl = SLOTS_STATUES[idx % SLOTS_STATUES.length];
      const anneau = Math.floor(idx / SLOTS_STATUES.length);
      const decX = anneau > 0 ? ((idx % 2 === 0 ? 1 : -1) * 42 * anneau) : 0;
      const decZ = anneau > 0 ? ((idx % 3 === 0 ? 1 : -1) * 42 * anneau) : 0;
      const typ = normEth_(o.type || o.typeNom || '');
      const estTab = typ.indexOf('tabour') >= 0 || typ.indexOf('tambour') >= 0;
      const hBrute = Number(o.hauteur) || (estTab ? 45 : 70);
      const hCm = Math.max(32, Math.min(135, Math.round(hBrute)));
      res.volumes.push({
        id: 'VOL-' + pid + '-S' + (idx + 1),
        oeuvreId: String(o.id),
        pieceId: pid,
        mode: sl.mode,
        gradin: sl.gradin || 1,
        type: estTab ? 'tabouret' : 'statue',
        titre: o.titre || 'Sculpture',
        artiste: o.artiste || o.artisteNom || '',
        posX: sl.posX + decX,
        posZ: sl.posZ + decZ,
        hauteurCm: hCm,
        urlPng: CDN_BASE + String(o.id) + '.png',
        synthetique: true,
      });
    });

    // 2. Placement des masques sur segments libres des murs + 2 faces de la cloison autoportante centrale
    const slotsMasques = [
      { mode: 'cloison', murOrient: 'south', uCm: -110 },
      { mode: 'cloison', murOrient: 'south', uCm: 0 },
      { mode: 'cloison', murOrient: 'south', uCm: 110 },
      { mode: 'cloison', murOrient: 'north', uCm: -110 },
      { mode: 'cloison', murOrient: 'north', uCm: 0 },
      { mode: 'cloison', murOrient: 'north', uCm: 110 },
    ];
    (mursParPiece[pid] || []).forEach(function (m) {
      const wMur = Number(m.largeur) || 1000;
      const jInfo = jonParMur[m.id] || null;
      const arche = Math.max(Number(m.arche) || 0, jInfo ? jInfo.largeur : 0);
      const decEff = decalageEffectifMur_(jInfo, wMur);
      const zones = CatalogueLogic.segmentsDisponiblesMur(wMur, arche, decEff);
      zones.forEach(function (z) {
        const span = z.fin - z.debut;
        const nb = Math.max(1, Math.min(4, Math.floor(span / 105)));
        for (let k = 0; k < nb; k++) {
          const u = Math.round(z.debut + ((k + 0.5) * span) / nb);
          slotsMasques.push({ mode: 'console', murOrient: m.orientation, uCm: u });
        }
      });
    });
    grp.masques.forEach(function (o, idx) {
      const sl = slotsMasques[idx % slotsMasques.length];
      const hBrute = Number(o.hauteur) || 44;
      const hCm = Math.max(28, Math.min(76, Math.round(hBrute)));
      res.volumes.push({
        id: 'VOL-' + pid + '-M' + (idx + 1),
        oeuvreId: String(o.id),
        pieceId: pid,
        mode: sl.mode,
        type: 'masque',
        titre: o.titre || 'Masque',
        artiste: o.artiste || o.artisteNom || '',
        murOrient: sl.murOrient,
        uCm: sl.uCm,
        hauteurCm: hCm,
        urlPng: CDN_BASE + String(o.id) + '.png',
        synthetique: true,
      });
    });
  });
}

function api_murs() {
  const d = lireMurs_();
  return {
    murs: d.murs,
    accrochages: d.accrochages,
    pieces: d.pieces || [],
    jonctions: d.jonctions || [],
    volumes: d.volumes || [],
    enduits: ENDUITS_MURS,
    cadres: CADRES_MURS,
    textures: TEXTURES_MURS,
  };
}

/** Écrit uniquement les colonnes demandées, sans jamais écraser les formules (-Fx-). */
function ecrireLigneCles_(feuille, ligne, contrat, valeurs) {
  Object.keys(valeurs).forEach(function (cle) {
    const c = colonne_(contrat, cle);
    if (!c) return;
    const marqueur = String(contrat.marqueurs[c - 1] || '').trim();
    if (marqueur === '-Fx-') {
      throw new Error('Écriture refusée : la colonne ' + lettre_(c) + ' de « ' + contrat.nom +
        ' » est une formule (-Fx-).');
    }
    const cellule = feuille.getRange(ligne, c);
    if (cellule.getFormula && cellule.getFormula()) {
      throw new Error('Écriture refusée : la cellule ' + lettre_(c) + ligne + ' contient une formule.');
    }
    const valeur = valeurs[cle];
    if (typeof valeur === 'string') CatalogueLogic.assertLiteralText(valeur);
    const precedent = cellule.getValue ? cellule.getValue() : '';
    cellule.setValue(valeur);
    if (cellule.getFormula && cellule.getFormula()) {
      try { cellule.setValue(precedent); } catch (eRollback) {}
      throw new Error('Écriture refusée : la saisie dans ' + lettre_(c) + ligne + ' est interprétée comme une formule.');
    }
  });
}

function ligneParId_(feuille, contrat, cleId, id) {
  const col = colonne_(contrat, cleId);
  const debut = premiereLigne_(feuille, null);
  const n = feuille.getLastRow() - debut + 1;
  if (n < 1) return 0;
  const valeurs = feuille.getRange(debut, col, n, 1).getDisplayValues();
  for (let i = 0; i < valeurs.length; i++) {
    if (String(valeurs[i][0]).trim() === id) return debut + i;
  }
  return 0;
}

function prochainIdPrefixe_(feuille, contrat, cleId, prefixe) {
  const col = colonne_(contrat, cleId);
  const debut = premiereLigne_(feuille, null);
  const n = Math.max(0, feuille.getLastRow() - debut + 1);
  let max = 0;
  const re = new RegExp('^' + prefixe + '-(\\d+)$');
  if (n) {
    feuille.getRange(debut, col, n, 1).getDisplayValues().forEach(function (r) {
      const m = re.exec(String(r[0]).trim());
      if (m) max = Math.max(max, parseInt(m[1], 10));
    });
  }
  return prefixe + '-' + String(max + 1).padStart(3, '0');
}

function prochainIdMur_(feuille, contrat) {
  return prochainIdPrefixe_(feuille, contrat, CLES.mur.id, 'MUR');
}

function idsOeuvresConnus_() {
  const c = lireContrat_(ONGLETS.oeuvre, true);
  const f = feuille_(ONGLETS.oeuvre);
  const col = colonne_(c, CLES.oeuvre.id);
  const debut = premiereLigne_(f, null);
  const n = Math.max(0, f.getLastRow() - debut + 1);
  const map = {};
  if (n && col) {
    f.getRange(debut, col, n, 1).getDisplayValues().forEach(function (r) {
      const id = String(r[0]).trim();
      if (id) map[id] = true;
    });
  }
  return map;
}

function api_enregistrer_mur(mur, placements, sessionId) {
  if (!sessionId) throw new Error('Session d’édition absente : rechargez la page.');
  verifierEdition_(sessionId);
  mur = mur || {};

  const lock = LockService.getScriptLock();
  if (!lock.tryLock(20000)) throw new Error('Le classeur est occupé ; réessayez dans un instant.');
  try {
    const cm = lireContrat_(ONGLETS.mur, true);
    const ca = lireContrat_(ONGLETS.accrochage, true);
    const fm = feuille_(ONGLETS.mur);
    const fa = feuille_(ONGLETS.accrochage);
    const oeuvresConnues = idsOeuvresConnus_();
    const enduits = {};
    ENDUITS_MURS.forEach(function (e) { enduits[e.id] = true; });
    const cadres = {};
    CADRES_MURS.forEach(function (c) { cadres[c.id] = true; });

    const propre = {
      id: texteSaisieSur_(mur.id, 20),
      nom: texteSaisieSur_(mur.nom, 80) || 'Mur sans nom',
      salle: texteSaisieSur_(mur.salle, 80) || 'Salle',
      pieceId: texteSaisieSur_(mur.pieceId, 20),
      role: texteSaisieSur_(mur.role, 20),
      orientation: ['north', 'east', 'south', 'west'].indexOf(mur.orientation) >= 0 ? mur.orientation : 'north',
      largeur: Math.min(3000, Math.max(200, Math.round(nombreCm_(mur.largeur, 600)))),
      hauteur: Math.min(600, Math.max(200, Math.round(nombreCm_(mur.hauteur, 280)))),
      cimaise: Math.min(260, Math.max(80, Math.round(nombreCm_(mur.cimaise, 160)))),
      arche: Math.min(2000, Math.max(0, Math.round(nombreCm_(mur.arche, 0)))),
      enduit: enduits[mur.enduit] ? mur.enduit : 'blanc-mat',
      rendu: mur.rendu === 'photo' ? 'photo' : 'dessin',
      texture: photoHttps_(mur.texture),
      emplacements: Math.min(32, Math.max(1, Math.round(nombreCm_(mur.emplacements, 12)))),
      ordre: Math.max(0, Math.round(nombreCm_(mur.ordre, 0))),
    };
    if (propre.arche > propre.largeur - 120) propre.arche = 0;
    if (propre.cimaise > propre.hauteur - 40) propre.cimaise = Math.max(80, propre.hauteur - 80);

    // 1. Valider toutes les œuvres du lot AVANT toute écriture dans les feuilles.
    const listeBrute = (placements || [])
      .filter(function (p) { return p && texteCourt_(p.oeuvre, 40); })
      .slice(0, propre.emplacements);
    listeBrute.forEach(function (p) {
      const oid = texteCourt_(p.oeuvre, 40);
      if (Object.keys(oeuvresConnues).length && !oeuvresConnues[oid]) {
        throw new Error('Œuvre inconnue du catalogue : ' + oid);
      }
    });

    let pieceAutoAncre = null;
    if (propre.pieceId) {
      const fpCheck = typeof feuilleOptionnelle_ === 'function' ? feuilleOptionnelle_(ONGLETS.piece) : null;
      if (fpCheck) {
        const cpCheck = lireContrat_(ONGLETS.piece, true);
        const aDesPieces = fpCheck.getLastRow() >= premiereLigne_(fpCheck, null);
        if (colonne_(cpCheck, CLES.piece.id) && (!aDesPieces || !ligneParId_(fpCheck, cpCheck, CLES.piece.id, propre.pieceId))) {
          const archPieces = typeof planArchitectureMemoires_ === 'function' ? (planArchitectureMemoires_().pieces || []) : [];
          const specPiece = archPieces.find(function (sp) { return sp && sp.id === propre.pieceId; });
          if (specPiece) {
            pieceAutoAncre = { fp: fpCheck, cp: cpCheck, spec: specPiece };
          } else if (aDesPieces) {
            throw new Error('Pièce introuvable : ' + propre.pieceId);
          }
        }
      }
    }

    if (!propre.id || !/^MUR-\d+$/.test(propre.id)) propre.id = prochainIdMur_(fm, cm);
    let ligne = ligneParId_(fm, cm, CLES.mur.id, propre.id);
    const murExiste = Boolean(ligne);
    if (!ligne) {
      ligne = Math.max(fm.getLastRow() + 1, premiereLigne_(fm, null));
    } else {
      const colPid = colonne_(cm, CLES.mur.pieceId);
      const colRole = colonne_(cm, CLES.mur.role);
      const colOrient = colonne_(cm, CLES.mur.orientation);
      if (!propre.pieceId && colPid) {
        propre.pieceId = String(fm.getRange(ligne, colPid).getDisplayValue() || '').trim();
      }
      if (!propre.role && colRole) {
        propre.role = String(fm.getRange(ligne, colRole).getDisplayValue() || '').trim();
      }
      if (!mur.orientation && colOrient) {
        const orientExist = String(fm.getRange(ligne, colOrient).getDisplayValue() || '').trim();
        if (['north', 'east', 'south', 'west'].indexOf(orientExist) >= 0) {
          propre.orientation = orientExist;
        }
      }
    }
    if (!propre.role) propre.role = 'salle';

    const jonsActives = [];
    const jonsIdsFeuille = {};
    const fjOpt = typeof feuilleOptionnelle_ === 'function' ? feuilleOptionnelle_(ONGLETS.jonction) : null;
    if (fjOpt) {
      const cjOpt = lireContrat_(ONGLETS.jonction, true);
      const ijOpt = indice_(cjOpt, CLES.jonction);
      const djOpt = premiereLigne_(fjOpt, null);
      const njOpt = Math.max(0, fjOpt.getLastRow() - djOpt + 1);
      if (njOpt && ijOpt.murA >= 0 && ijOpt.murB >= 0) {
        fjOpt.getRange(djOpt, 1, njOpt, cjOpt.derniereColonne).getDisplayValues().forEach(function (r) {
          const jId = ijOpt.id >= 0 ? String(r[ijOpt.id] || '').trim() : '';
          if (jId) jonsIdsFeuille[jId] = true;
          if (ijOpt.actif >= 0 && String(r[ijOpt.actif] || '').trim() === 'non') return;
          const a = String(r[ijOpt.murA] || '').trim();
          const b = String(r[ijOpt.murB] || '').trim();
          if (a === propre.id || b === propre.id) {
            jonsActives.push({
              id: jId,
              murA: a,
              murB: b,
              largeur: ijOpt.largeur >= 0 ? nombreCm_(r[ijOpt.largeur], 220) : 220,
              decalage: ijOpt.decalage >= 0 && r[ijOpt.decalage] !== '' ? nombreCm_(r[ijOpt.decalage], -1) : -1,
              actif: 'oui',
            });
          }
        });
      }
    }
    const dejaRelieEnFeuille = jonsActives.some(function (j) { return j.murA === propre.id || j.murB === propre.id; });
    if (!dejaRelieEnFeuille && propre.pieceId && propre.orientation && typeof planArchitectureMemoires_ === 'function') {
      (planArchitectureMemoires_().liens || []).forEach(function (l) {
        if (!l || jonsIdsFeuille[l.id]) return;
        const estA = l.a === propre.pieceId && l.oa === propre.orientation;
        const estB = l.b === propre.pieceId && l.ob === propre.orientation;
        if (!estA && !estB) return;
        jonsActives.push({
          id: l.id,
          murA: estA ? propre.id : '',
          murB: estB ? propre.id : '',
          largeur: l.larg || 220,
          decalage: -1,
          actif: 'oui',
        });
      });
    }
    const jInfoSave = jonctionMurInfos_(jonsActives)[propre.id] || null;
    const archeSave = Math.max(Number(propre.arche) || 0, jInfoSave ? jInfoSave.largeur : 0);
    const segsSave = CatalogueLogic.segmentsDisponiblesMur(propre.largeur, archeSave, decalageEffectifMur_(jInfoSave, propre.largeur));
    const defaultX = segsSave.length ? Math.round((segsSave[0].debut + segsSave[0].fin) / 2) : Math.round(propre.largeur / 2);

    const liste = listeBrute.map(function (p, i) {
      return {
        mur: propre.id,
        emplacement: i + 1,
        oeuvre: texteCourt_(p.oeuvre, 40),
        x: Math.min(propre.largeur, Math.max(0, Math.round(nombreCm_(p.x, defaultX)))),
        y: Math.min(propre.hauteur, Math.max(0, Math.round(nombreCm_(p.y, propre.cimaise)))),
        largeur: Math.min(propre.largeur, Math.max(1, Math.round(nombreCm_(p.largeur, 50)))),
        hauteur: Math.min(propre.hauteur, Math.max(1, Math.round(nombreCm_(p.hauteur, 40)))),
        cadre: cadres[p.cadre] ? p.cadre : 'ocre-galerie',
      };
    });
    degagerTableauxDesPortes_([Object.assign({}, propre, { arche: archeSave })], liste, jonsActives);

    const snapshotMur = murExiste ? fm.getRange(ligne, 1, 1, cm.derniereColonne).getValues()[0] : null;
    const murDispAvant = murExiste ? fm.getRange(ligne, 1, 1, cm.derniereColonne).getDisplayValues()[0] : null;
    const colId = colonne_(ca, CLES.accrochage.id);
    const colMur = colonne_(ca, CLES.accrochage.mur);
    const debutAcc = premiereLigne_(fa, null);
    const nbAcc = Math.max(0, fa.getLastRow() - debutAcc + 1);
    const existantes = {};
    const snapshotAccRows = [];
    const dispAccRows = [];
    if (nbAcc) {
      const vRaw = fa.getRange(debutAcc, 1, nbAcc, ca.derniereColonne).getValues();
      const vDisp = fa.getRange(debutAcc, 1, nbAcc, ca.derniereColonne).getDisplayValues();
      vDisp.forEach(function (r, i) {
        if (String(r[colMur - 1]).trim() === propre.id) {
          const lAcc = debutAcc + i;
          existantes[String(r[colId - 1]).trim()] = lAcc;
          snapshotAccRows.push({ ligne: lAcc, vals: vRaw[i].slice() });
          dispAccRows.push(r);
        }
      });
    }

    if (mur.rev && murExiste) {
      const im = indice_(cm, CLES.mur);
      const ia = indice_(ca, CLES.accrochage);
      const mActuel = murDepuisLigne_(murDispAvant, im);
      const aActuels = dispAccRows.map(function (r) { return accrochageDepuisLigne_(r, ia); }).filter(Boolean);
      const revActuelle = revMur_(mActuel, aActuels);
      if (revActuelle !== String(mur.rev)) {
        const mNorm = Object.assign({}, mActuel, {
          arche: Math.max(Number(mActuel && mActuel.arche) || 0, archeSave),
        });
        const aNorm = aActuels.map(function (a) { return Object.assign({}, a); });
        degagerTableauxDesPortes_([mNorm], aNorm, jonsActives);
        const revNorm = revMur_(mNorm, aNorm);
        const revNormJon = (jInfoSave && mNorm.role !== 'jonction')
          ? revMur_(Object.assign({}, mNorm, { role: 'jonction' }), aNorm)
          : '';
        if (revNorm !== String(mur.rev) && (!revNormJon || revNormJon !== String(mur.rev))) {
          throw new Error('Ce mur a été modifié par une autre session ; rechargez les murs avant d’enregistrer.');
        }
      }
    }

    const valeursMur = {
      [CLES.mur.id]: propre.id,
      [CLES.mur.nom]: propre.nom,
      [CLES.mur.salle]: propre.salle,
      [CLES.mur.orientation]: propre.orientation,
      [CLES.mur.largeur]: propre.largeur,
      [CLES.mur.hauteur]: propre.hauteur,
      [CLES.mur.cimaise]: propre.cimaise,
      [CLES.mur.arche]: propre.arche,
      [CLES.mur.enduit]: propre.enduit,
      [CLES.mur.rendu]: propre.rendu,
      [CLES.mur.texture]: propre.texture,
      [CLES.mur.emplacements]: propre.emplacements,
      [CLES.mur.ordre]: propre.ordre,
    };
    if (colonne_(cm, CLES.mur.pieceId)) valeursMur[CLES.mur.pieceId] = propre.pieceId;
    if (colonne_(cm, CLES.mur.role)) valeursMur[CLES.mur.role] = propre.role;
    if (colonne_(cm, CLES.mur.actif)) valeursMur[CLES.mur.actif] = 'oui';

    const nouvellesAcc = [];
    let lignePieceAuto = 0;
    let frais = null;
    try {
      if (pieceAutoAncre) {
        const sp = pieceAutoAncre.spec;
        const vp = {};
        if (CLES.piece.id) vp[CLES.piece.id] = sp.id;
        if (CLES.piece.nom) vp[CLES.piece.nom] = sp.nom || sp.id;
        if (CLES.piece.categorie) vp[CLES.piece.categorie] = sp.categorie || '';
        if (CLES.piece.largeur) vp[CLES.piece.largeur] = sp.w || sp.largeur || 1200;
        if (CLES.piece.profondeur) vp[CLES.piece.profondeur] = sp.d || sp.profondeur || 1000;
        if (CLES.piece.hauteur) vp[CLES.piece.hauteur] = sp.h || sp.hauteur || 320;
        if (CLES.piece.posX) vp[CLES.piece.posX] = sp.posX || 0;
        if (CLES.piece.posZ) vp[CLES.piece.posZ] = sp.posZ || 0;
        if (CLES.piece.solHex) vp[CLES.piece.solHex] = sp.sol || sp.solHex || '#D6C99E';
        if (CLES.piece.plintheHex) vp[CLES.piece.plintheHex] = sp.plinthe || sp.plintheHex || '#9E7D42';
        if (CLES.piece.verriere) vp[CLES.piece.verriere] = (sp.verriere === true || sp.verriere === 'oui') ? 'oui' : 'non';
        if (CLES.piece.entree) vp[CLES.piece.entree] = (sp.entree === true || sp.entree === 'oui') ? 'oui' : 'non';
        if (CLES.piece.ordre) vp[CLES.piece.ordre] = sp.ordre || 0;
        if (CLES.piece.actif) vp[CLES.piece.actif] = 'oui';
        if (CLES.piece.description) vp[CLES.piece.description] = sp.desc || sp.description || '';
        lignePieceAuto = Math.max(pieceAutoAncre.fp.getLastRow() + 1, premiereLigne_(pieceAutoAncre.fp, null));
        ecrireLigneCles_(pieceAutoAncre.fp, lignePieceAuto, pieceAutoAncre.cp, vp);
      }
      ecrireLigneCles_(fm, ligne, cm, valeursMur);

      let prochainAccRow = Math.max(fa.getLastRow() + 1, debutAcc);
      const utilisees = {};
      liste.forEach(function (p) {
        const idAcc = propre.id + '-' + p.emplacement;
        utilisees[idAcc] = true;
        let l = existantes[idAcc] || 0;
        if (!l) {
          l = prochainAccRow++;
          nouvellesAcc.push(l);
        }
        ecrireLigneCles_(fa, l, ca, {
          [CLES.accrochage.id]: idAcc,
          [CLES.accrochage.mur]: propre.id,
          [CLES.accrochage.oeuvre]: p.oeuvre,
          [CLES.accrochage.emplacement]: p.emplacement,
          [CLES.accrochage.x]: p.x,
          [CLES.accrochage.y]: p.y,
          [CLES.accrochage.largeur]: p.largeur,
          [CLES.accrochage.hauteur]: p.hauteur,
          [CLES.accrochage.cadre]: p.cadre,
          [CLES.accrochage.actif]: 'oui',
        });
      });

      Object.keys(existantes).forEach(function (idAcc) {
        if (!utilisees[idAcc]) {
          ecrireLigneCles_(fa, existantes[idAcc], ca, { [CLES.accrochage.actif]: 'non' });
        }
      });

      if (typeof SpreadsheetApp !== 'undefined' && SpreadsheetApp.flush) SpreadsheetApp.flush();
      invaliderCacheCatalogue_();
      frais = lireMurs_(true);
      const controle = frais.accrochages.filter(function (a) { return a.mur === propre.id; }).length;
      if (controle !== liste.length) {
        throw new Error('Contrôle après écriture : ' + controle + ' accrochage(s) lu(s) pour ' + liste.length + ' attendu(s).');
      }
    } catch (e) {
      if (pieceAutoAncre && lignePieceAuto && colonne_(pieceAutoAncre.cp, CLES.piece.actif)) {
        try { pieceAutoAncre.fp.getRange(lignePieceAuto, colonne_(pieceAutoAncre.cp, CLES.piece.actif)).setValue('non'); } catch (rollbackErr) {}
      }
      if (snapshotMur) {
        Object.keys(valeursMur).forEach(function (cle) {
          const cIdx = colonne_(cm, cle);
          if (cIdx && String(cm.marqueurs[cIdx - 1] || '').trim() !== '-Fx-') {
            try { fm.getRange(ligne, cIdx).setValue(snapshotMur[cIdx - 1]); } catch (rollbackErr) {}
          }
        });
      } else if (colonne_(cm, CLES.mur.actif)) {
        try { fm.getRange(ligne, colonne_(cm, CLES.mur.actif)).setValue('non'); } catch (rollbackErr) {}
      }
      snapshotAccRows.forEach(function (snap) {
        for (let ci = 1; ci <= ca.derniereColonne; ci++) {
          if (String(ca.marqueurs[ci - 1] || '').trim() !== '-Fx-') {
            try { fa.getRange(snap.ligne, ci).setValue(snap.vals[ci - 1]); } catch (rollbackErr) {}
          }
        }
      });
      const colActifAcc = colonne_(ca, CLES.accrochage.actif);
      if (colActifAcc) {
        nouvellesAcc.forEach(function (lNew) {
          try { fa.getRange(lNew, colActifAcc).setValue('non'); } catch (rollbackErr) {}
        });
      }
      throw e;
    }

    return {
      ok: true,
      mur: propre,
      murs: frais.murs,
      accrochages: frais.accrochages,
      pieces: frais.pieces || [],
      jonctions: frais.jonctions || [],
    };
  } finally {
    lock.releaseLock();
  }
}

function api_archiver_mur(murId, sessionId) {
  if (!sessionId) throw new Error('Session d’édition absente : rechargez la page.');
  verifierEdition_(sessionId);
  const id = texteCourt_(murId, 20);
  if (!id) throw new Error('Identifiant de mur manquant.');
  const lock = LockService.getScriptLock();
  if (!lock.tryLock(20000)) throw new Error('Le classeur est occupé ; réessayez dans un instant.');
  try {
    const cm = lireContrat_(ONGLETS.mur, true);
    const ca = lireContrat_(ONGLETS.accrochage, true);
    const fm = feuille_(ONGLETS.mur);
    const fa = feuille_(ONGLETS.accrochage);
    const ligne = ligneParId_(fm, cm, CLES.mur.id, id);
    if (!ligne) throw new Error('Mur introuvable : ' + id);
    if (colonne_(cm, CLES.mur.actif)) {
      ecrireLigneCles_(fm, ligne, cm, { [CLES.mur.actif]: 'non' });
    }
    const debut = premiereLigne_(fa, null);
    const n = Math.max(0, fa.getLastRow() - debut + 1);
    const colMur = colonne_(ca, CLES.accrochage.mur);
    if (n && colMur) {
      const v = fa.getRange(debut, 1, n, ca.derniereColonne).getDisplayValues();
      v.forEach(function (r, i) {
        if (String(r[colMur - 1]).trim() === id) {
          ecrireLigneCles_(fa, debut + i, ca, { [CLES.accrochage.actif]: 'non' });
        }
      });
    }
    const fj = typeof feuilleOptionnelle_ === 'function' ? feuilleOptionnelle_(ONGLETS.jonction) : null;
    if (fj) {
      const cj = lireContrat_(ONGLETS.jonction, true);
      const ij = indice_(cj, CLES.jonction);
      const dj = premiereLigne_(fj, null);
      const nj = Math.max(0, fj.getLastRow() - dj + 1);
      if (nj && ij.murA >= 0 && ij.murB >= 0) {
        const vj = fj.getRange(dj, 1, nj, cj.derniereColonne).getDisplayValues();
        vj.forEach(function (r, idxJ) {
          if (ij.actif >= 0 && String(r[ij.actif] || '').trim() === 'non') return;
          const ma = String(r[ij.murA] || '').trim();
          const mb = String(r[ij.murB] || '').trim();
          if (ma !== id && mb !== id) return;
          if (colonne_(cj, CLES.jonction.actif)) {
            ecrireLigneCles_(fj, dj + idxJ, cj, { [CLES.jonction.actif]: 'non' });
          }
          const partenaire = ma === id ? mb : ma;
          const lp = partenaire ? ligneParId_(fm, cm, CLES.mur.id, partenaire) : 0;
          if (lp && colonne_(cm, CLES.mur.arche)) {
            ecrireLigneCles_(fm, lp, cm, { [CLES.mur.arche]: 0 });
          }
        });
      }
    }
    invaliderCacheCatalogue_();
    const frais = lireMurs_(true);
    return { ok: true, murs: frais.murs, accrochages: frais.accrochages, pieces: frais.pieces || [], jonctions: frais.jonctions || [] };
  } finally {
    lock.releaseLock();
  }
}

function restaurerLigneSnapshot_(feuille, ligne, contrat, snapshot) {
  if (!snapshot) return;
  for (let ci = 1; ci <= contrat.derniereColonne; ci++) {
    if (String(contrat.marqueurs[ci - 1] || '').trim() !== '-Fx-') {
      try { feuille.getRange(ligne, ci).setValue(snapshot[ci - 1]); } catch (e) {}
    }
  }
}

function api_enregistrer_piece(piece, sessionId) {
  if (!sessionId) throw new Error('Session d’édition absente.');
  verifierEdition_(sessionId);
  piece = piece || {};
  const lock = LockService.getScriptLock();
  if (!lock.tryLock(20000)) throw new Error('Le classeur est occupé ; réessayez dans un instant.');
  try {
    const pExist = typeof feuilleOptionnelle_ === 'function' ? feuilleOptionnelle_(ONGLETS.piece) : null;
    if (!pExist && typeof assurerOngletsBatiment_ === 'function') assurerOngletsBatiment_();
    const cp = lireContrat_(ONGLETS.piece, true);
    const fp = feuille_(ONGLETS.piece);
    const etatMursPiece = lireMurs_(true);
    let id = /^SAL-\d+$/.test(texteCourt_(piece.id, 20)) ? texteCourt_(piece.id, 20) : '';
    if (!id) {
      const baseSal = prochainIdPrefixe_(fp, cp, CLES.piece.id, 'SAL');
      let maxSal = Number((/^SAL-(\d+)$/.exec(baseSal) || [0, 0])[1]) - 1;
      (etatMursPiece.pieces || []).forEach(function (pe) {
        const ms = /^SAL-(\d+)$/.exec(String(pe && pe.id || ''));
        if (ms) maxSal = Math.max(maxSal, Number(ms[1]));
      });
      id = 'SAL-' + String(maxSal + 1).padStart(3, '0');
    }
    const propre = {
      id: id,
      nom: texteSaisieSur_(piece.nom, 80) || 'Nouvelle salle',
      categorie: texteSaisieSur_(piece.categorie, 60) || 'Peintures à l’huile',
      largeur: Math.min(2000, Math.max(400, Math.round(nombreCm_(piece.largeur, 1000)))),
      profondeur: Math.min(2000, Math.max(400, Math.round(nombreCm_(piece.profondeur, 1000)))),
      hauteur: Math.min(500, Math.max(240, Math.round(nombreCm_(piece.hauteur, 280)))),
      posX: Math.round(nombreCm_(piece.posX, 0)),
      posZ: Math.round(nombreCm_(piece.posZ, 0)),
      solHex: hexCouleur_(piece.solHex, '#D6C99E'),
      plintheHex: hexCouleur_(piece.plintheHex, '#9E7D42'),
      verriere: piece.verriere ? 'oui' : 'non',
      entree: piece.entree ? 'oui' : 'non',
      ordre: Math.max(0, Math.round(nombreCm_(piece.ordre, 10))),
      actif: piece.actif === 'non' ? 'non' : 'oui',
      description: texteSaisieSur_(piece.description, 240),
    };
    const ligneExist = ligneParId_(fp, cp, CLES.piece.id, id);
    const nouvelle = !ligneExist;
    const ligne = ligneExist || Math.max(fp.getLastRow() + 1, premiereLigne_(fp, null));
    const snapPiece = ligneExist ? fp.getRange(ligneExist, 1, 1, cp.derniereColonne).getValues()[0] : null;
    const cm = (nouvelle && piece.creerMurs) ? lireContrat_(ONGLETS.mur, true) : null;
    const fm = cm ? feuille_(ONGLETS.mur) : null;
    const mursCrees = [];
    let frais = null;
    try {
      ecrireLigneCles_(fp, ligne, cp, {
        [CLES.piece.id]: propre.id,
        [CLES.piece.nom]: propre.nom,
        [CLES.piece.categorie]: propre.categorie,
        [CLES.piece.largeur]: propre.largeur,
        [CLES.piece.profondeur]: propre.profondeur,
        [CLES.piece.hauteur]: propre.hauteur,
        [CLES.piece.posX]: propre.posX,
        [CLES.piece.posZ]: propre.posZ,
        [CLES.piece.solHex]: propre.solHex,
        [CLES.piece.plintheHex]: propre.plintheHex,
        [CLES.piece.verriere]: propre.verriere,
        [CLES.piece.entree]: propre.entree,
        [CLES.piece.ordre]: propre.ordre,
        [CLES.piece.actif]: propre.actif,
        [CLES.piece.description]: propre.description,
      });

      // Option : créer automatiquement les 4 murs lors d'une création de pièce.
      if (nouvelle && piece.creerMurs && cm && fm) {
        const baseMurId = prochainIdMur_(fm, cm);
        let maxMurC = Number((/^MUR-(\d+)$/.exec(baseMurId) || [0, 0])[1]) - 1;
        (etatMursPiece.murs || []).forEach(function (me) {
          const mm = /^MUR-(\d+)$/.exec(String(me && me.id || ''));
          if (mm) maxMurC = Math.max(maxMurC, Number(mm[1]));
        });
        ['north', 'east', 'south', 'west'].forEach(function (orient, idx) {
          maxMurC++;
          const idMur = 'MUR-' + String(maxMurC).padStart(3, '0');
          const lm = Math.max(fm.getLastRow() + 1, premiereLigne_(fm, null));
          const largMur = (orient === 'north' || orient === 'south') ? propre.largeur : propre.profondeur;
          const labels = { north: 'Mur Nord', east: 'Mur Est', south: 'Mur Sud', west: 'Mur Ouest' };
          const vm = {
            [CLES.mur.id]: idMur,
            [CLES.mur.nom]: labels[orient],
            [CLES.mur.salle]: propre.nom,
            [CLES.mur.largeur]: largMur,
            [CLES.mur.hauteur]: propre.hauteur,
            [CLES.mur.orientation]: orient,
            [CLES.mur.cimaise]: 160,
            [CLES.mur.arche]: 0,
            [CLES.mur.enduit]: 'blanc-mat',
            [CLES.mur.rendu]: 'dessin',
            [CLES.mur.emplacements]: 14,
            [CLES.mur.ordre]: (propre.ordre * 10) + idx + 1,
          };
          if (colonne_(cm, CLES.mur.pieceId)) vm[CLES.mur.pieceId] = propre.id;
          if (colonne_(cm, CLES.mur.role)) vm[CLES.mur.role] = 'salle';
          if (colonne_(cm, CLES.mur.actif)) vm[CLES.mur.actif] = 'oui';
          mursCrees.push(lm);
          ecrireLigneCles_(fm, lm, cm, vm);
        });
      }

      if (typeof SpreadsheetApp !== 'undefined' && SpreadsheetApp.flush) SpreadsheetApp.flush();
      invaliderCacheCatalogue_();
      frais = lireMurs_(true);
    } catch (e) {
      if (snapPiece) {
        restaurerLigneSnapshot_(fp, ligne, cp, snapPiece);
      } else if (colonne_(cp, CLES.piece.actif)) {
        try { fp.getRange(ligne, colonne_(cp, CLES.piece.actif)).setValue('non'); } catch (er) {}
      }
      if (fm && cm && colonne_(cm, CLES.mur.actif)) {
        const colActM = colonne_(cm, CLES.mur.actif);
        mursCrees.forEach(function (lm) {
          try { fm.getRange(lm, colActM).setValue('non'); } catch (er) {}
        });
      }
      throw e;
    }
    return { ok: true, piece: propre, murs: frais.murs, accrochages: frais.accrochages, pieces: frais.pieces, jonctions: frais.jonctions };
  } finally {
    lock.releaseLock();
  }
}

function conflitsAccrochageJonction_(ca, fa, murId, largMur, decalage, largOuverture, hautOuverture) {
  const conflits = [];
  const debut = premiereLigne_(fa, null);
  const nb = Math.max(0, fa.getLastRow() - debut + 1);
  if (!nb) return conflits;
  const ia = indice_(ca, CLES.accrochage);
  if (ia.mur < 0) return conflits;
  const rows = fa.getRange(debut, 1, nb, ca.derniereColonne).getDisplayValues();
  const cx = decalage >= 0 ? decalage : largMur / 2;
  const zoneMin = cx - largOuverture / 2 - 26;
  const zoneMax = cx + largOuverture / 2 + 26;
  rows.forEach(function (r) {
    const id = ia.id >= 0 ? String(r[ia.id] || '').trim() : '';
    if (!id || id.charAt(0) === '-') return;
    if (ia.actif >= 0 && String(r[ia.actif] || '').trim() === 'non') return;
    if (String(r[ia.mur] || '').trim() !== murId) return;
    const oeId = ia.oeuvre >= 0 ? String(r[ia.oeuvre] || '').trim() : id;
    if (!oeId) return;
    const x = ia.x >= 0 ? nombreCm_(r[ia.x], 0) : 0;
    const y = ia.y >= 0 ? nombreCm_(r[ia.y], 160) : 160;
    const pw = ia.largeur >= 0 ? nombreCm_(r[ia.largeur], 50) : 50;
    const ph = ia.hauteur >= 0 ? nombreCm_(r[ia.hauteur], 40) : 40;
    if (x + pw / 2 > zoneMin && x - pw / 2 < zoneMax && y - ph / 2 < hautOuverture + 20) {
      conflits.push(oeId);
    }
  });
  return conflits;
}

function api_enregistrer_jonction(jonction, sessionId) {
  if (!sessionId) throw new Error('Session d’édition absente.');
  verifierEdition_(sessionId);
  jonction = jonction || {};
  const murA = texteSaisieSur_(jonction.murA, 20);
  const murB = texteSaisieSur_(jonction.murB, 20);
  if (!murA || !murB || murA === murB) throw new Error('Sélectionnez deux murs distincts à relier.');
  const lock = LockService.getScriptLock();
  if (!lock.tryLock(20000)) throw new Error('Le classeur est occupé ; réessayez dans un instant.');
  try {
    const jExist = typeof feuilleOptionnelle_ === 'function' ? feuilleOptionnelle_(ONGLETS.jonction) : null;
    if (!jExist && typeof assurerOngletsBatiment_ === 'function') assurerOngletsBatiment_();
    const cj = lireContrat_(ONGLETS.jonction, true);
    const fj = feuille_(ONGLETS.jonction);
    const etatMurs = lireMurs_(true);
    let id = /^JON-\d+$/.test(texteCourt_(jonction.id, 20)) ? texteCourt_(jonction.id, 20) : '';
    if (!id) {
      const baseId = prochainIdPrefixe_(fj, cj, CLES.jonction.id, 'JON');
      let maxJ = Number((/^JON-(\d+)$/.exec(baseId) || [0, 0])[1]) - 1;
      (etatMurs.jonctions || []).forEach(function (je) {
        const mJ = /^JON-(\d+)$/.exec(String(je && je.id || ''));
        if (mJ) maxJ = Math.max(maxJ, Number(mJ[1]));
      });
      id = 'JON-' + String(maxJ + 1).padStart(3, '0');
    }

    const cm = lireContrat_(ONGLETS.mur, true);
    const fm = feuille_(ONGLETS.mur);
    const ligneA = ligneParId_(fm, cm, CLES.mur.id, murA);
    const ligneB = ligneParId_(fm, cm, CLES.mur.id, murB);
    if (!ligneA || !ligneB) throw new Error('Mur d’origine ou de destination introuvable.');

    const colLarg = colonne_(cm, CLES.mur.largeur);
    const largA = colLarg ? nombreCm_(fm.getRange(ligneA, colLarg).getDisplayValue(), 600) : 600;
    const largB = colLarg ? nombreCm_(fm.getRange(ligneB, colLarg).getDisplayValue(), 600) : 600;
    const maxOuverture = Math.max(90, Math.min(largA, largB) - 120);

    const propre = {
      id: id,
      murA: murA,
      murB: murB,
      type: ['arche', 'porte', 'entree-vitree', 'baie-ouverte'].indexOf(jonction.type) >= 0 ? jonction.type : 'arche',
      decalage: jonction.decalage === undefined || jonction.decalage === '' ? -1 : Math.round(nombreCm_(jonction.decalage, -1)),
      largeur: Math.min(500, maxOuverture, Math.max(90, Math.round(nombreCm_(jonction.largeur, 220)))),
      hauteur: Math.min(350, Math.max(190, Math.round(nombreCm_(jonction.hauteur, 235)))),
      libelle: texteSaisieSur_(jonction.libelle, 80),
      actif: jonction.actif === 'non' ? 'non' : 'oui',
    };

    if (propre.actif !== 'non') {
      const dj = premiereLigne_(fj, null);
      const nj = Math.max(0, fj.getLastRow() - dj + 1);
      if (nj > 0) {
        const ij = indice_(cj, CLES.jonction);
        const rowsJ = fj.getRange(dj, 1, nj, cj.derniereColonne).getDisplayValues();
        rowsJ.forEach(function (r) {
          const exId = ij.id >= 0 ? String(r[ij.id] || '').trim() : '';
          if (!exId || exId.charAt(0) === '-' || exId === propre.id) return;
          if (ij.actif >= 0 && String(r[ij.actif] || '').trim() === 'non') return;
          const exA = ij.murA >= 0 ? String(r[ij.murA] || '').trim() : '';
          const exB = ij.murB >= 0 ? String(r[ij.murB] || '').trim() : '';
          if (exA === murA || exB === murA || exA === murB || exB === murB) {
            throw new Error('L’un de ces murs possède déjà une jonction active (' + exId + ').');
          }
        });
      }
      (etatMurs.jonctions || []).forEach(function (je) {
        if (!je || !je.id || je.id === propre.id) return;
        if (je.murA === murA || je.murB === murA || je.murA === murB || je.murB === murB) {
          throw new Error('L’un de ces murs possède déjà une jonction active (' + je.id + ').');
        }
      });
      const ca = lireContrat_(ONGLETS.accrochage, true);
      const fa = feuille_(ONGLETS.accrochage);
      const conflits = conflitsAccrochageJonction_(ca, fa, murA, largA, propre.decalage, propre.largeur, propre.hauteur)
        .concat(conflitsAccrochageJonction_(ca, fa, murB, largB, propre.decalage, propre.largeur, propre.hauteur));
      if (conflits.length) {
        throw new Error('Impossible d’ouvrir cette jonction : déplacez d’abord les œuvres accrochées dans l’ouverture (' + conflits.join(', ') + ').');
      }
    }

    const ligneExist = ligneParId_(fj, cj, CLES.jonction.id, id);
    const ligne = ligneExist || Math.max(fj.getLastRow() + 1, premiereLigne_(fj, null));
    const snapJ = ligneExist ? fj.getRange(ligneExist, 1, 1, cj.derniereColonne).getValues()[0] : null;
    const snapA = fm.getRange(ligneA, 1, 1, cm.derniereColonne).getValues()[0];
    const snapB = fm.getRange(ligneB, 1, 1, cm.derniereColonne).getValues()[0];

    let frais = null;
    try {
      ecrireLigneCles_(fj, ligne, cj, {
        [CLES.jonction.id]: propre.id,
        [CLES.jonction.murA]: propre.murA,
        [CLES.jonction.murB]: propre.murB,
        [CLES.jonction.type]: propre.type,
        [CLES.jonction.decalage]: propre.decalage,
        [CLES.jonction.largeur]: propre.largeur,
        [CLES.jonction.hauteur]: propre.hauteur,
        [CLES.jonction.libelle]: propre.libelle,
        [CLES.jonction.actif]: propre.actif,
      });

      const archeEff = propre.actif === 'non' ? 0 : propre.largeur;
      ecrireLigneCles_(fm, ligneA, cm, { [CLES.mur.arche]: archeEff });
      ecrireLigneCles_(fm, ligneB, cm, { [CLES.mur.arche]: archeEff });

      if (typeof SpreadsheetApp !== 'undefined' && SpreadsheetApp.flush) SpreadsheetApp.flush();
      invaliderCacheCatalogue_();
      frais = lireMurs_(true);
    } catch (e) {
      if (snapJ) {
        restaurerLigneSnapshot_(fj, ligne, cj, snapJ);
      } else if (colonne_(cj, CLES.jonction.actif)) {
        try { fj.getRange(ligne, colonne_(cj, CLES.jonction.actif)).setValue('non'); } catch (er) {}
      }
      restaurerLigneSnapshot_(fm, ligneA, cm, snapA);
      restaurerLigneSnapshot_(fm, ligneB, cm, snapB);
      throw e;
    }
    return { ok: true, jonction: propre, murs: frais.murs, accrochages: frais.accrochages, pieces: frais.pieces, jonctions: frais.jonctions };
  } finally {
    lock.releaseLock();
  }
}
