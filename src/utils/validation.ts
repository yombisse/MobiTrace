/**
 * Validation rules for form fields
 */

/**
 * Validates password strength:
 * - Minimum 6 characters
 * - At least one uppercase letter
 * - At least one lowercase letter
 * - At least one digit
 * - At least one special character
 */
export const PASSWORD_REGEX = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]{6,}$/;

/**
 * Validates a password against the security requirements
 * @param password - The password to validate
 * @returns Object with isValid flag and error message
 */
export const validatePassword = (password: string): { isValid: boolean; message?: string } => {
  if (!password) {
    return { isValid: false, message: 'Le mot de passe est requis' };
  }

  if (password.length < 6) {
    return { isValid: false, message: 'Le mot de passe doit contenir au moins 6 caractères' };
  }

  if (!/[a-z]/.test(password)) {
    return { isValid: false, message: 'Le mot de passe doit contenir au moins une lettre minuscule' };
  }

  if (!/[A-Z]/.test(password)) {
    return { isValid: false, message: 'Le mot de passe doit contenir au moins une lettre majuscule' };
  }

  if (!/\d/.test(password)) {
    return { isValid: false, message: 'Le mot de passe doit contenir au moins un chiffre' };
  }

  if (!/[@$!%*?&]/.test(password)) {
    return { isValid: false, message: 'Le mot de passe doit contenir au moins un caractère spécial (@$!%*?&)' };
  }

  return { isValid: true };
};

/**
 * Example of a valid password for user guidance
 */
export const PASSWORD_EXAMPLE = 'Ex: Abc123@';
