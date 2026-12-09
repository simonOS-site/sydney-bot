import {json,readSession,refresh,discordUser} from "../_auth.js";
import {listAccessibleGuilds} from "./_shared.js";
export async function onRequestGet({request,env}){
 try{
  let session=await readSession(request,env.SESSION_SECRET);
  if(!session)return json({error:"Sign in with Discord first."},401);
  session=await refresh(session,env);
  const user=await discordUser("/users/@me",session.access_token);
  const guilds=await listAccessibleGuilds(session,env,user.id);
  return json({guilds});
 }catch(e){return json({error:e.message||"Could not load available servers."},502)}
}