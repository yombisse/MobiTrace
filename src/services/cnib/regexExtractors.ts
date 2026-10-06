import { OCRLine } from './ocr';

/**
 * Extracteurs regex pour les champs NOM, PRENOMS et DATE DE NAISSANCE.
 * Méthode hybride : regex pour ces trois champs, méthode par distance pour les autres.
 */

/**
 * Regex pour extraire le NOM.
 * - Doit commencer par "Nom" (début de ligne)
 * - Séparateur facultatif : : ; .
 * - Capture la valeur jusqu'à la fin de la ligne
 * - Ne se déclenche PAS sur "Prénoms"
 * - Si la valeur est vide ("Nom:" seul), capture la ligne suivante sauf si elle commence par "Prénom"
 */
export const REGEX_NOM = /^nom\s*[:;.]?\s*(.*)$/im;

/**
 * Regex pour extraire les PRENOMS.
 * - Commence par "Prénoms" ou "Prénom" (accents facultatifs)
 * - Variante mal lue par OCR : "Frér oms"
 * - Séparateur : : ou ;
 * - Capture la valeur jusqu'à la fin de la ligne
 */
export const REGEX_PRENOMS = /^(?:prénoms|prénom|fr[ée]r\s*oms)\s*[:;]?\s*(.*)$/im;

/**
 * Regex principale pour la DATE DE NAISSANCE.
 * - Libellé "Né(e) le" (parenthèses, accents, casse tolérés)
 * - Date JJ/MM/AAAA avec séparateur / . - ou espace
 */
export const REGEX_DATE_NAISSANCE_LIBELLE = /^n[ée]\s*\(\s*[ée]\s*\)\s*le\s*[:;]?\s*(\d{2}[\/\.\- ]\d{2}[\/\.\- ]\d{4})/im;

/**
 * Regex de repli pour la DATE DE NAISSANCE.
 * - Date JJ/MM/AAAA immédiatement suivie de "A" ou "À" puis d'un nom de lieu
 * - C'est la seule ligne de la carte qui contient une date suivie d'un lieu
 * - N'utilise JAMAIS pour les dates de délivrance/expiration
 */
export const REGEX_DATE_NAISSANCE_REPLI = /^(\d{2}[\/\.\- ]\d{2}[\/\.\- ]\d{4})\s*[aà]\s+[a-z]+/im;

/**
 * Construit un texte trié par position depuis les lignes OCR.
 * - Trie par frame.top croissant, puis frame.left croissant
 * - Si frame absent, garde l'ordre d'origine
 * - Joint par retour à la ligne
 */
function buildSortedText(lines: OCRLine[]): string {
  // Séparer les lignes avec et sans frame
  const withFrame = lines.filter((l) => l.frame && l.frame.top !== undefined && l.frame.left !== undefined);
  const withoutFrame = lines.filter((l) => !l.frame || l.frame.top === undefined || l.frame.left === undefined);

  // Trier les lignes avec frame
  const sortedWithFrame = [...withFrame].sort((a, b) => {
    if (a.frame!.top !== b.frame!.top) {
      return a.frame!.top - b.frame!.top;
    }
    return a.frame!.left - b.frame!.left;
  });

  // Combiner : d'abord les triées, puis les sans frame dans l'ordre d'origine
  const allSorted = [...sortedWithFrame, ...withoutFrame];

  return allSorted.map((l) => l.text).join('\n');
}

/**
 * Normalise une copie du texte pour la recherche (retrait des accents).
 * Garde le texte d'origine pour la valeur capturée.
 */
function normalizeTextForSearch(text: string): string {
  return text
    .toUpperCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, ''); // Remove accents
}

/**
 * Extrait le NOM par regex.
 * Retourne : { value: string | null, strategy: 'regex-libellé' | 'none' }
 */
export function extractNomRegex(lines: OCRLine[]): { value: string | null; strategy: string } {
  const text = buildSortedText(lines);

  // Chercher directement sur le texte d'origine avec flag i
  const match = text.match(/^nom\s*[:;.]?\s*(.*)$/im);
  if (match) {
    let value = match[1].trim();
    // Tronquer avant le premier chiffre ou symbole
    value = value.split(/[\d\W]/)[0].trim();
    if (value) {
      return { value, strategy: 'regex-libellé' };
    }
  }

  // Cas "Nom:" seul sur une ligne, valeur sur la ligne suivante
  const linesArray = text.split('\n');
  for (let i = 0; i < linesArray.length - 1; i++) {
    const currentLine = linesArray[i].trim();
    const nextLine = linesArray[i + 1].trim();
    if (/^nom\s*[:;.]?\s*$/i.test(currentLine) && !/^pr[ée]nom/i.test(nextLine)) {
      let value = nextLine.split(/[\d\W]/)[0].trim();
      if (value) {
        return { value, strategy: 'regex-libellé' };
      }
    }
  }

  return { value: null, strategy: 'none' };
}

/**
 * Extrait les PRENOMS par regex.
 * Retourne : { value: string | null, strategy: 'regex-libellé' | 'none' }
 */
export function extractPrenomsRegex(lines: OCRLine[]): { value: string | null; strategy: string } {
  const text = buildSortedText(lines);

  const match = text.match(/^(?:prénoms|prénom|fr[ée]r\s*oms)\s*[:;]?\s*(.*)$/im);
  if (match) {
    let value = match[1].trim();
    // Tronquer avant le premier chiffre (pas les espaces pour prénoms composés)
    value = value.split(/\d/)[0].trim();
    if (value) {
      return { value, strategy: 'regex-libellé' };
    }
  }

  return { value: null, strategy: 'none' };
}

/**
 * Extrait la DATE DE NAISSANCE par regex.
 * Essaie d'abord le motif avec libellé, puis le motif de repli (date + lieu).
 * Retourne : { value: string | null, strategy: 'regex-libellé' | 'regex-repli' | 'none' }
 */
export function extractDateNaissanceRegex(lines: OCRLine[]): { value: string | null; strategy: string } {
  const text = buildSortedText(lines);

  // Essai 1 : motif avec libellé
  const libelleMatch = text.match(/^n[ée]\s*\(\s*[ée]\s*\)\s*le\s*[:;]?\s*(\d{2}[\/\.\- ]\d{2}[\/\.\- ]\d{4})/im);
  if (libelleMatch) {
    return { value: libelleMatch[1].trim(), strategy: 'regex-libellé' };
  }

  // Essai 2 : motif de repli (date + lieu) - plus permissif pour OCR errors
  const repliMatch = text.match(/^(\d{2}[\/\.\- ]\d{2}[\/\.\- ]\d{4})\s*[aààÀ]\s+[a-z]+/im);
  if (repliMatch) {
    return { value: repliMatch[1].trim(), strategy: 'regex-repli' };
  }

  return { value: null, strategy: 'none' };
}
