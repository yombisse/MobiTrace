/**
 * SYNTHETIC TEST FIXTURES. Frame/cornerPoints and label line placement are copied from
 * the two collected [CNIB-OCR] recto scans. Every personal value is fictional or masked.
 * Ali / 31/12/2002 and the added value rows are synthetic: these fixtures test parsing
 * and coordinate association only, never OCR quality on blurred zones.
 */
import { OCRLine } from '../ocr';

export type IndexedSyntheticOCRLine = OCRLine & { sourceIndex: number };

export interface SyntheticAesRectoScan {
  label: string;
  lines: IndexedSyntheticOCRLine[];
}

const row = (text: string, frame: OCRLine['frame'], cornerPoints: NonNullable<OCRLine['cornerPoints']>, sourceIndex = -1): IndexedSyntheticOCRLine => ({ text, frame, cornerPoints, sourceIndex });

const firstScan: OCRLine[] = [
  row('BFA', { top: 414, height: 38, left: 152, width: 96 }, [{ y: 414, x: 152 }, { y: 414, x: 248 }, { y: 452, x: 248 }, { y: 452, x: 152 }]),
  row('BURKINA FASO', { top: 194, height: 69, left: 634, width: 612 }, [{ y: 209, x: 634 }, { y: 194, x: 1245 }, { y: 248, x: 1246 }, { y: 263, x: 635 }]),
  row("CARTE D'IDENTITÉ AESAES IDENTITY CARD", { top: 260, height: 75, left: 384, width: 1164 }, [{ y: 286, x: 384 }, { y: 260, x: 1547 }, { y: 309, x: 1548 }, { y: 335, x: 385 }]),
  row('Sigriatire du trulaire', { top: 1212, height: 44, left: 238, width: 352 }, [{ y: 1212, x: 238 }, { y: 1212, x: 590 }, { y: 1256, x: 590 }, { y: 1256, x: 238 }]),
  // Original printed identifier masked to preserve its numeric shape (17 digits).
  row('00000000000000000', { top: 421, height: 60, left: 726, width: 536 }, [{ y: 428, x: 726 }, { y: 421, x: 1262 }, { y: 474, x: 1262 }, { y: 481, x: 726 }]),
  row('Nom:', { top: 547, height: 30, left: 728, width: 84 }, [{ y: 547, x: 730 }, { y: 550, x: 812 }, { y: 577, x: 810 }, { y: 574, x: 728 }]),
  row('Prénoms', { top: 619, height: 32, left: 725, width: 147 }, [{ y: 619, x: 725 }, { y: 619, x: 872 }, { y: 651, x: 872 }, { y: 651, x: 725 }]),
  row('Neje) le:', { top: 693, height: 36, left: 724, width: 146 }, [{ y: 693, x: 724 }, { y: 693, x: 870 }, { y: 729, x: 870 }, { y: 729, x: 724 }]),
  row('Sexe:', { top: 765, height: 34, left: 726, width: 93 }, [{ y: 765, x: 728 }, { y: 769, x: 819 }, { y: 799, x: 817 }, { y: 795, x: 726 }]),
  row('Taille:', { top: 840, height: 32, left: 726, width: 98 }, [{ y: 840, x: 726 }, { y: 840, x: 824 }, { y: 872, x: 824 }, { y: 872, x: 726 }]),
  row('TESTNOM', { top: 542, height: 37, left: 930, width: 176 }, [{ y: 544, x: 930 }, { y: 542, x: 1106 }, { y: 577, x: 1106 }, { y: 579, x: 930 }]),
  row('M', { top: 768, height: 33, left: 925, width: 33 }, [{ y: 768, x: 925 }, { y: 768, x: 958 }, { y: 801, x: 958 }, { y: 801, x: 925 }]),
  row('1,78 m', { top: 838, height: 38, left: 930, width: 128 }, [{ y: 838, x: 930 }, { y: 838, x: 1058 }, { y: 876, x: 1058 }, { y: 876, x: 930 }]),
  // Indices 13 and 14 were not present in the supplied excerpt; retain recorded indices 15/16.
  row('A:', { top: 693, height: 29, left: 1265, width: 28 }, [{ y: 693, x: 1265 }, { y: 693, x: 1293 }, { y: 722, x: 1293 }, { y: 722, x: 1265 }]),
  row('Signatur de tautotte', { top: 1232, height: 56, left: 1333, width: 384 }, [{ y: 1232, x: 1335 }, { y: 1242, x: 1717 }, { y: 1288, x: 1715 }, { y: 1278, x: 1333 }]),
];

