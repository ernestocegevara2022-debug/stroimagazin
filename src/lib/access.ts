import { UserRole } from "@prisma/client";
export function canAccessSeller(role:UserRole|undefined){return role===UserRole.SELLER||role===UserRole.ADMIN;}
