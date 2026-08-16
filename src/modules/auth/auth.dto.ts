export interface RegisterCoachDto {
  firstName: string;
  lastName: string;
  phone: string;
  email: string;
  password: string;
}

export interface LoginDto {
  email: string;
  password: string;
}

export interface RequestPlayerOtpDto {
  phone: string;
  channel?: 'SMS' | 'WHATSAPP';
}

export interface VerifyPlayerOtpDto {
  phone: string;
  code: string;
}

export interface RefreshDto {
  refreshToken: string;
}

export interface SetAdjointPasswordDto {
  userId: number;
  password: string;
}
