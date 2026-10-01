# Services Architecture

Cette architecture de services fournit une couche d'abstraction entre les composants UI et l'API. Aucun composant ne doit faire d'appels API directs; tout doit passer par ces services.

## Structure

```
src/
├── api/
│   ├── client.ts          # Configuration axios
│   ├── types.ts           # Types TypeScript pour l'API
│   ├── auth.ts            # Fonctions dépréciées (compatibilité)
│   └── session.ts         # Fonctions dépréciées (compatibilité)
└── services/
    ├── AuthService.ts     # Gestion de l'authentification
    ├── ClientService.ts   # Gestion des clients
    ├── TransactionService.ts # Gestion des transactions
    ├── NetworkService.ts  # Gestion des réseaux
    ├── DashboardService.ts # Gestion du tableau de bord
    ├── CaisseService.ts   # Gestion des caisses et sessions
    ├── HealthService.ts   # Health checks
    ├── index.ts           # Export de tous les services
    └── README.md          # Ce fichier
```

## Utilisation

### Import des services

```typescript
// Importer un service spécifique
import { AuthService } from '../services';

// Importer tous les services
import { 
  AuthService, 
  ClientService, 
  TransactionService,
  NetworkService,
  DashboardService,
  HealthService 
} from '../services';

// Importer les types
import { 
  User, 
  Client, 
  Transaction, 
  TransactionType,
  ApiResponse 
} from '../services';
```

### AuthService

Gestion complète de l'authentification.

```typescript
import { AuthService } from '../services';

// Inscription
const authResponse = await AuthService.register({
  name: 'John Doe',
  telephone: '+237123456789',
  email: 'john@example.com',
  password: 'password123',
  password_confirmation: 'password123'
});

// Connexion
const authResponse = await AuthService.login({
  telephone: '+237123456789',
  password: 'password123'
});

// Déconnexion
await AuthService.logout();

// Obtenir l'utilisateur actuel
const user = await AuthService.getCurrentUser();

// Mettre à jour le profil
const updatedUser = await AuthService.updateProfile({
  name: 'John Updated',
  email: 'john.updated@example.com'
});

// Changer le mot de passe
await AuthService.changePassword({
  current_password: 'oldpassword',
  password: 'newpassword123',
  password_confirmation: 'newpassword123'
});

// Mot de passe oublié
await AuthService.forgotPassword({ email: 'john@example.com' });

// Réinitialiser le mot de passe
await AuthService.resetPassword({
  email: 'john@example.com',
  code: '123456',
  password: 'newpassword123',
  password_confirmation: 'newpassword123'
});

// Vérifier si authentifié
const isAuth = await AuthService.isAuthenticated();

// Obtenir le token stocké
const token = await AuthService.getToken();
```

### ClientService

Gestion des clients.

```typescript
import { ClientService } from '../services';

// Lister les clients (avec pagination)
const { clients, meta } = await ClientService.listClients(1, 20);

// Rechercher un client par téléphone
const lookupResult = await ClientService.lookupClient('+237123456789');

// Obtenir les détails d'un client
const client = await ClientService.getClientDetails('client-uuid');

// Obtenir les transactions d'un client
const { transactions, meta } = await ClientService.getClientTransactions('client-uuid', 20);

// Mettre à jour un client
const updatedClient = await ClientService.updateClient('client-uuid', {
  nom: 'Doe',
  prenoms: 'John',
  nationalite: 'Cameroun'
});
```

### TransactionService

Gestion des transactions.

```typescript
import { TransactionService } from '../services';

// Créer une transaction
const result = await TransactionService.createTransaction({
  telephone: '+237123456789',
  nom: 'Doe',
  prenoms: 'John',
  reseau_id: 'reseau-uuid',
  type_operation: 'depot',
  montant: 50000,
  note: 'Test transaction'
});

// Lister les transactions (avec filtres)
const { transactions, meta } = await TransactionService.listTransactions({
  type_operation: 'depot',
  statut: 'ENREGISTREE',
  date_debut: '2026-01-01',
  date_fin: '2026-12-31',
  page: 1,
  per_page: 20
});

// Obtenir les détails d'une transaction
const transaction = await TransactionService.getTransactionDetails('transaction-uuid');

// Modifier une transaction
const updatedTransaction = await TransactionService.updateTransaction('transaction-uuid', {
  montant: 60000,
  motif: 'Correction de montant'
});

// Annuler une transaction
const cancelledTransaction = await TransactionService.cancelTransaction('transaction-uuid', {
  motif: 'Erreur de saisie'
});

// Obtenir l'historique d'une transaction
const history = await TransactionService.getTransactionHistory('transaction-uuid');
```

### NetworkService

Gestion des réseaux.

```typescript
import { NetworkService } from '../services';

// Lister tous les réseaux
const networks = await NetworkService.listNetworks();

// Lister avec les réseaux supprimés
const allNetworks = await NetworkService.listNetworks(true);

// Créer un réseau (admin)
const newNetwork = await NetworkService.createNetwork({
  nom: 'Orange Money',
  code: 'OM',
  logo: 'https://example.com/logo.png'
});

// Mettre à jour un réseau
const updatedNetwork = await NetworkService.updateNetwork('reseau-uuid', {
  nom: 'Orange Money Updated'
});

// Supprimer un réseau (soft delete)
await NetworkService.deleteNetwork('reseau-uuid');
```

