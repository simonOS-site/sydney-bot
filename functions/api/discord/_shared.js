import {json,readSession,refresh,discordUser} from "../_auth.js";
export const SYDNEY_GUILD_ID = "1563054035961913504";
const OWNER_USER_ID = "857510735864659968";
export async function requireAdmin(request,env,guildId=SYDNEY_GUILD_ID){
  if(guildId!==SYDNEY_GUILD_ID)return {error:json({error:"This dashboard is restricted to its configured Sydney server."},403)};
  let s=await readSession(request,env.SESSION_SECRET);
  if(!s)return {error:json({error:"Sign in with Discord first."},401)};
  s=await refresh(s,env);
  let user=await discordUser("/users/@me",s.access_token);
  const isOwner=user.id===OWNER_USER_ID;
  if(!env.DISCORD_BOT_TOKEN)return {error:json({error:"Bot token is not configured in Pages secrets."},503)};
  let guilds=await discordUser("/users/@me/guilds",s.access_token),g=guilds.find(x=>x.id===SYDNEY_GUILD_ID),admin=false;
  try{admin=Boolean(g&&(BigInt(g.permissions||"0")&8n)===8n)}catch{}
  if(!isOwner&&!admin)return {error:json({error:"Administrator permission is required in the Sydney server."},403)};
  let br=await fetch("https://discord.com/api/v10/guilds/"+SYDNEY_GUILD_ID,{headers:{Authorization:"Bot "+env.DISCORD_BOT_TOKEN}});
  if(!br.ok)return {error:json({error:"Sydney Bot is not installed in the configured server."},403)};
  return {botToken:env.DISCORD_BOT_TOKEN,accessLevel:isOwner?"owner":"administrator"};
}
export async function botRequest(path,token,options={}){let r=await fetch("https://discord.com/api/v10"+path,{...options,headers:{Authorization:"Bot "+token,...(options.headers||{})}}),d=await r.json().catch(()=>({}));if(!r.ok)throw Error(d.message||"Discord API request failed.");return d}
