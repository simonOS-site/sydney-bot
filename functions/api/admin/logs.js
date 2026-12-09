import {json,readSession,refresh,discordUser} from "../_auth.js";
import {ensureMessageLog} from "../_message-log.js";
const OWNER_USER_ID="857510735864659968";
export async function onRequestGet({request,env}){
 try{
  let session=await readSession(request,env.SESSION_SECRET);
  if(!session)return json({error:"Sign in first."},401);
  session=await refresh(session,env);
  const user=await discordUser("/users/@me",session.access_token);
  if(user.id!==OWNER_USER_ID)return json({error:"Forbidden. This page is owner-only."},403);
  await ensureMessageLog(env);
  const result=await env.DB.prepare("SELECT message_id,bot,guild_id,guild_name,channel_id,channel_name,author_id,author_username,message_content,embeds_json,source,created_at FROM bot_message_logs ORDER BY created_at DESC LIMIT 250").all();
  return json({messages:result.results||[]});
 }catch(error){return json({error:error.message||"Could not load message history."},500)}
}