const secondScan: OCRLine[] = [
  row('BFA', { top: 416, height: 40, left: 158, width: 88 }, [{ y: 416, x: 158 }, { y: 416, x: 246 }, { y: 456, x: 246 }, { y: 456, x: 158 }]),
  row('BURKINA FASO', { top: 177, height: 83, left: 654, width: 600 }, [{ y: 197, x: 654 }, { y: 177, x: 1252 }, { y: 240, x: 1254 }, { y: 260, x: 656 }]),
  row("CARTE D'IDENTITÉ AES AES DENTITY CARD", { top: 241, height: 91, left: 382, width: 1175 }, [{ y: 283, x: 382 }, { y: 241, x: 1556 }, { y: 290, x: 1557 }, { y: 332, x: 383 }]),
  row('Signature du tnulaire', { top: 1218, height: 42, left: 263, width: 326 }, [{ y: 1218, x: 263 }, { y: 1218, x: 589 }, { y: 1260, x: 589 }, { y: 1260, x: 263 }]),
  row('00000000000000000', { top: 409, height: 62, left: 726, width: 545 }, [{ y: 424, x: 726 }, { y: 409, x: 1270 }, { y: 456, x: 1271 }, { y: 471, x: 727 }]),
  row('Nom:', { top: 544, height: 30, left: 730, width: 84 }, [{ y: 544, x: 731 }, { y: 546, x: 814 }, { y: 574, x: 813 }, { y: 572, x: 730 }]),
  row('Préroms:', { top: 615, height: 37, left: 738, width: 146 }, [{ y: 615, x: 738 }, { y: 615, x: 884 }, { y: 652, x: 884 }, { y: 652, x: 738 }]),
  row('Nefe) le:', { top: 689, height: 38, left: 723, width: 147 }, [{ y: 689, x: 724 }, { y: 690, x: 870 }, { y: 727, x: 869 }, { y: 726, x: 723 }]),
  row('Sexe:', { top: 766, height: 30, left: 727, width: 92 }, [{ y: 766, x: 728 }, { y: 767, x: 819 }, { y: 796, x: 818 }, { y: 795, x: 727 }]),
  row('Taille:', { top: 840, height: 30, left: 728, width: 96 }, [{ y: 840, x: 728 }, { y: 840, x: 824 }, { y: 870, x: 824 }, { y: 870, x: 728 }]),
  row('TESTNOM', { top: 536, height: 38, left: 932, width: 178 }, [{ y: 539, x: 932 }, { y: 536, x: 1110 }, { y: 571, x: 1110 }, { y: 574, x: 932 }]),
  row('M', { top: 766, height: 33, left: 928, width: 31 }, [{ y: 766, x: 928 }, { y: 766, x: 959 }, { y: 799, x: 959 }, { y: 799, x: 928 }]),
  row('1,78 m', { top: 836, height: 38, left: 932, width: 130 }, [{ y: 836, x: 932 }, { y: 836, x: 1062 }, { y: 874, x: 1062 }, { y: 874, x: 932 }]),
  row('Délívrée le: 10/12/2024', { top: 906, height: 57, left: 751, width: 402 }, [{ y: 906, x: 753 }, { y: 920, x: 1153 }, { y: 963, x: 1151 }, { y: 949, x: 751 }]),
  row('Expire le: 09/12/2034', { top: 987, height: 45, left: 723, width: 430 }, [{ y: 987, x: 724 }, { y: 990, x: 1153 }, { y: 1032, x: 1152 }, { y: 1029, x: 723 }]),
  row('A', { top: 686, height: 31, left: 1274, width: 26 }, [{ y: 686, x: 1274 }, { y: 686, x: 1300 }, { y: 717, x: 1300 }, { y: 717, x: 1274 }]),
  row('Signature do tautartté', { top: 1236, height: 60, left: 1339, width: 403 }, [{ y: 1236, x: 1341 }, { y: 1247, x: 1742 }, { y: 1296, x: 1740 }, { y: 1285, x: 1339 }]),
];

