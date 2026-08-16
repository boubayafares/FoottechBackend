export interface AuthTokens {
  accessToken: string;
  refreshToken: string;
  expiresIn: string;
}

export interface AuthenticatedUser {
  id: number;
  firstName: string;
  lastName: string;
  phone: string;
  email: string | null;
  role: 'COACH' | 'ADJOINT' | 'JOUEUR';
  accountStatus: string;
  teamId?: number | null;
}

export interface LoginResult {
  user: AuthenticatedUser;
  tokens: AuthTokens;
}
