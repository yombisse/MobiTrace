// Base API Response Types
export interface ApiResponse<T> {
  success: boolean;
  message: string;
  data: T;
  meta?: PaginationMeta;
}

export interface ApiError {
  success: false;
  message: string;
  errors?: Record<string, string[]>;
}

export interface PaginationMeta {
  current_page: number;
  per_page: number;
  total: number;
  last_page: number;
  summary?: {
    count: number;
    total: number | string;
    total_depots: number | string;
    total_retraits: number | string;
  };
}

// Auth Types
export interface RegisterRequest {
  name: string;
  telephone: string;
  email?: string;
  password: string;
  password_confirmation: string;
}

export interface LoginRequest {
  telephone: string;
  password: string;
}

export interface AuthResponse {
  token: string;
  user: User;
}

export interface User {
  id: string;
  name: string;
  telephone: string;
  email: string | null;
  code_agent: string | null;
  photo: string | null;
  localisation_point: string | null;
}

export interface UpdateProfileRequest {
  name?: string;
  email?: string;
  photo?: string | null;
  localisation_point?: string | null;
}

export interface ChangePasswordRequest {
  current_password: string;
  password: string;
  password_confirmation: string;
}

export interface ForgotPasswordRequest {
  email: string;
}

export interface ResetPasswordRequest {
  email: string;
  code: string;
  password: string;
  password_confirmation: string;
}

// Client Types
export interface Client {
  id: string;
  telephone: string;
  nom: string | null;
  prenoms: string | null;
  date_naissance: string | null;
  nationalite: string | null;
  type_piece: string | null;
  numero_piece: string | null;
  date_delivrance_piece: string | null;
  date_expiration_piece: string | null;
  nombre_transactions?: number;
  derniere_transaction_at?: string | null;
  created_at?: string;
  deleted_at?: string | null;
  statistiques?: any;
}

export interface ClientListResponse {
  clients: Client[];
  meta: PaginationMeta;
}

export interface ClientLookupRequest {
  telephone: string;
}

export interface ClientLookupResponse {
  found: boolean;
  client: Client | null;
}

export interface UpdateClientRequest {
  nom?: string | null;
  prenoms?: string | null;
  date_naissance?: string | null;
  nationalite?: string | null;
  type_piece?: string | null;
  numero_piece?: string | null;
  date_delivrance_piece?: string | null;
  date_expiration_piece?: string | null;
}

// Transaction Types
export type TransactionType = 'depot' | 'retrait';
export type TransactionStatus = 'ENREGISTREE' | 'MODIFIEE' | 'ANNULEE';
export type SyncStatus = 'SYNCED' | 'PENDING' | 'FAILED';

export interface Transaction {
  id: string;
  type_operation: TransactionType;
  montant: string | number;
  reference: string | null;
  solde_apres_operation: string | number | null;
  note: string | null;
  statut: TransactionStatus;
  version: number;
  created_at: string;
  updated_at?: string;
  client?: Client;
  reseau?: Reseau;
  user?: {
    id: string;
    name: string;
  };
  sync_status?: SyncStatus;
  synced_at?: string | null;
  modifiable?: boolean;
}

export interface CreateTransactionRequest {
  telephone: string;
  nom?: string | null;
  prenoms?: string | null;
  date_naissance?: string | null;
  nationalite?: string | null;
  type_piece?: string | null;
  numero_piece?: string | null;
  date_delivrance_piece?: string | null;
  date_expiration_piece?: string | null;
  reseau_id: string;
  type_operation: TransactionType;
  montant: number;
  solde_apres_operation?: number | null;
  note?: string | null;
}

export interface CreateTransactionResponse {
  transaction: Transaction;
  client: Client;
  client_existant: boolean;
}

export interface TransactionListQuery {
  telephone?: string;
  search?: string;
  reference?: string;
  date_debut?: string;
  date_fin?: string;
  reseau_id?: string;
  type_operation?: TransactionType;
  statut?: TransactionStatus;
  sort_by?: string;
  sort_order?: string;
  page?: number;
  per_page?: number;
}

export interface UpdateTransactionRequest {
  montant?: number;
  solde_apres_operation?: number | null;
  note?: string | null;
  motif: string;
}

export interface CancelTransactionRequest {
  motif: string;
}

// Transaction History Types
export interface TransactionHistory {
  id: string;
  action: string;
  user: {
    id: string;
    name: string;
  };
  anciennes_donnees: any;
  nouvelles_donnees: any;
  motif: string | null;
  created_at: string;
}

// Network (Reseau) Types
export interface Reseau {
  id: string;
  nom: string;
  code: string;
  logo: string | null;
  actif: boolean;
  deleted_at: string | null;
  solde_float: number;
  solde_cash: number;
  solde_float_suggere: number | null;
  solde_cash_suggere: number | null;
}

export interface CreateReseauRequest {
  nom: string;
  code?: string;
  logo?: string | null;
}

export interface UpdateReseauRequest {
  nom?: string;
  code?: string | null;
  logo?: string | null;
}

export interface UpdateReseauActifRequest {
  actif: boolean;
}

// Dashboard Types
export interface ReseauSolde {
  reseau: Reseau;
  solde: string | null;
}

export interface DashboardSummary {
  date: string;
  nombre_transactions: number;
  total_depots: string | number;
  total_retraits: string | number;
  dernieres_transactions: Transaction[];
  derniers_soldes: ReseauSolde[];
}

// Health Check Types
export interface HealthCheckResponse {
  success: boolean;
  message: string;
  data: {
    status: string;
  };
}

// Caisse Session Types
export interface BilanTransaction {
  id: string;
  type_operation: 'depot' | 'retrait';
  montant: number;
  reference: string;
  client: {
    id: string;
    nom: string | null;
    prenoms: string | null;
    telephone: string;
  };
  created_at: string;
}

export interface AjustementCaisse {
  id: string;
  type: 'recharge' | 'correction';
  montant_float: number;
  montant_cash: number;
  motif: string;
  created_at: string;
}

export interface BilanSession {
  id: string;
  date: string;
  reseau: {
    id: string;
    nom: string;
    code: string;
  };
  solde_float_ouverture: number;
  solde_cash_ouverture: number;
  ecart_float_ouverture: number | null;
  ecart_cash_ouverture: number | null;
  justification_ouverture: string | null;
  solde_float_theorique: number | null;
  solde_cash_theorique: number | null;
  solde_float_reel: number | null;
  solde_cash_reel: number | null;
  ecart_float: number | null;
  ecart_cash: number | null;
  justification: string | null;
  statut: 'ouverte' | 'cloturee';
  ouverte_at: string;
  cloturee_at: string | null;
}

export interface BilanResume {
  nombre_transactions: number;
  total_depots: number;
  total_retraits: number;
  nombre_ajustements: number;
  total_ajustements_float: number;
  total_ajustements_cash: number;
}

export interface SessionBilanData {
  session: BilanSession;
  transactions: BilanTransaction[];
  ajustements: AjustementCaisse[];
  resume: BilanResume;
}

// API Error Types with Meta
export interface ApiErrorWithMeta {
  success: false;
  message: string;
  errors?: Record<string, string[]>;
  meta?: {
    solde_float_precedent?: number;
    solde_cash_precedent?: number;
    solde_float_declare?: number;
    solde_cash_declare?: number;
    solde_float_theorique?: number;
    solde_cash_theorique?: number;
    solde_float_reel?: number;
    solde_cash_reel?: number;
    ecart_float?: number;
    ecart_cash?: number;
    seuil_ecart?: number;
    error?: string;
  };
}
