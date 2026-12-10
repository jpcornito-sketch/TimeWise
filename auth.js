// TimeWise authentication and secure cloud sync (Supabase).
(function(){
  const url=window.TIMEWISE_SUPABASE_URL, key=window.TIMEWISE_SUPABASE_ANON_KEY;
  const configured=url && key && !url.includes("YOUR-PROJECT") && !key.includes("YOUR_SUPABASE");
  let supabase=null, session=null, profile=null;
  const authScreen=document.getElementById("authScreen"), appShell=document.getElementById("appShell");
  const form=document.getElementById("authForm"), msg=document.getElementById("authMessage");
  let mode="login";
  const showMessage=(el,text,isError=true)=>{if(el){el.textContent=text;el.style.color=isError?"#c34f59":"#16835f"}};
  function authMode(next){
    mode=next;document.getElementById("resetArea").hidden=true;document.getElementById("authFormArea").hidden=false;
    document.getElementById("nameField").hidden=next!=="signup";
    document.getElementById("authTitle").textContent=next==="signup"?"Create your account":"Welcome back";
    document.getElementById("authSubtitle").textContent=next==="signup"?"Start organizing your life with TimeWise.":"Sign in to continue to your personal workspace.";
    document.getElementById("authSubmit").textContent=next==="signup"?"Create account":"Sign in";
    document.getElementById("authPassword").autocomplete=next==="signup"?"new-password":"current-password";
    document.getElementById("forgotBtn").hidden=next==="signup";
    document.getElementById("authSwitchText").innerHTML=next==="signup"?'Already have an account? <button type="button" id="switchAuth">Sign in</button>':'New to TimeWise? <button type="button" id="switchAuth">Create an account</button>';
    document.getElementById("switchAuth").onclick=()=>authMode(mode==="signup"?"login":"signup");
    showMessage(msg,"",false);
  }
  function showApp(){authScreen.hidden=true;appShell.hidden=false;document.getElementById("profileName").textContent=profile?.full_name||session?.user?.email||"My Workspace";let old=document.getElementById("logoutBtn");if(!old){let b=document.createElement("button");b.id="logoutBtn";b.className="btn ghost";b.style.padding="8px 11px";b.textContent="Log out";b.onclick=async()=>{await supabase.auth.signOut();localStorage.removeItem("timewise_user_id");location.reload()};document.querySelector(".top-actions").appendChild(b)}if(profile?.role==="admin"){window.timewiseRole="admin";let nav=document.getElementById("nav");if(!document.querySelector('[data-page="admin"]')){let b=document.createElement("button");b.className="nav-item admin-nav";b.dataset.page="admin";b.innerHTML="<span>♙</span> Admin panel";nav.appendChild(b)}}}
  async function loadUserData(){
    if(!session)return;
    const localKey="timewise_data_"+session.user.id;
    try{
      const {data,error}=await supabase.from("user_data").select("data").eq("user_id",session.user.id).maybeSingle();
      if(error)console.warn("TimeWise cloud data load:",error.message);
      if(data?.data)localStorage.setItem(localKey,JSON.stringify(data.data));
    }catch(e){console.warn(e)}
    localStorage.setItem("timewise_active_storage_key",localKey);
    window.timewiseCloudSave=async(data)=>{
      if(!session)return;
      const {error}=await supabase.from("user_data").upsert({user_id:session.user.id,data,updated_at:new Date().toISOString()},{onConflict:"user_id"});
      if(error)console.error("Cloud save failed:",error.message);
    };
  }
  window.timewiseAdminList=async()=>{
    if(!supabase||profile?.role!=="admin")throw new Error("Admin access required.");
    const {data,error}=await supabase.from("profiles").select("id,full_name,role,created_at").order("created_at",{ascending:false}).limit(100);
    if(error)throw error;return data||[];
  };
  async function start(){
    if(!configured){authScreen.hidden=true;appShell.hidden=false;window.timewiseAuthReadyDone=true;let n=document.createElement("div");n.style.cssText="margin:14px 25px;padding:12px 15px;border-radius:10px;background:#fff5e8;color:#94611b;font-size:11px";n.innerHTML="<b>Authentication setup required:</b> add your Supabase project URL and anon/publishable key in <code>config.js</code>, then redeploy. Until configured, this is the local-only preview.";appShell.prepend(n);window.timewiseCloudSave=async()=>{};return;}
    if(!window.supabase?.createClient){showMessage(msg,"Could not load Supabase. Check your internet connection.");return;}
    supabase=window.supabase.createClient(url,key);
    const {data}=await supabase.auth.getSession();session=data.session;
    if(session){await fetchProfile();await loadUserData();showApp()}else{authScreen.hidden=false;appShell.hidden=true;authMode("login")}
    supabase.auth.onAuthStateChange(async(event,newSession)=>{
      if(event==="PASSWORD_RECOVERY"){document.getElementById("authFormArea").hidden=true;document.getElementById("resetArea").hidden=true;document.getElementById("newPasswordArea").hidden=false;authScreen.hidden=false;appShell.hidden=true}
      if(event==="SIGNED_IN"&&newSession){session=newSession;await fetchProfile();await loadUserData();showApp();if(window.render)window.render()}
      if(event==="SIGNED_OUT"){session=null;authScreen.hidden=false;appShell.hidden=true}
    });
  }
  async function fetchProfile(){
    const {data,error}=await supabase.from("profiles").select("id,full_name,role").eq("id",session.user.id).maybeSingle();
    if(error)console.warn(error.message);
    profile=data||{full_name:session.user.user_metadata?.full_name||session.user.email,role:"user"};
    if(!profile.full_name)profile.full_name=session.user.email;
  }
  form.addEventListener("submit",async e=>{
    e.preventDefault();if(!supabase)return;
    const submit=document.getElementById("authSubmit");submit.disabled=true;submit.textContent="Please wait…";showMessage(msg,"",false);
    try{
      const email=document.getElementById("authEmail").value.trim(),password=document.getElementById("authPassword").value;
      if(mode==="signup"){
        const full_name=document.getElementById("authName").value.trim();
        if(!full_name)throw new Error("Please enter your name.");
        const {data,error}=await supabase.auth.signUp({email,password,options:{data:{full_name}}});if(error)throw error;
        if(data.session){session=data.session;await fetchProfile();await loadUserData();showApp();if(window.render)window.render()}
        else showMessage(msg,"Account created. Check your email to confirm your address, then sign in.",false);
      }else{
        const {data,error}=await supabase.auth.signInWithPassword({email,password});if(error)throw error;
        session=data.session;await fetchProfile();await loadUserData();showApp();if(window.render)window.render();
      }
    }catch(err){showMessage(msg,err.message||"Unable to authenticate.")}
    finally{submit.disabled=false;submit.textContent=mode==="signup"?"Create account":"Sign in"}
  });
  document.getElementById("switchAuth").onclick=()=>authMode("signup");
  document.getElementById("forgotBtn").onclick=()=>{document.getElementById("authFormArea").hidden=true;document.getElementById("resetArea").hidden=false;document.getElementById("resetEmail").value=document.getElementById("authEmail").value};
  document.getElementById("backLogin").onclick=()=>authMode("login");
  document.getElementById("newPasswordForm").addEventListener("submit",async e=>{
    e.preventDefault();const password=document.getElementById("newPassword").value;
    const {error}=await supabase.auth.updateUser({password});
    showMessage(document.getElementById("newPasswordMessage"),error?error.message:"Password updated. You can now sign in with your new password.",!error);
    if(!error){await supabase.auth.signOut();document.getElementById("newPasswordArea").hidden=true;authMode("login")}
  });
  document.getElementById("resetForm").addEventListener("submit",async e=>{
    e.preventDefault();const email=document.getElementById("resetEmail").value.trim();const {error}=await supabase.auth.resetPasswordForEmail(email,{redirectTo:location.origin+location.pathname});showMessage(document.getElementById("resetMessage"),error?error.message:"If an account exists for that email, a reset link has been sent.",!error);
  });
  window.timewiseAuthReady= start().catch(err=>{console.error(err);showMessage(msg,"Authentication could not start: "+err.message)});
})();