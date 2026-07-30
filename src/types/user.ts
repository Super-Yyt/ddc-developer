export interface User {
  id: number
  username: string
  email: string
  nickname: string
  avatar: string
  phone: string
  bio: string
  is_active: boolean
  is_staff: boolean
  is_superuser: boolean
  date_joined: string
  last_login: string
}

export interface AuthTokens {
  access_token: string
  refresh_token: string
}
