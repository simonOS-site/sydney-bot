const $=id=>document.getElementById(id);
async function signOut(){await fetch("/api/auth/logout",{method:"POST"});location.href="/"}
function showLogin(message="Sign in with Discord to access the Sydney Bot dashboard.") {
  document.title="Sign in | Sydney Bot";
  document.body.className="";
  document.body.innerHTML='<main class="login-gate"><section class="login-card"><div class="brand-mark"><img src="/assets/sydney-logo.png" alt="Sydney Bot"></div><h1>Sydney Bot</h1><p>'+message+'</p><a href="/api/auth/login">Continue with Discord ↗</a></section></main>';
}
async function auth(){
  try{
    const r=await fetch("/api/auth/me",{cache:"no-store"});
    const d=await r.json();
    if(!r.ok||!d.authenticated){showLogin();return}
    document.body.classList.remove("auth-pending");
    if($("username"))$("username").textContent=d.user.display_name||d.user.username;
    if($("userTag"))$("userTag").textContent="@"+d.user.username;
    if($("profileMenuName"))$("profileMenuName").textContent=d.user.display_name||d.user.username;
    if($("profileMenuTag"))$("profileMenuTag").textContent="@"+d.user.username;
    if($("userInitial"))$("userInitial").textContent=(d.user.username||"S").slice(0,1).toUpperCase();
    if(d.user.avatar){if($("avatar")){$("avatar").src=d.user.avatar;$("avatar").hidden=false}if($("userInitial"))$("userInitial").hidden=true}
    if($("authButton")){$("authButton").textContent="Sign out";$("authButton").href="#";$("authButton").onclick=e=>{e.preventDefault();signOut()}}
    window.dispatchEvent(new Event("sydney-auth-ready"));
  }catch(e){showLogin("We couldn't verify your Discord sign-in. Please try signing in again.");}
}
const profileMenuButton=$("profileMenuButton"),profileDropdown=$("profileDropdown");
if(profileMenuButton&&profileDropdown){
  const closeProfileMenu=()=>{profileDropdown.hidden=true;profileMenuButton.setAttribute("aria-expanded","false")};
  profileMenuButton.addEventListener("click",e=>{e.stopPropagation();const open=profileDropdown.hidden;profileDropdown.hidden=!open;profileMenuButton.setAttribute("aria-expanded",String(open))});
  profileDropdown.addEventListener("click",e=>e.stopPropagation());
  document.addEventListener("click",closeProfileMenu);
  document.addEventListener("keydown",e=>{if(e.key==="Escape")closeProfileMenu()});
  $("profileSignOut")?.addEventListener("click",signOut);
}
auth();