const addFictionalValues = (lines: OCRLine[], givenName = 'Ali', birth = '31/12/2002'): IndexedSyntheticOCRLine[] => [
  ...lines as IndexedSyntheticOCRLine[],
  row(givenName, { top: 615, height: 34, left: 932, width: 96 }, [{ y: 615, x: 932 }, { y: 615, x: 1028 }, { y: 649, x: 1028 }, { y: 649, x: 932 }], 17),
  row(birth, { top: 690, height: 36, left: 932, width: 170 }, [{ y: 690, x: 932 }, { y: 690, x: 1102 }, { y: 726, x: 1102 }, { y: 726, x: 932 }], 18),
];

export const AES_RECTO_SYNTHETIC_SCANS: SyntheticAesRectoScan[] = [
  { label: 'recorded-scan-1-plus-fictional-values', lines: addFictionalValues(firstScan.map((line, index) => ({ ...line, sourceIndex: index < 13 ? index : index + 2 }))) },
  { label: 'recorded-scan-2-plus-fictional-values', lines: addFictionalValues(secondScan.map((line, index) => ({ ...line, sourceIndex: index })), 'Aminata Oumar', '15/06/1998') },
];

export const AES_RECTO_VARIANTS = {
  // The next field label is below and therefore cannot be borrowed as the missing value.
  missingGivenName: secondScan.map((line, index) => ({ ...line, sourceIndex: index })),
  shuffled: [...AES_RECTO_SYNTHETIC_SCANS[1].lines].reverse(),
  attachedLabels: [row('NOM: TRAORE', { top: 544, height: 30, left: 730, width: 240 }, [{ y: 544, x: 730 }, { y: 544, x: 970 }, { y: 574, x: 970 }, { y: 574, x: 730 }], 5), row('PRENOMS: Ali Oumar', { top: 615, height: 34, left: 738, width: 260 }, [{ y: 615, x: 738 }, { y: 615, x: 998 }, { y: 649, x: 998 }, { y: 649, x: 738 }], 6), row('NEFE) LE: 31/12/2O02', { top: 689, height: 38, left: 723, width: 330 }, [{ y: 689, x: 723 }, { y: 689, x: 1053 }, { y: 727, x: 1053 }, { y: 727, x: 723 }], 7)],
  dateWithI1Confusion: [row('Né(e) le: I5/06/1998', { top: 689, height: 38, left: 723, width: 330 }, [{ y: 689, x: 723 }, { y: 689, x: 1053 }, { y: 727, x: 1053 }, { y: 727, x: 723 }], 7)],
  compoundNameWithParticle: [row('NOM:', { top: 544, height: 30, left: 730, width: 84 }, [{ y: 544, x: 730 }, { y: 544, x: 814 }, { y: 574, x: 814 }, { y: 574, x: 730 }], 5), row('DE LA TOUR', { top: 544, height: 30, left: 932, width: 170 }, [{ y: 544, x: 932 }, { y: 544, x: 1102 }, { y: 574, x: 1102 }, { y: 574, x: 932 }], 10)],
};
