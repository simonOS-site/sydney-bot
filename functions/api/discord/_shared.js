import {json,readSession,refresh,discordUser} from "../_auth.js";
export const SYDNEY_GUILD_ID = "1563054035961913504";
const OWNER_USER_ID = "857510735864659968";
const ADMINISTRATOR = 8n;
const GUILD_CHECK_BATCH = 15;
function isAdmin(g){try{return Boolean(g&&(BigInt(g.permissions||"0")&ADMINISTRATOR)===ADMINISTRATOR)}catch{return false}}
export async function listAccessibleGuilds(session,env,userId,offset=0){
  if(!env.DISCORD_BOT_TOKEN)throw Error("Bot token is not configured in Pages secrets.");
  const userGuilds=await discordUser("/users/@me/guilds",session.access_token);
  const candidates=userGuilds.filter(g=>userId===OWNER_USER_ID||isAdmin(g));
  const start=Math.max(0,Math.min(Number(offset)||0,candidates.length));
  const batch=candidates.slice(start,start+GUILD_CHECK_BATCH);
  const checks=await Promise.all(batch.map(async g=>{
    const response=await fetch("https://discord.com/api/v10/guilds/"+g.id,{headers:{Authorization:"Bot "+env.DISCORD_BOT_TOKEN}});
    if(!response.ok)return null;
    const botGuild=await response.json();
    return {id:g.id,name:botGuild.name||g.name,icon:botGuild.icon||g.icon||null};
  }));
  return {guilds:checks.filter(Boolean),next_offset:start+GUILD_CHECK_BATCH<candidates.length?start+GUILD_CHECK_BATCH:null};
}
export async function requireAdmin(request,env){
  let s=await readSession(request,env.SESSION_SECRET);
  if(!s)return {error:json({error:"Sign in with Discord first."},401)};
  s=await refresh(s,env);
  const user=await discordUser("/users/@me",s.access_token);
  const guildId=request.headers.get("X-Guild-ID")||SYDNEY_GUILD_ID;
  if(!/^\d{17,20}$/.test(guildId))return {error:json({error:"Select a valid server."},400)};
  const guilds=await discordUser("/users/@me/guilds",s.access_token);
  const g=guilds.find(x=>x.id===guildId);
  const isOwner=user.id===OWNER_USER_ID;
  if(!isOwner&&!isAdmin(g))return {error:json({error:"Administrator permission is required in this server."},403)};
  if(!env.DISCORD_BOT_TOKEN)return {error:json({error:"Bot token is not configured in Pages secrets."},503)};
  const br=await fetch("https://discord.com/api/v10/guilds/"+guildId,{headers:{Authorization:"Bot "+env.DISCORD_BOT_TOKEN}});
  if(!br.ok)return {error:json({error:"This bot is not installed in the selected server."},403)};
  return {botToken:env.DISCORD_BOT_TOKEN,guildId,accessLevel:isOwner?"owner":"administrator"};
}
export async function botRequest(path,token,options={}){let r=await fetch("https://discord.com/api/v10"+path,{...options,headers:{Authorization:"Bot "+token,...(options.headers||{})}}),d=await r.json().catch(()=>({}));if(!r.ok)throw Error(d.message||"Discord API request failed.");return d}