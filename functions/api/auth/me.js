import {json,readSession,refresh} from "../_auth.js";

export async function onRequestGet({request,env}){
  try{
    let session=await readSession(request,env.SESSION_SECRET);
    if(!session)return json({authenticated:false},401);
    session=await refresh(session,env);
    return json({
      authenticated:true,
      user:{
        username:session.user.username,
        display_name:session.user.global_name||session.user.username,
        avatar:session.user.avatar
          ?"https://cdn.discordapp.com/avatars/"+session.user.id+"/"+session.user.avatar+".png?size=128"
          :null
      }
    });
  }catch(error){
    return json({authenticated:false,error:error.message},401);
  }
}
