const $=id=>document.getElementById(id);

async function signOut(){
  try{
    await fetch("/api/auth/logout",{method:"POST",credentials:"same-origin",cache:"no-store"});
  }finally{
    location.replace("/");
  }
}

function showLogin(message="Sign in with Discord to access the Sydney Bot dashboard.") {
  document.body.classList.remove("auth-pending","authenticated");
  document.title="Sign in | Sydney Bot";
  document.body.innerHTML='<main class="login-gate"><section class="login-card"><div class="brand-mark"><img src="/assets/sydney-logo.png" alt="Sydney Bot"></div><h1>Sydney Bot</h1><p>'+message+'</p><a href="/api/auth/login">Continue with Discord ↗</a></section></main>';
}

function showRestricted(){
  document.body.classList.remove("auth-pending","authenticated");
  document.title="Access restricted | Sydney Bot";
  document.body.innerHTML='<main class="login-gate"><section class="login-card"><div class="brand-mark"><img src="/assets/sydney-logo.png" alt="Sydney Bot"></div><h1>Access restricted</h1><p>You need Administrator permission in the Sydney Discord server to use this dashboard.</p><button id="restrictedSignOut" type="button">Sign out</button></section></main>';
  document.getElementById("restrictedSignOut")?.addEventListener("click",signOut);
}

async function auth(){
  document.body.classList.add("auth-pending");
  document.body.classList.remove("authenticated");
  const controller=new AbortController();
  const timeout=setTimeout(()=>controller.abort(),12000);
  try{
    let response;
    try{
      response=await fetch("/api/auth/me",{
        credentials:"same-origin",
        cache:"no-store",
        signal:controller.signal
      });
    }finally{
      clearTimeout(timeout);
    }
    const data=await response.json().catch(()=>({}));
    if(data.authenticated===true&&data.has_access===false){
      showRestricted();
      return;
    }
    if(!response.ok||data.authenticated!==true||data.has_access!==true||!data.user||!data.user.username){
      showLogin();
      return;
    }

    if($("username"))$("username").textContent=data.user.display_name||data.user.username;
    if($("userTag"))$("userTag").textContent="@"+data.user.username;
    if($("profileMenuName"))$("profileMenuName").textContent=data.user.display_name||data.user.username;
    if($("profileMenuTag"))$("profileMenuTag").textContent="@"+data.user.username;
    if($("userInitial"))$("userInitial").textContent=(data.user.username||"S").slice(0,1).toUpperCase();
    if(data.user.avatar){
      if($("avatar")){$("avatar").src=data.user.avatar;$("avatar").hidden=false}
      if($("userInitial"))$("userInitial").hidden=true;
    }
    if($("authButton")){
      $("authButton").textContent="Sign out";
      $("authButton").href="#";
      $("authButton").onclick=event=>{event.preventDefault();signOut()};
    }

    document.body.classList.remove("auth-pending");
    document.body.classList.add("authenticated");
    window.dispatchEvent(new Event("sydney-auth-ready"));
  }catch(error){
    clearTimeout(timeout);
    console.error("Sydney Bot authentication failed:",error);
    showLogin(error.name==="AbortError"
      ?"Discord sign-in is taking too long. Please try again."
      :"Sydney Bot couldn't verify your Discord sign-in. Please try signing in again.");
  }
}

const profileMenuButton=$("profileMenuButton"),profileDropdown=$("profileDropdown");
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
  $("profileSignOut")?.addEventListener("click",signOut);
}

auth();
