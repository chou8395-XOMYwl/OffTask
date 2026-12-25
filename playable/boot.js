// Runs before the party scripts. Storage can be missing in an embedded page,
// and this build has no room server, so its address must never change.
(()=>{
 for(const name of ['localStorage','sessionStorage'])try{window[name].getItem('x')}catch{
  const m=new Map();
  Object.defineProperty(window,name,{value:{getItem:k=>m.has(k)?m.get(k):null,setItem:(k,v)=>m.set(k,String(v)),removeItem:k=>m.delete(k),clear:()=>m.clear()}})
 }
 history.replaceState=()=>{}
})();
