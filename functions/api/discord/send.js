import {json} from "../_auth.js";
import {requireAdmin,botRequest} from "./_shared.js";
import {recordMessage} from "../_message-log.js";
export async function onRequestPost({request,env}){
 try{
  const origin=request.headers.get("Origin");if(origin&&origin!==new URL(request.url).origin)return json({error:"Invalid request origin."},403);
  const b=await request.json(),cid=String(b.channel_id||""),e=b.embed;
  if(!/^\d{17,20}$/.test(cid))return json({error:"Select a valid destination channel."},400);
  if(!e||typeof e!=="object"||Array.isArray(e))return json({error:"A valid embed is required."},400);
  const a=await requireAdmin(request,env);if(a.error)return a.error;
  const channels=await botRequest("/guilds/"+a.guildId+"/channels",a.botToken),c=channels.find(x=>x.id===cid&&[0,5].includes(x.type));
  if(!c)return json({error:"That channel is not in the selected server."},403);
  const clean={};for(const k of ["title","description","url","color","timestamp","author","footer","image","thumbnail","fields"])if(e[k]!==undefined)clean[k]=e[k];
  if(clean.fields&&clean.fields.length>25)return json({error:"Embeds support up to 25 fields."},400);
  const sent=await botRequest("/channels/"+cid+"/messages",a.botToken,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({embeds:[clean],allowed_mentions:{parse:[]}})});
  const guild=await botRequest("/guilds/"+a.guildId,a.botToken).catch(()=>({name:a.guildId}));
  await recordMessage(env,{message_id:sent.id,bot:"Sydney Bot",guild_id:a.guildId,guild_name:guild.name,channel_id:cid,channel_name:c.name,author_username:"Sydney Bot",embeds:[clean],source:"dashboard"});
  return json({ok:true,message_id:sent.id});
 }catch(e){return json({error:e.message||"Publish failed."},502)}
}