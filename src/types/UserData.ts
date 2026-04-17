export type UserData = {
  id: string
  applicationId: string
  identityCode: string

  username: string
  name: string
  userType: string

  password: string

  email: string
  mobileNo: string
  profile: string

  role: string
  access: string
  permissions: string
  isUserPermission: boolean

  changePassword: boolean

  token: string

  lastLogin?: string
  createdOn?: string
  lastUpdatedOn?: string
  status?: number
}

export type UserRole = {
  id: string;
  applicationId: string;
  role: string;
  createdBy: string;
  createdOn: string;        // ISO date string
  lastUpdatedBy: string;
  lastUpdatedOn: string;    // ISO date string
  statusF: number;
}

export type AllUserData = {
  id?: string
  applicationId: string
  identityCode: string

  username: string
  name: string
  userType: string

  password: string

  email: string
  mobileNo: string
  profile: string

  role: string
  access: string
  permissions: string
  isUserPermission: boolean

  changePassword: boolean
  createdBy: string
  lastUpdatedBy: string

  lastLogin?: string
  createdOn?: string
  lastUpdatedOn?: string
  status?: number
}