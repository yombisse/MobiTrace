import { Agent } from '../store/useSessionStore';

export async function fakeLogin(telephone: string, pin: string): Promise<Agent> {
  // TODO: remplacer par un vrai POST /api/login quand le backend sera prêt
  await new Promise((resolve) => setTimeout(() => resolve(undefined), 1000));

  if (pin === '1234') {
    return {
      id: 1,
      codeAgent: 'AG-88240',
      nom: 'Issouf Ouédraogo',
      telephone,
      photo: undefined,
      localisationPoint: 'Secteur 15, Ouaga',
    };
  }

  throw new Error('Numéro ou code PIN incorrect');
}
