/**
 * Registre juridique des images de BAT-005.
 * Règle GO : domaine public uniquement pour toute image EXTERNE.
 * Réalité BAT-005 : AUCUNE image externe ajoutée — 100 % des visuels viennent
 * du catalogue propriétaire (déjà publiés par lui). On documente donc, œuvre
 * par œuvre : source image, statut juridique de l'ŒUVRE (non vérifié ici, la
 * responsabilité reste celle du propriétaire), et on ne revendique aucun
 * domaine public.
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const RACINE = new URL('..', import.meta.url).pathname;
const boot = JSON.parse(readFileSync(join(RACINE, 'public/visite-data/bootstrap.json'), 'utf8'));
const bat = JSON.parse(readFileSync(join(RACINE, 'public/visite-data/murs/BAT-005.json'), 'utf8'));
const byId = new Map(boot.oeuvres.map((w) => [String(w.id), w]));

const rows = bat.accrochages.map((a) => {
  const w = byId.get(String(a.oeuvre)) || {};
  return {
    accrochage: a.id,
    oeuvreId: String(a.oeuvre),
    titre: String(w.titre || '').slice(0, 120),
    artiste: String(w.artiste || ''),
    annee: String(w.annee || ''),
    image: String(w.photo || ''),
    sourceImage: 'catalogue-proprietaire (media local /media/)',
    imageExterne: false,
    licenceImage: 'propriétaire (aucune image externe ajoutée)',
    statutJuridiqueOeuvre: 'non revendiqué — œuvre du catalogue du propriétaire, droits à sa charge',
    domainePublicRevendique: false
  };
});

const registre = {
  genereLe: new Date().toISOString(),
  batiment: 'BAT-005',
  regle: "Aucune image externe. Domaine public revendiqué uniquement pour les images externes vérifiées une par une — il n'y en a aucune.",
  resume: {
    oeuvresPresentees: rows.length,
    imagesExternes: rows.filter((r) => r.imageExterne).length,
    imagesCatalogueProprietaire: rows.filter((r) => !r.imageExterne).length,
    domainePublicRevendique: rows.filter((r) => r.domainePublicRevendique).length,
    statutJuridiqueVerifieIndividuellement: 0,
    note: "Le statut juridique de chaque œuvre du catalogue relève du propriétaire (déjà publiées par lui). BAT-005 n'ajoute aucune image externe, donc aucun nouveau risque juridique."
  },
  oeuvres: rows
};
writeFileSync(join(RACINE, 'public/visite-data/murs/BAT-005-droits.json'), JSON.stringify(registre, null, 1));
console.log('registre droits:', rows.length, 'œuvres,', registre.resume.imagesExternes, 'images externes');
