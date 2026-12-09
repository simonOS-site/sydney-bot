import {json} from "../_auth.js";
import {requireAdmin,botRequest,SYDNEY_GUILD_ID} from "./_shared.js";
export async function onRequestPost({request,env}){
  try{
    let origin=request.headers.get("Origin");
    if(origin&&origin!==new URL(request.url).origin)return json({error:"Invalid request origin."},403);
    let b=await request.json(),cid=String(b.channel_id||""),e=b.embed;
    if(!/^\d{17,20}$/.test(cid))return json({error:"Select a valid destination channel."},400);
    if(!e||typeof e!=="object"||Array.isArray(e))return json({error:"A valid embed is required."},400);
    let a=await requireAdmin(request,env,SYDNEY_GUILD_ID);
    if(a.error)return a.error;
    let channels=await botRequest("/guilds/"+SYDNEY_GUILD_ID+"/channels",a.botToken),c=channels.find(x=>x.id===cid&&[0,5].includes(x.type));
    if(!c)return json({error:"That channel is not in the configured Sydney server."},403);
    let clean={};
    for(let k of ["title","description","url","color","timestamp","author","footer","image","thumbnail","fields"])if(e[k]!==undefined)clean[k]=e[k];
    if(clean.fields&&clean.fields.length>25)return json({error:"Embeds support up to 25 fields."},400);
    let sent=await botRequest("/channels/"+cid+"/messages",a.botToken,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({embeds:[clean],allowed_mentions:{parse:[]}})});
    return json({ok:true,message_id:sent.id});
  }catch(e){return json({error:e.message||"Publish failed."},502)}
}
