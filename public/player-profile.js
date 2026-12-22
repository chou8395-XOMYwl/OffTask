/* One nickname shared by the arcade landing page and golf. */
window.ArcadeProfile={get(){try{return localStorage.getItem('arcrush.nickname')||'';}catch{return '';}},save(name){try{localStorage.setItem('arcrush.nickname',String(name).trim().slice(0,20));}catch{}}};