### DashboardService

Gestion du tableau de bord.

```typescript
import { DashboardService } from '../services';

// Obtenir le résumé du tableau de bord
const dashboard = await DashboardService.getDashboardSummary();
console.log(dashboard.nombre_transactions);
console.log(dashboard.total_depots);
console.log(dashboard.total_retraits);
```

### CaisseService

Gestion des caisses et sessions.

```typescript
import { CaisseService } from '../services';

// Récupérer les soldes de caisse pour tous les réseaux
const soldes = await CaisseService.getSoldes();
console.log(soldes);

// Récupérer les sessions de caisse du jour
const sessions = await CaisseService.getSessionsAujourdhui();
console.log(sessions);

// Ouvrir une session de caisse
await CaisseService.ouvrirSession({
  reseau_id: 'reseau-uuid',
  solde_float_ouverture: 100000,
  solde_cash_ouverture: 50000,
});

// Clôturer une session de caisse
await CaisseService.cloturerSession({
  session_id: 'session-uuid',
  solde_float_compte: 95000,
  solde_cash_compte: 48000,
  justification: 'Écart de caisse justifié',
});

// Vérifier si une session est ouverte pour un réseau
const isOpen = await CaisseService.verifierSessionOuverte('reseau-uuid');

// Récupérer la session d'un réseau spécifique
const session = await CaisseService.getSessionDuReseau('reseau-uuid');
```

### HealthService

Health checks de l'API.

```typescript
import { HealthService } from '../services';

// Health check public
const health = await HealthService.publicHealthCheck();

// Health check authentifié
const authHealth = await HealthService.authenticatedHealthCheck();
```

## Types Disponibles

### Types de réponse
- `ApiResponse<T>` - Format standard de réponse API
- `ApiError` - Format d'erreur API
- `PaginationMeta` - Métadonnées de pagination

### Types d'authentification
- `User` - Utilisateur
- `RegisterRequest` - Requête d'inscription
- `LoginRequest` - Requête de connexion
- `UpdateProfileRequest` - Requête de mise à jour de profil
- `ChangePasswordRequest` - Requête de changement de mot de passe
- `ForgotPasswordRequest` - Requête de mot de passe oublié
- `ResetPasswordRequest` - Requête de réinitialisation

### Types de clients
- `Client` - Client
- `UpdateClientRequest` - Requête de mise à jour de client

### Types de transactions
- `Transaction` - Transaction
- `TransactionType` - Type de transaction ('depot' | 'retrait')
- `TransactionStatus` - Statut de transaction ('ENREGISTREE' | 'MODIFIEE' | 'ANNULEE')
- `SyncStatus` - Statut de synchronisation ('SYNCED' | 'PENDING' | 'FAILED')
- `CreateTransactionRequest` - Requête de création de transaction
- `UpdateTransactionRequest` - Requête de modification de transaction
- `CancelTransactionRequest` - Requête d'annulation de transaction
- `TransactionHistory` - Historique de transaction

### Types de réseaux
- `Reseau` - Réseau
- `CreateReseauRequest` - Requête de création de réseau
- `UpdateReseauRequest` - Requête de mise à jour de réseau

### Types de dashboard
- `DashboardSummary` - Résumé du tableau de bord

### Types de caisse
- `CaisseSolde` - Solde de caisse pour un réseau
- `CaisseSession` - Session de caisse
- `OuvrirSessionRequest` - Requête d'ouverture de session
- `CloturerSessionRequest` - Requête de clôture de session

### Types de health check
- `HealthCheckResponse` - Réponse de health check

## Gestion des Erreurs

Les services lèvent des erreurs qu'il faut gérer dans les composants:

```typescript
try {
  const user = await AuthService.getCurrentUser();
  // Utiliser les données
} catch (error) {
  if (error.response?.status === 401) {
    // Non authentifié
  } else if (error.response?.status === 422) {
    // Erreur de validation
    console.log(error.response.data.errors);
  } else {
    // Autre erreur
  }
}
```

## Bonnes Pratiques

1. **Toujours utiliser les services** - Ne jamais appeler `apiClient` directement dans les composants
2. **Gérer les erreurs** - Toujours utiliser try/catch autour des appels de service
3. **Utiliser les types** - Importer et utiliser les types TypeScript pour la sécurité du type
4. **Pagination** - Utiliser les paramètres de pagination pour les listes
5. **Token management** - Le token est géré automatiquement par le client axios

## Migration depuis l'ancienne architecture

Les anciens fichiers `src/api/auth.ts` et `src/api/session.ts` sont conservés pour la compatibilité mais sont dépréciés. Il est recommandé de migrer vers les nouveaux services:

```typescript
// Ancien façon (déprécié)
import { login } from '../api/auth';
const agent = await login(telephone, password);

// Nouvelle façon (recommandé)
import { AuthService } from '../services';
const authResponse = await AuthService.login({ telephone, password });
```
