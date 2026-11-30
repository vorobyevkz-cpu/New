function m(r,t=12e3){let e;return Promise.race([r,new Promise((o,i)=>{e=setTimeout(()=>i(Error("resource_timeout")),t)})]).finally(()=>clearTimeout(e))}export{m as w};
