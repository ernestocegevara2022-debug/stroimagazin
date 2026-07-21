import NextAuth from "next-auth";
import Credentials from "next-auth/providers/credentials";
import bcrypt from "bcryptjs";
import { prisma } from "@/lib/prisma";
export const {handlers,auth,signIn,signOut}=NextAuth({session:{strategy:"jwt"},providers:[Credentials({credentials:{email:{},password:{}},authorize:async c=>{const user=await prisma.user.findUnique({where:{email:String(c.email)}}); if(!user?.passwordHash||!(await bcrypt.compare(String(c.password),user.passwordHash)))return null; return {id:user.id,email:user.email,name:user.name,role:user.role};}})],callbacks:{jwt:async({token,user})=>{if(user)token.role=(user as {role:string}).role;return token;},session:async({session,token})=>{session.user.id=token.sub!;session.user.role=token.role as string;return session;}}});
