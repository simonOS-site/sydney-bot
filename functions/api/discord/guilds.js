import {json,readSession,refresh,discordUser} from "../_auth.js";
import {SYDNEY_GUILD_ID} from "./_shared.js";
export async function onRequestGet({request,env}){
  try{
    let s=await readSession(request,env.SESSION_SECRET);
    if(!s)return json({error:"Sign in with Discord first."},401);
    s=await refresh(s,env);
    let gs=await discordUser("/users/@me/guilds",s.access_token);
    let g=gs.find(x=>x.id===SYDNEY_GUILD_ID),admin=false;
    try{admin=Boolean(g&&(BigInt(g.permissions||"0")&8n)===8n)}catch{}
    if(!admin)return json({error:"Administrator permission is required in the configured Sydney server."},403);
    if(!env.DISCORD_BOT_TOKEN)return json({error:"Bot token is not configured in Pages secrets."},503);
    let r=await fetch("https://discord.com/api/v10/guilds/"+SYDNEY_GUILD_ID,{headers:{Authorization:"Bot "+env.DISCORD_BOT_TOKEN}});
    if(!r.ok)return json({error:"Sydney Bot is not installed in the configured server."},403);
    let server=await r.json();
    return json({guilds:[{id:SYDNEY_GUILD_ID,name:server.name||"Sydney Server"}]});
  }catch(e){return json({error:e.message},502)}
}
