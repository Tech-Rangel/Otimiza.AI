(function(){
  const store = window.__store = JSON.parse(localStorage.getItem('__seed')||'{}');
  const fail = localStorage.getItem('__fail')==='1';
  const loggedOut = localStorage.getItem('__out')==='1';
  let authCb=null; const listeners=[]; window.__writes=[]; window.__persist=null;
  const docRef=(col,id)=>({
    get: async()=>({exists:!!store[col+'/'+id], data:()=>store[col+'/'+id]}),
    set: async(v)=>{ window.__writes.push(JSON.parse(JSON.stringify(v))); store[col+'/'+id]=JSON.parse(JSON.stringify(v));
      listeners.filter(l=>l.k===col+'/'+id).forEach(l=>setTimeout(()=>l.cb({exists:true,data:()=>store[col+'/'+id],metadata:{hasPendingWrites:false}}),10)); },
    onSnapshot:(cb,err)=>{ const k=col+'/'+id; listeners.push({k,cb});
      setTimeout(()=> fail? err(new Error('offline')) : cb({exists:!!store[k],data:()=>store[k],metadata:{hasPendingWrites:false}}),20); return ()=>{}; }
  });
  window.__remote=(k,v)=>{store[k]=v;listeners.filter(l=>l.k===k).forEach(l=>l.cb({exists:true,data:()=>store[k],metadata:{hasPendingWrites:false}}));};
  const fs=()=>({collection:(c)=>({doc:(id)=>docRef(c,id)})}); fs.FieldValue={serverTimestamp:()=>'TS'};
  const user={uid:'u1',displayName:'Matheus Rangel',email:'m@x.com'};
  const inst={onAuthStateChanged:(cb)=>{authCb=cb; setTimeout(()=>cb(loggedOut?null:user),60);},
    signOut:()=>authCb(null), setPersistence:async(p)=>{window.__persist=p;}, getRedirectResult:async()=>null,
    signInWithEmailAndPassword:async()=>{setTimeout(()=>authCb(user),10);return {user};}, sendPasswordResetEmail:async()=>{}, signInWithPopup:(p)=>{window.__popupSyncCalled=window.__inClick===true; setTimeout(()=>authCb(user),10); return Promise.resolve({user});}};
  const au=()=>inst; au.GoogleAuthProvider=function(){this.setCustomParameters=()=>{}}; au.Auth={Persistence:{LOCAL:'local',SESSION:'session'}};
  window.firebase={initializeApp(){},auth:au,firestore:fs};
})();
