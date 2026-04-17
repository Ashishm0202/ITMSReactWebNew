import HttpService from "../services/HttpService";
import type { UserM } from "../Models/UserM";
import type { RoleM } from "../Models/RoleM";
import type { AccessProfileM } from "../Models/AccessProfileM";

const BASE = "/User";

const UserService = {
  getAll:            ()                 => HttpService.get<UserM[]>(BASE),
  save:              (user: UserM)      => HttpService.post<UserM>(BASE, user),
  getRoles:          ()                 => HttpService.get<RoleM[]>("/role/act"),
  getAccessProfiles: ()                 => HttpService.get<AccessProfileM[]>("/accessprofile/act"),
  getProfile:        (username: string) => HttpService.getString(`${BASE}/profile/${username}`),
  loadPermissions:   (accessId: string) => HttpService.getString(`/accessprofile/permissions/${accessId}`),
};

export default UserService;
