/**
 * Formate un numéro de téléphone avec le préfixe '+' s'il commence par un indicateur pays.
 * 
 * @param phone - Le numéro de téléphone à formater
 * @returns Le numéro formaté avec '+' s'il a un indicateur pays, sinon le numéro tel quel
 */
export function formatPhoneNumber(phone: string): string {
  if (!phone) return '';
  
  // Si le numéro commence par un chiffre (indicatif pays), ajouter '+'
  // Ex: 226 -> +226, 01 -> +01
  if (/^\d/.test(phone)) {
    return `+${phone}`;
  }
  
  // Si le numéro commence déjà par '+', le retourner tel quel
  if (phone.startsWith('+')) {
    return phone;
  }
  
  return phone;
}

/**
 * Formate un numéro de téléphone pour l'affichage dans l'UI.
 * Si le numéro a un indicatif pays, affiche avec '+', sinon affiche tel quel.
 * 
 * @param phone - Le numéro de téléphone à formater
 * @returns Le numéro formaté pour l'affichage
 */
export function formatPhoneForDisplay(phone: string): string {
  return formatPhoneNumber(phone);
}
