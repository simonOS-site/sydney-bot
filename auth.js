const savedTheme=(()=>{try{return localStorage.getItem("sydneybot-theme")||"dark"}catch{return "dark"}})();
const savedAccent=(()=>{try{return localStorage.getItem("sydneybot-accent")||"blue"}catch{return "blue"}})();
const compactLayout=(()=>{try{return localStorage.getItem("sydneybot-compact")==="true"}catch{return false}})();
document.documentElement.dataset.theme=savedTheme==="system"?(window.matchMedia("(prefers-color-scheme: light)").matches?"light":"dark"):savedTheme;
document.documentElement.dataset.accent=savedAccent;
if(compactLayout)document.body.classList.add("compact-layout");
function currentPageTitle(){const p=location.pathname.replace(/\/+$/, "").split("/").pop().replace(/\.html$/i, "");const names={overview:"Overview",embeds:"Embeds",commands:"Bot commands",settings:"Settings"};return "Sydney Bot | "+(names[p]||"Dashboard");}
const byId=id=>document.getElementById(id);
let loginGate=document.getElementById('loginGate');

async function signOut(){
  try{
    await fetch("/api/auth/logout",{method:"POST",credentials:"same-origin",cache:"no-store"});
  }finally{
    location.replace("/");
  }
}

function showLogin(message="Sign in with Discord to access the Sydney Bot dashboard.") {
  document.body.classList.remove("authenticated","auth-pending");
  document.body.classList.add("login-visible");
  document.title=currentPageTitle();
  if(!loginGate){
    loginGate=document.createElement("main");
    loginGate.className="login-gate";
    loginGate.innerHTML='<section class="login-card"><div class="login-logo"><img src="/assets/sydney-logo.png" alt="Sydney Bot"></div><div class="login-eyebrow">SYDNEY BOT</div><h1>Sydney Bot</h1><p></p><a class="login-button" href="/api/auth/login">Continue with Discord <span>↗</span></a></section>';
    document.body.appendChild(loginGate);
  }
  loginGate.querySelector("p").textContent=message;
}

function showRestricted(){
  showLogin("Your Discord account does not have Administrator permission in the Sydney server. Sign in with an authorised account to continue.");
}

async function auth(){
  // Show the login action immediately, then upgrade to the dashboard only
  // after the server has confirmed the session and administrator permission.
  showLogin();
  const controller=new AbortController();
  const timeout=setTimeout(()=>controller.abort(),12000);
  try{
    const response=await fetch("/api/auth/me",{
      credentials:"same-origin",
      cache:"no-store",
      signal:controller.signal
    });
    clearTimeout(timeout);
    const data=await response.json().catch(()=>({}));
    if(data.authenticated===true&&data.has_access===false){
      showRestricted();
      return;
    }
    if(!response.ok||data.authenticated!==true||data.has_access!==true||!data.user||!data.user.username){
      const params=new URLSearchParams(location.search);
      if(params.has("auth")){
        const p=loginGate?.querySelector("p");
        const reason=params.get("reason");
        if(p)p.textContent=reason
          ?"Discord sign-in failed: "+reason
          :"Discord returned you to Sydney Bot, but the session could not be verified (HTTP "+response.status+"). "+(data.error||"No valid Sydney session was received. This usually means the session cookie was not saved or could not be read.");
      }
      return;
    }

    if(byId("username"))byId("username").textContent=data.user.display_name||data.user.username;
    if(byId("userTag"))byId("userTag").textContent="@"+data.user.username;
    if(byId("profileMenuName"))byId("profileMenuName").textContent=data.user.display_name||data.user.username;
    if(byId("profileMenuTag"))byId("profileMenuTag").textContent="@"+data.user.username;
    if(byId("userInitial"))byId("userInitial").textContent=(data.user.username||"S").slice(0,1).toUpperCase();
    if(data.user.avatar){
      if(byId("avatar")){byId("avatar").src=data.user.avatar;byId("avatar").hidden=false}
      if(byId("userInitial"))byId("userInitial").hidden=true;
    }
    if(byId("authButton")){
      byId("authButton").textContent="Sign out";
      byId("authButton").href="#";
      byId("authButton").onclick=event=>{event.preventDefault();signOut()};
    }

    loginGate?.remove();
    loginGate=null;
    document.body.classList.remove("auth-pending","login-visible");
    document.body.classList.add("authenticated");
    document.title=currentPageTitle();
    if(location.search.includes("auth="))history.replaceState({},document.title,location.pathname);
    window.dispatchEvent(new Event("sydney-auth-ready"));
  }catch(error){
    clearTimeout(timeout);
    console.error("Sydney Bot authentication failed:",error);
    const paragraph=loginGate?.querySelector("p");
    if(paragraph)paragraph.textContent=error.name==="AbortError"
      ?"Couldn't verify your Discord session in time. You can try signing in again."
      :"Couldn't verify your Discord session. Please try signing in again.";
  }
}

const profileMenuButton=byId("profileMenuButton"),profileDropdown=byId("profileDropdown");
if(profileMenuButton&&profileDropdown){
  const closeProfileMenu=()=>{
    profileDropdown.hidden=true;
    profileMenuButton.setAttribute("aria-expanded","false");
  };
  profileMenuButton.addEventListener("click",event=>{
    event.stopPropagation();
    const open=profileDropdown.hidden;
    profileDropdown.hidden=!open;
    profileMenuButton.setAttribute("aria-expanded",String(open));
  });
  profileDropdown.addEventListener("click",event=>event.stopPropagation());
  document.addEventListener("click",closeProfileMenu);
  document.addEventListener("keydown",event=>{if(event.key==="Escape")closeProfileMenu()});
  byId("profileSignOut")?.addEventListener("click",signOut);
}

auth();
