import {json} from "../_auth.js";
import {requireAdmin,botRequest,SYDNEY_GUILD_ID} from "./_shared.js";
export async function onRequestGet({request,env}){
  try{
    const a=await requireAdmin(request,env,SYDNEY_GUILD_ID);
    if(a.error)return a.error;
    const ch=await botRequest("/guilds/"+SYDNEY_GUILD_ID+"/channels",a.botToken);
    return json({channels:ch.filter(c=>[0,5].includes(c.type)).map(c=>({id:c.id,name:c.name}))});
  }catch(e){return json({error:e.message},502)}
}
