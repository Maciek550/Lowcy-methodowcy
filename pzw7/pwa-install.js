'use strict';
(()=>{
  const button=document.getElementById('pwa-install');
  let prompt=null;
  const standalone=()=>window.matchMedia('(display-mode: standalone)').matches||navigator.standalone===true;
  window.addEventListener('beforeinstallprompt',event=>{
    event.preventDefault();prompt=event;if(!standalone())button.hidden=false;
  });
  button.addEventListener('click',async()=>{
    if(!prompt)return;
    const pending=prompt;prompt=null;button.hidden=true;
    try{await pending.prompt();await pending.userChoice;}catch{}
  });
  window.addEventListener('appinstalled',()=>{prompt=null;button.hidden=true;});
  if('serviceWorker' in navigator&&window.isSecureContext){
    navigator.serviceWorker.register('/sw.js',{scope:'/',updateViaCache:'none'}).then(registration=>{
      document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible')registration.update().catch(()=>{});});
    }).catch(()=>{});
  }
})();
