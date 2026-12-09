import {clearStateCookie,getState,redirect,seal,sessionCookie} from "../_auth.js";
export async function onRequestGet({request,env}){
  let u=new URL(request.url),code=u.searchParams.get("code"),state=u.searchParams.get("state");
  if(!code||!state||state!==getState(request))return redirect("/overview?auth=invalid_state",{"Set-Cookie":clearStateCookie()});
  try{
    let body=new URLSearchParams({client_id:env.DISCORD_CLIENT_ID,client_secret:env.DISCORD_CLIENT_SECRET,grant_type:"authorization_code",code,redirect_uri:env.DISCORD_REDIRECT_URI||new URL("/api/auth/callback",request.url).toString()}),r=await fetch("https://discord.com/api/v10/oauth2/token",{method:"POST",headers:{"Content-Type":"application/x-www-form-urlencoded"},body}),t=await r.json();
    if(!r.ok)throw Error(t.error_description||"OAuth exchange failed");
    let ur=await fetch("https://discord.com/api/v10/users/@me",{headers:{Authorization:"Bearer "+t.access_token}}),user=await ur.json();
    if(!ur.ok)throw Error("Could not load Discord profile");
    let s=await seal({user:{id:user.id,username:user.username,global_name:user.global_name,avatar:user.avatar},access_token:t.access_token,refresh_token:t.refresh_token,expires_at:Date.now()+(t.expires_in||3600)*1000,exp:Date.now()+604800000},env.SESSION_SECRET),h=new Headers({Location:"/overview?auth=success","Cache-Control":"no-store"});
    h.append("Set-Cookie",sessionCookie(s));h.append("Set-Cookie",clearStateCookie());
    return new Response(null,{status:302,headers:h});
  }catch(e){
    return redirect("/overview?auth=failed&reason="+encodeURIComponent(e.message||"OAuth sign-in failed"),{"Set-Cookie":clearStateCookie()});
  }
}
