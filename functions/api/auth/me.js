import {json,readSession,refresh,discordUser,seal,sessionCookie} from "../_auth.js";
import {SYDNEY_GUILD_ID} from "../discord/_shared.js";

const OWNER_USER_ID="857510735864659968";

export async function onRequestGet({request,env}){
  try{
    let session=await readSession(request,env.SESSION_SECRET);
    if(!session)return json({authenticated:false},401);
    session=await refresh(session,env);

    const user=session.user;
    const isOwner=user.id===OWNER_USER_ID;
    let isAdmin=false;

    if(!isOwner){
      const guilds=await discordUser("/users/@me/guilds",session.access_token);
      const server=guilds.find(g=>g.id===SYDNEY_GUILD_ID);
      try{
        isAdmin=Boolean(server&&(BigInt(server.permissions||"0")&8n)===8n);
      }catch{
        isAdmin=false;
      }
    }

    const updatedCookie=sessionCookie(await seal(session,env.SESSION_SECRET));
    if(!isOwner&&!isAdmin){
      return json({authenticated:true,has_access:false},{status:403,headers:{"Set-Cookie":updatedCookie}});
    }

    return json({
      authenticated:true,
      has_access:true,
      user:{
        username:user.username,
        display_name:user.global_name||user.username,
        avatar:user.avatar
          ?"https://cdn.discordapp.com/avatars/"+user.id+"/"+user.avatar+".png?size=128"
          :null
      }
    },200,{"Set-Cookie":updatedCookie});
  }catch(error){
    return json({authenticated:false,error:error.message},401);
  }
}
