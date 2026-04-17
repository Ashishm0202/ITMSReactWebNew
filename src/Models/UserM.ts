export interface UserM {
  id?: string;
  applicationId?: string;
  identityCode?: string;
  changePassword?: boolean;
  username?: string;
  name?: string;
  userType?: string;
  password?: string;
  email?: string;
  mobileNo?: string;
  profile?: string;
  access?: string;
  role?: string;
  lastLogin?: string;
  createdOn?: string;
  createdBy?: string;
  lastUpdatedOn?: string;
  lastUpdatedBy?: string;
  permissions?: string;
  status?: number;
  isUserPermission?: boolean;
}